import mongoose from 'mongoose';
import { Brand, Category, Product, Variant, StockMovement } from '../models/index.js';
import AppError from '../utils/AppError.js';
import { uniqueSlug } from '../utils/slug.js';
import { escapeRegex } from '../utils/escapeRegex.js';
import { syncProductStock } from './stockSync.js';

const paginate = (total, page, limit) => {
  const totalPages = Math.ceil(total / limit);
  return { page, limit, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 };
};
const withAvailable = (v) => ({ ...v, available: Math.max(0, v.stock - v.reservedStock) });

// ---------------------------------------------------------------------------
// BRANDS
// ---------------------------------------------------------------------------

export const listBrands = () => Brand.find().sort({ name: 1 }).lean();

export async function createBrand(data) {
  const slug = await uniqueSlug(Brand, data.name);
  return (await Brand.create({ ...data, slug })).toObject();
}

export async function updateBrand(id, data) {
  const brand = await Brand.findById(id);
  if (!brand) throw new AppError('Brand not found', 404);
  const before = brand.toObject();
  const { logo, ...rest } = data;
  brand.set(rest); // slug stays the same so links keep working
  if (logo === null) brand.set('logo', undefined); // remove the logo
  else if (logo) brand.set('logo', logo);
  await brand.save();
  return { before, after: brand.toObject() };
}

// ---------------------------------------------------------------------------
// CATEGORIES (two levels: Men / Women / Kids and their children)
// ---------------------------------------------------------------------------

export const listCategories = () => Category.find().sort({ sortOrder: 1, name: 1 }).lean();

async function checkParent(parentId, selfId) {
  if (!parentId) return;
  if (selfId && String(parentId) === String(selfId)) throw new AppError('A category cannot be its own parent', 400);
  const parent = await Category.findById(parentId).select('parentId').lean();
  if (!parent) throw new AppError('Parent category not found', 404);
  if (parent.parentId) throw new AppError('Only two category levels are allowed', 400);
}

export async function createCategory(data) {
  await checkParent(data.parentId);
  const slug = await uniqueSlug(Category, data.name);
  return (await Category.create({ ...data, slug })).toObject();
}

export async function updateCategory(id, data) {
  const category = await Category.findById(id);
  if (!category) throw new AppError('Category not found', 404);
  if (data.parentId) {
    await checkParent(data.parentId, id);
    if (await Category.exists({ parentId: id })) {
      throw new AppError('A category that has sub-categories cannot get a parent', 400);
    }
  }
  const before = category.toObject();
  category.set(data);
  await category.save();
  return { before, after: category.toObject() };
}

// ---------------------------------------------------------------------------
// PRODUCTS
// ---------------------------------------------------------------------------

