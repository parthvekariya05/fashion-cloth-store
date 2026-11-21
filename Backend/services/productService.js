import { Product, Variant, Brand, Category, SizeGuide } from '../models/index.js';
import AppError from '../utils/AppError.js';
import { escapeRegex } from '../utils/escapeRegex.js';

const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { salePrice: 1 },
  price_desc: { salePrice: -1 },
  discount: { discountPercent: -1 },
  rating: { ratingAvg: -1, ratingCount: -1 },
  popular: { isBestseller: -1, ratingCount: -1 },
};

const CARD_FIELDS =
  'name slug images mrp discountPercent salePrice ratingAvg ratingCount gender brandId categoryId isFeatured isBestseller totalStock';

const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '2-3Y', '4-5Y', '6-7Y'];
const sortSizes = (sizes) =>
  [...sizes].sort((a, b) => {
    const ia = SIZE_ORDER.indexOf(a);
    const ib = SIZE_ORDER.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b, undefined, { numeric: true });
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

const splitList = (s) => s.split(',').map((x) => x.trim()).filter(Boolean);
const caseInsensitive = (list) => list.map((x) => new RegExp(`^${escapeRegex(x)}$`, 'i'));

const stockMessage = (available, threshold) => {
  if (available <= 0) return 'Out of stock';
  if (available <= threshold) return 'Only few left';
  return 'In stock';
};

const buildPagination = (total, page, limit) => {
  const totalPages = Math.ceil(total / limit);
  return { page, limit, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 };
};

// shape used by product cards (no raw stock numbers)
const toCard = ({ brandId, categoryId, totalStock, ...rest }) => ({
  ...rest,
  brand: brandId,
  category: categoryId,
  inStock: totalStock > 0,
});

export async function listProducts(q) {
  const { page, limit } = q;
  const empty = { items: [], pagination: buildPagination(0, page, limit) };
  const filter = { status: 'active' };

  const [brands, categories] = await Promise.all([
    Brand.find({ isActive: true }).select('_id slug').lean(),
    Category.find({ isActive: true }).select('_id slug parentId').lean(),
  ]);

  // brand (only active brands are shown)
  let brandIds = brands.map((b) => b._id);
  if (q.brand) {
    const slugs = splitList(q.brand.toLowerCase());
    brandIds = brands.filter((b) => slugs.includes(b.slug)).map((b) => b._id);
  }
  filter.brandId = { $in: brandIds };

  // category (a parent category also includes its children)
  let categoryIds = categories.map((c) => c._id);
  if (q.category) {
    const cat = categories.find((c) => c.slug === q.category.toLowerCase());
    if (!cat) return empty;
    categoryIds = categories
      .filter((c) => c._id.equals(cat._id) || (c.parentId && c.parentId.equals(cat._id)))
      .map((c) => c._id);
  }
  filter.categoryId = { $in: categoryIds };

  if (q.gender) filter.gender = q.gender;
  if (q.featured) filter.isFeatured = true;
  if (q.bestseller) filter.isBestseller = true;
  if (q.offers) filter.discountPercent = { $gt: 0 };

  if (q.minPrice !== undefined || q.maxPrice !== undefined) {
    filter.salePrice = {};
    if (q.minPrice !== undefined) filter.salePrice.$gte = q.minPrice;
    if (q.maxPrice !== undefined) filter.salePrice.$lte = q.maxPrice;
  }

  // keyword search: every word must match the name or a tag (partial words work)
  if (q.q) {
    const words = q.q.split(/\s+/).filter(Boolean).slice(0, 5).map(escapeRegex);
    filter.$and = words.map((w) => ({
      $or: [{ name: new RegExp(w, 'i') }, { tags: new RegExp(w, 'i') }],
    }));
  }

  // size / color: only products that have an in-stock variant with that size/color
  if (q.size || q.color) {
    const variantFilter = { isActive: true, $expr: { $gt: ['$stock', '$reservedStock'] } };
    if (q.size) variantFilter.size = { $in: caseInsensitive(splitList(q.size)) };
    if (q.color) variantFilter.color = { $in: caseInsensitive(splitList(q.color)) };
    filter._id = { $in: await Variant.distinct('productId', variantFilter) };
  }

  const [total, items] = await Promise.all([
    Product.countDocuments(filter),
    Product.find(filter)
      .select(CARD_FIELDS)
      .populate('brandId', 'name slug')
      .populate('categoryId', 'name slug')
      .sort({ ...SORTS[q.sort], _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  return { items: items.map(toCard), pagination: buildPagination(total, page, limit) };
}

// data for the filter sidebar
export async function getFilterOptions() {
  const [brands, sizes, colors, price] = await Promise.all([
    Brand.find({ isActive: true }).select('name slug').sort({ name: 1 }).lean(),
    Variant.distinct('size', { isActive: true }),
    Variant.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$color', hex: { $first: '$colorHex' } } },
      { $sort: { _id: 1 } },
    ]),
    Product.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: null, min: { $min: '$salePrice' }, max: { $max: '$salePrice' } } },
    ]),
  ]);

  return {
    brands,
    sizes: sortSizes(sizes),
    colors: colors.map((c) => ({ name: c._id, hex: c.hex })),
    priceRange: price[0] ? { min: price[0].min, max: price[0].max } : { min: 0, max: 0 },
  };
}

