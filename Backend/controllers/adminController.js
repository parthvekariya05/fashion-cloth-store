import { asyncHandler } from '../utils/asyncHandler.js';
import { logAudit, diffOf, listAuditLogs as fetchAuditLogs } from '../utils/audit.js';
import * as catalog from '../services/adminCatalogService.js';
import * as ordersService from '../services/adminOrderService.js';
import { uploadProductImage } from '../services/uploadService.js';
import { cancelOrderAsAdmin } from '../services/orderService.js';

const ok = (res, data, status = 200) => res.status(status).json({ success: true, ...data });
const idOf = (req) => req.validatedParams.id;

// ---------- dashboard and uploads ----------
export const dashboard = asyncHandler(async (req, res) => {
  ok(res, { dashboard: await ordersService.getDashboard() });
});

export const uploadImage = asyncHandler(async (req, res) => {
  const image = await uploadProductImage(req.file);
  await logAudit(req, { action: 'image.upload', entity: 'image', after: { publicId: image.publicId } });
  ok(res, { image }, 201);
});

// ---------- brands ----------
export const listBrands = asyncHandler(async (req, res) => {
  ok(res, { brands: await catalog.listBrands() });
});

export const createBrand = asyncHandler(async (req, res) => {
  const brand = await catalog.createBrand(req.body);
  await logAudit(req, { action: 'brand.create', entity: 'brand', entityId: brand._id, after: { name: brand.name } });
  ok(res, { brand }, 201);
});

export const updateBrand = asyncHandler(async (req, res) => {
  const { before, after } = await catalog.updateBrand(idOf(req), req.body);
  await logAudit(req, { action: 'brand.update', entity: 'brand', entityId: after._id, ...diffOf(before, req.body) });
  ok(res, { brand: after });
});

// ---------- categories ----------
export const listCategories = asyncHandler(async (req, res) => {
  ok(res, { categories: await catalog.listCategories() });
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await catalog.createCategory(req.body);
  await logAudit(req, { action: 'category.create', entity: 'category', entityId: category._id, after: { name: category.name } });
  ok(res, { category }, 201);
});

export const updateCategory = asyncHandler(async (req, res) => {
  const { before, after } = await catalog.updateCategory(idOf(req), req.body);
  await logAudit(req, { action: 'category.update', entity: 'category', entityId: after._id, ...diffOf(before, req.body) });
  ok(res, { category: after });
});

// ---------- products ----------
export const listProducts = asyncHandler(async (req, res) => {
  ok(res, await catalog.listProducts(req.validatedQuery));
});

export const getProduct = asyncHandler(async (req, res) => {
  ok(res, await catalog.getProduct(idOf(req)));
});

export const createProduct = asyncHandler(async (req, res) => {
  const product = await catalog.createProduct(req.body);
  await logAudit(req, {
    action: 'product.create',
    entity: 'product',
    entityId: product._id,
    after: { name: product.name, mrp: product.mrp, discountPercent: product.discountPercent, status: product.status },
  });
  ok(res, { product }, 201);
});

export const updateProduct = asyncHandler(async (req, res) => {
  const { before, after } = await catalog.updateProduct(idOf(req), req.body);
  await logAudit(req, { action: 'product.update', entity: 'product', entityId: after._id, ...diffOf(before, req.body) });
  ok(res, { product: after });
});

export const archiveProduct = asyncHandler(async (req, res) => {
  const { previous, product } = await catalog.archiveProduct(idOf(req));
  await logAudit(req, {
    action: 'product.archive',
    entity: 'product',
    entityId: product._id,
    before: { status: previous },
    after: { status: 'archived' },
  });
  ok(res, { product });
});

// ---------- variants and stock ----------
export const createVariant = asyncHandler(async (req, res) => {
  const variant = await catalog.createVariant(idOf(req), req.body, req.user._id);
  await logAudit(req, {
    action: 'variant.create',
    entity: 'variant',
    entityId: variant._id,
    after: { sku: variant.sku, size: variant.size, color: variant.color, stock: variant.stock },
  });
  ok(res, { variant }, 201);
});

export const updateVariant = asyncHandler(async (req, res) => {
  const { before, after } = await catalog.updateVariant(idOf(req), req.body);
  await logAudit(req, { action: 'variant.update', entity: 'variant', entityId: after._id, ...diffOf(before, req.body) });
  ok(res, { variant: after });
});

export const adjustStock = asyncHandler(async (req, res) => {
  const { variant, previousStock } = await catalog.adjustStock(idOf(req), req.body, req.user._id);
  await logAudit(req, {
    action: 'stock.adjust',
    entity: 'variant',
    entityId: variant._id,
    before: { stock: previousStock },
    after: { stock: variant.stock, change: req.body.change, reason: req.body.reason },
  });
  ok(res, { variant });
});

export const getLowStock = asyncHandler(async (req, res) => {
  ok(res, { lowStock: await catalog.lowStock(100) });
});

export const listMovements = asyncHandler(async (req, res) => {
  ok(res, await catalog.listMovements(req.validatedQuery));
});

export const resyncStock = asyncHandler(async (req, res) => {
  const products = await catalog.resyncAllProductStock();
  await logAudit(req, { action: 'stock.resync', entity: 'product', after: { products } });
  ok(res, { message: `Stock totals recalculated for ${products} products` });
});

// ---------- orders ----------
export const listOrders = asyncHandler(async (req, res) => {
  ok(res, await ordersService.listOrders(req.validatedQuery));
});

export const getOrder = asyncHandler(async (req, res) => {
  ok(res, { order: await ordersService.getOrder(idOf(req)) });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { previous, order } = await ordersService.updateStatus(req.user._id, idOf(req), req.body);
  await logAudit(req, {
    action: 'order.status',
    entity: 'order',
    entityId: order._id,
    before: { orderStatus: previous },
    after: { orderStatus: order.orderStatus, trackingReference: order.trackingReference },
  });
  ok(res, { order });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await cancelOrderAsAdmin(idOf(req), req.user._id, req.body.reason);
  await logAudit(req, {
    action: 'order.cancel',
    entity: 'order',
    entityId: order._id,
    after: { orderStatus: 'cancelled', reason: req.body.reason },
  });
  ok(res, { order });
});

export const markCodPaid = asyncHandler(async (req, res) => {
  const order = await ordersService.markCodPaid(idOf(req));
  await logAudit(req, {
    action: 'order.markPaid',
    entity: 'order',
    entityId: order._id,
    before: { paymentStatus: 'pay_on_delivery' },
    after: { paymentStatus: 'paid' },
  });
  ok(res, { order });
});

// ---------- audit log ----------
export const listAuditLogs = asyncHandler(async (req, res) => {
  ok(res, await fetchAuditLogs(req.validatedQuery));
});