export async function listProducts({ q, status, brandId, categoryId, page, limit }) {
  const filter = {};
  if (status) filter.status = status;
  if (brandId) filter.brandId = brandId;
  if (categoryId) filter.categoryId = categoryId;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { slug: rx }, { tags: rx }];
  }

  const [total, products] = await Promise.all([
    Product.countDocuments(filter),
    Product.find(filter)
      .select('name slug images mrp discountPercent salePrice status totalStock isFeatured isBestseller brandId categoryId createdAt')
      .populate('brandId', 'name')
      .populate('categoryId', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);
  return { products, pagination: paginate(total, page, limit) };
}

export async function getProduct(id) {
  const product = await Product.findById(id)
    .populate('brandId', 'name slug')
    .populate('categoryId', 'name slug')
    .lean();
  if (!product) throw new AppError('Product not found', 404);

  const variants = await Variant.find({ productId: id }).sort({ createdAt: 1 }).lean();
  return { product, variants: variants.map(withAvailable) };
}

async function assertBrandAndCategory({ brandId, categoryId }) {
  if (brandId && !(await Brand.exists({ _id: brandId }))) throw new AppError('Brand not found', 404);
  if (categoryId && !(await Category.exists({ _id: categoryId }))) throw new AppError('Category not found', 404);
}

export async function createProduct(data) {
  await assertBrandAndCategory(data);
  const slug = await uniqueSlug(Product, data.name);
  // salePrice is calculated by the Product model from mrp and discountPercent
  return (await Product.create({ ...data, slug })).toObject();
}

export async function updateProduct(id, data) {
  const product = await Product.findById(id);
  if (!product) throw new AppError('Product not found', 404);
  await assertBrandAndCategory(data);

  const before = product.toObject();
  product.set(data);
  await product.save(); // validates and recalculates salePrice
  return { before, after: product.toObject() };
}

// "delete" = archive: the product disappears from the store but old orders keep working
export async function archiveProduct(id) {
  const product = await Product.findById(id);
  if (!product) throw new AppError('Product not found', 404);
  const previous = product.status;
  product.status = 'archived';
  await product.save();
  return { previous, product: product.toObject() };
}

// ---------------------------------------------------------------------------
// VARIANTS AND STOCK
// ---------------------------------------------------------------------------

export async function createVariant(productId, data, adminId) {
  if (!(await Product.exists({ _id: productId }))) throw new AppError('Product not found', 404);

  return mongoose.connection.transaction(async (session) => {
    const [variant] = await Variant.create([{ ...data, productId }], { session });
    if (data.stock > 0) {
      await StockMovement.create(
        [{ variantId: variant._id, type: 'restock', quantity: data.stock, stockAfter: data.stock, reason: 'Initial stock', adminId }],
        { session }
      );
    }
    await syncProductStock(productId, session);
    return withAvailable(variant.toObject());
  });
}

export async function updateVariant(id, data) {
  const variant = await Variant.findById(id);
  if (!variant) throw new AppError('Variant not found', 404);
  const before = variant.toObject();
  variant.set(data);
  await variant.save();
  await syncProductStock(variant.productId); // hiding a variant changes availability
  return { before, after: withAvailable(variant.toObject()) };
}

// Atomic stock change. The condition keeps stock from going below 0 or below the reserved quantity.
export async function adjustStock(variantId, { type, change, reason }, adminId) {
  return mongoose.connection.transaction(async (session) => {
    const variant = await Variant.findOneAndUpdate(
      { _id: variantId, $expr: { $gte: [{ $add: ['$stock', change] }, '$reservedStock'] } },
      { $inc: { stock: change } },
      { new: true, session }
    );

    if (!variant) {
      const exists = await Variant.exists({ _id: variantId }).session(session);
      throw exists
        ? new AppError('Stock cannot go below 0 or below the quantity reserved by customers', 409)
        : new AppError('Variant not found', 404);
    }

    await StockMovement.create(
      [{ variantId, type, quantity: change, stockAfter: variant.stock, reason, adminId }],
      { session }
    );
    return { variant: withAvailable(variant.toObject()), previousStock: variant.stock - change };
  });
}

export async function lowStock(limit = 50) {
  return Variant.aggregate([
    { $match: { isActive: true } },
    { $addFields: { available: { $subtract: ['$stock', '$reservedStock'] } } },
    { $match: { $expr: { $lte: ['$available', '$lowStockThreshold'] } } },
    { $sort: { available: 1 } },
    { $limit: limit },
    { $lookup: { from: Product.collection.name, localField: 'productId', foreignField: '_id', as: 'product' } },
    { $unwind: '$product' },
    { $match: { 'product.status': 'active' } },
    {
      $project: {
        sku: 1, size: 1, color: 1, stock: 1, reservedStock: 1, available: 1, lowStockThreshold: 1,
        productId: 1, productName: '$product.name', productSlug: '$product.slug',
      },
    },
  ]);
}

export async function listMovements({ variantId, page, limit }) {
  const filter = variantId ? { variantId } : {};
  const [total, movements] = await Promise.all([
    StockMovement.countDocuments(filter),
    StockMovement.find(filter)
      .populate('variantId', 'sku size color')
      .populate('adminId', 'name')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);
  return { movements, pagination: paginate(total, page, limit) };
}

// one-time repair: recalculates totalStock for every product
export async function resyncAllProductStock() {
  const rows = await Variant.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: '$productId',
        total: {
          $sum: {
            $cond: [
              { $gt: [{ $subtract: ['$stock', '$reservedStock'] }, 0] },
              { $subtract: ['$stock', '$reservedStock'] },
              0,
            ],
          },
        },
      },
    },
  ]);
  const totals = new Map(rows.map((r) => [String(r._id), r.total]));
  const products = await Product.find().select('_id').lean();

  if (products.length) {
    await Product.bulkWrite(
      products.map((p) => ({
        updateOne: { filter: { _id: p._id }, update: { $set: { totalStock: totals.get(String(p._id)) ?? 0 } } },
      }))
    );
  }
  return products.length;
}