// search box suggestions
export const suggestProducts = (term) =>
  Product.find({ status: 'active', name: new RegExp(escapeRegex(term), 'i') })
    .select('name slug')
    .sort({ isBestseller: -1 })
    .limit(6)
    .lean();

export async function getProductBySlug(slug) {
  if (!slug || slug.length > 150) throw new AppError('Product not found', 404);

  const product = await Product.findOne({ slug: slug.toLowerCase(), status: 'active' })
    .populate('brandId', 'name slug logo isActive')
    .populate('categoryId', 'name slug gender isActive')
    .lean();

  if (!product || !product.brandId?.isActive || !product.categoryId?.isActive) {
    throw new AppError('Product not found', 404);
  }

  const [variantDocs, sizeGuide, relatedDocs] = await Promise.all([
    Variant.find({ productId: product._id, isActive: true }).sort({ createdAt: 1 }).lean(),
    SizeGuide.findOne({ categoryId: product.categoryId._id }).select('title columns rows').lean(),
    Product.find({
      status: 'active',
      categoryId: product.categoryId._id,
      _id: { $ne: product._id },
    })
      .select(CARD_FIELDS)
      .populate('brandId', 'name slug')
      .populate('categoryId', 'name slug')
      .sort({ isBestseller: -1, createdAt: -1 })
      .limit(8)
      .lean(),
  ]);

  const variants = variantDocs.map((v) => {
    const available = Math.max(0, v.stock - v.reservedStock);
    return {
      _id: v._id,
      sku: v.sku,
      size: v.size,
      color: v.color,
      colorHex: v.colorHex,
      available,
      stockMessage: stockMessage(available, v.lowStockThreshold),
    };
  });

  const colorMap = new Map();
  variants.forEach((v) => {
    if (!colorMap.has(v.color)) colorMap.set(v.color, v.colorHex);
  });

  return {
    product: {
      _id: product._id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      careInstructions: product.careInstructions,
      brand: { _id: product.brandId._id, name: product.brandId.name, slug: product.brandId.slug, logo: product.brandId.logo },
      category: { _id: product.categoryId._id, name: product.categoryId.name, slug: product.categoryId.slug },
      gender: product.gender,
      images: product.images,
      mrp: product.mrp,
      discountPercent: product.discountPercent,
      salePrice: product.salePrice,
      tags: product.tags,
      ratingAvg: product.ratingAvg,
      ratingCount: product.ratingCount,
      inStock: variants.some((v) => v.available > 0),
      seo: product.seo,
    },
    variants,
    options: {
      sizes: sortSizes([...new Set(variants.map((v) => v.size))]),
      colors: [...colorMap].map(([name, hex]) => ({ name, hex })),
    },
    sizeGuide,
    related: relatedDocs.map(toCard),
  };
}