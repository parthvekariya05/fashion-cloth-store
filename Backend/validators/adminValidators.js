import { z } from 'zod';
import { objectId } from './common.js';
import { cleanText } from '../utils/sanitize.js';

const nonEmpty = (d) => Object.keys(d).length > 0;
const NOTHING = 'Nothing to update';

// plain text: trimmed, length checked, HTML tags removed
const text = (min, max) => z.string().trim().min(min).max(max).transform(cleanText);
const optText = (max) => z.string().trim().max(max).transform(cleanText).optional();

const httpsUrl = z
  .string()
  .trim()
  .max(500)
  .url()
  .refine((u) => u.startsWith('https://'), 'Image URL must start with https://');
const image = z.object({ url: httpsUrl, publicId: z.string().trim().max(200).optional() });
const productImage = image.extend({ alt: optText(150) });

const page = z.coerce.number().int().min(1).default(1);
const limit = (max, def) => z.coerce.number().int().min(1).max(max).default(def);

// ---------- brands ----------
const brandFields = {
  name: text(2, 60),
  description: optText(500),
  logo: image.optional(),
  isActive: z.boolean().optional(),
};
export const brandCreateSchema = z.object(brandFields);
// logo can be null here, which means "remove the logo"
export const brandUpdateSchema = z.object({ ...brandFields, logo: image.nullable().optional() }).partial().refine(nonEmpty, NOTHING);

// ---------- categories ----------
const categoryFields = {
  name: text(2, 60),
  gender: z.enum(['men', 'women', 'kids', 'unisex']).optional(),
  parentId: objectId.nullable().optional(),
  image: image.optional(),
  sortOrder: z.number().int().min(0).max(1000).optional(),
  isActive: z.boolean().optional(),
};
export const categoryCreateSchema = z.object(categoryFields);
export const categoryUpdateSchema = z.object(categoryFields).partial().refine(nonEmpty, NOTHING);

// ---------- products (salePrice, ratings and totalStock can never be sent by the client) ----------
const productFields = {
  name: text(2, 150),
  description: optText(3000),
  careInstructions: optText(1000),
  brandId: objectId,
  categoryId: objectId,
  gender: z.enum(['men', 'women', 'kids', 'unisex']),
  images: z.array(productImage).max(8),
  mrp: z.number().int().min(1).max(1000000),
  discountPercent: z.number().int().min(0).max(90),
  tags: z.array(z.string().trim().toLowerCase().min(1).max(30).transform(cleanText)).max(20),
  isFeatured: z.boolean(),
  isBestseller: z.boolean(),
  status: z.enum(['draft', 'active', 'archived']),
  seo: z.object({ title: optText(70), description: optText(160) }),
};

export const productCreateSchema = z.object({
  ...productFields,
  images: productFields.images.default([]),
  discountPercent: productFields.discountPercent.default(0),
  tags: productFields.tags.default([]),
  isFeatured: productFields.isFeatured.default(false),
  isBestseller: productFields.isBestseller.default(false),
  status: productFields.status.default('draft'),
  seo: productFields.seo.optional(),
});
export const productUpdateSchema = z.object(productFields).partial().refine(nonEmpty, NOTHING);

export const adminProductListSchema = z.object({
  q: z.string().trim().max(60).optional(),
  status: z.enum(['draft', 'active', 'archived']).optional(),
  brandId: objectId.optional(),
  categoryId: objectId.optional(),
  page,
  limit: limit(50, 20),
});

// ---------- variants and stock ----------
const variantFields = {
  sku: z.string().trim().regex(/^[A-Za-z0-9][A-Za-z0-9-]{2,39}$/, 'SKU must be 3-40 letters, numbers or -'),
  size: text(1, 20),
  color: text(2, 30),
  colorHex: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'Use a color like #FF0000').optional(),
  lowStockThreshold: z.number().int().min(0).max(1000),
  isActive: z.boolean(),
};

export const variantCreateSchema = z.object({
  ...variantFields,
  stock: z.number().int().min(0).max(100000).default(0),
  lowStockThreshold: variantFields.lowStockThreshold.default(5),
  isActive: z.undefined().optional(), // new variants are always active
});
// stock is changed only through the stock endpoint, so it is not allowed here
export const variantUpdateSchema = z.object(variantFields).partial().refine(nonEmpty, NOTHING);

export const stockAdjustSchema = z
  .object({
    type: z.enum(['restock', 'adjustment']),
    change: z
      .number()
      .int()
      .refine((n) => n !== 0, 'Change cannot be 0')
      .refine((n) => Math.abs(n) <= 100000, 'Change is too large'),
    reason: text(3, 200),
  })
  .refine((d) => d.type !== 'restock' || d.change > 0, {
    message: 'Restock must be a positive number',
    path: ['change'],
  });

export const movementListSchema = z.object({
  variantId: objectId.optional(),
  page,
  limit: limit(100, 30),
});

// ---------- orders ----------
const ORDER_STATUS = ['pending', 'placed', 'packed', 'shipped', 'delivered', 'cancelled', 'returned'];
const PAYMENT_STATUS = ['pay_on_delivery', 'pending', 'paid', 'failed', 'refunded'];

export const adminOrderListSchema = z.object({
  q: z.string().trim().max(40).optional(),
  status: z.enum(ORDER_STATUS).optional(),
  paymentStatus: z.enum(PAYMENT_STATUS).optional(),
  page,
  limit: limit(50, 20),
});

export const orderStatusSchema = z.object({
  status: z.enum(['packed', 'shipped', 'delivered']),
  trackingReference: z.string().trim().max(100).transform(cleanText).optional(),
});

export const adminCancelSchema = z.object({ reason: text(3, 200) });

export const auditListSchema = z.object({
  entity: z.string().trim().max(40).optional(),
  page,
  limit: limit(100, 30),
});