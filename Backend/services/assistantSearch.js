import { Product, Variant, Brand, Category } from '../models/index.js';

// Fields shown on a product card (same shape as the shop pages)
export const CARD_FIELDS =
  'name slug images mrp discountPercent salePrice ratingAvg ratingCount gender brandId categoryId isFeatured isBestseller totalStock';

const CONTEXT_TTL_MS = 5 * 60 * 1000;
let cache = { at: 0, data: null };

// categories, brands and colors change rarely, so they are cached for 5 minutes
export async function loadContext() {
  if (cache.data && Date.now() - cache.at < CONTEXT_TTL_MS) return cache.data;

  const [categories, brands, colors] = await Promise.all([
    Category.find({ isActive: true }).select('name slug gender parentId').lean(),
    Brand.find({ isActive: true }).select('_id').lean(),
    Variant.distinct('color', { isActive: true }),
  ]);

  cache = {
    at: Date.now(),
    data: {
      categories,
      categoryIds: categories.map((c) => c._id),
      brandIds: brands.map((b) => b._id),
      colors,
    },
  };
  return cache.data;
}

async function queryProducts(parsed, ctx, { useColor, useCategory }) {
  const filter = {
    status: 'active',
    totalStock: { $gt: 0 }, // only products that are in stock
    brandId: { $in: ctx.brandIds },
    categoryId: { $in: useCategory ? parsed.categoryIds : ctx.categoryIds },
  };
  if (parsed.gender) filter.gender = { $in: [parsed.gender, 'unisex'] };
  if (parsed.minPrice !== undefined || parsed.maxPrice !== undefined) {
    filter.salePrice = {};
    if (parsed.minPrice !== undefined) filter.salePrice.$gte = parsed.minPrice;
    if (parsed.maxPrice !== undefined) filter.salePrice.$lte = parsed.maxPrice;
  }
  if (useColor) {
    const ids = await Variant.distinct('productId', {
      isActive: true,
      color: { $in: parsed.colors },
      $expr: { $gt: ['$stock', '$reservedStock'] },
    });
    filter._id = { $in: ids };
  }

  return Product.find(filter)
    .select(`${CARD_FIELDS} tags`)
    .populate('brandId', 'name slug')
    .populate('categoryId', 'name slug')
    .sort({ createdAt: -1 })
    .limit(80)
    .lean();
}

function score(p, parsed) {
  const text = `${p.name} ${(p.tags || []).join(' ')}`.toLowerCase();
  let s = 0;
  for (const k of parsed.keywords) if (text.includes(k)) s += 3;
  if (parsed.hintCategoryIds.some((id) => id.equals(p.categoryId._id))) s += 2;
  if (p.isFeatured) s += 1;
  if (p.isBestseller) s += 1;
  if (p.ratingAvg >= 4) s += 1;
  if (p.discountPercent >= 30) s += 0.5;
  return s;
}

// the best matches, with a mix of categories when the customer did not name one
function pickBest(products, parsed, limit) {
  const perCategory = parsed.categoryIds.length ? limit : 4;
  const counts = new Map();
  const chosen = [];
  const ranked = products.map((p) => ({ p, s: score(p, parsed) })).sort((a, b) => b.s - a.s);

  for (const { p } of ranked) {
    const key = String(p.categoryId._id);
    if ((counts.get(key) || 0) >= perCategory) continue;
    counts.set(key, (counts.get(key) || 0) + 1);
    chosen.push(p);
    if (chosen.length === limit) break;
  }
  return chosen;
}

// The order in which the search is tried. Budget and gender are never relaxed.
export function searchSteps(parsed) {
  const wantsColor = parsed.colors.length > 0;
  const wantsCategory = parsed.categoryIds.length > 0;

  const steps = [{ useColor: wantsColor, useCategory: wantsCategory }];
  if (wantsColor) steps.push({ useColor: false, useCategory: wantsCategory });
  if (wantsCategory) steps.push({ useColor: false, useCategory: false });

  return steps.map((step) => ({
    ...step,
    relaxed: [
      ...(wantsColor && !step.useColor ? ['color'] : []),
      ...(wantsCategory && !step.useCategory ? ['category'] : []),
    ],
  }));
}

// Finds real, in-stock products. If nothing matches, the color and then the
// category are relaxed and the caller is told what was relaxed.
export async function findCandidates(parsed, ctx, limit = 12) {
  for (const step of searchSteps(parsed)) {
    const found = await queryProducts(parsed, ctx, step);
    if (found.length === 0) continue;

    const products = pickBest(found, parsed, limit);

    // colors and sizes that are really in stock, for the AI to read
    const variants = await Variant.find({
      productId: { $in: products.map((p) => p._id) },
      isActive: true,
      $expr: { $gt: ['$stock', '$reservedStock'] },
    })
      .select('productId size color')
      .lean();
    const colorsOf = new Map();
    const sizesOf = new Map();
    for (const v of variants) {
      const key = String(v.productId);
      if (!colorsOf.has(key)) colorsOf.set(key, new Set());
      if (!sizesOf.has(key)) sizesOf.set(key, new Set());
      colorsOf.get(key).add(v.color);
      sizesOf.get(key).add(v.size);
    }

    const candidates = products.map((p, i) => ({
      ref: `P${i + 1}`,
      id: String(p._id),
      name: p.name,
      brand: p.brandId.name,
      category: p.categoryId.name,
      gender: p.gender,
      price: p.salePrice,
      tags: (p.tags || []).slice(0, 6),
      colors: [...(colorsOf.get(String(p._id)) || [])],
      sizes: [...(sizesOf.get(String(p._id)) || [])],
    }));

    return { candidates, relaxed: step.relaxed };
  }
  return { candidates: [], relaxed: [] };
}