import { Router } from 'express';
import multer from 'multer';
import * as c from '../controllers/adminController.js';
import AppError from '../utils/AppError.js';
import { protect, restrictTo } from '../middleware/auth.js';
import { validate, validateParams, validateQuery } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.js';
import {
  brandCreateSchema,
  brandUpdateSchema,
  categoryCreateSchema,
  categoryUpdateSchema,
  productCreateSchema,
  productUpdateSchema,
  adminProductListSchema,
  variantCreateSchema,
  variantUpdateSchema,
  stockAdjustSchema,
  movementListSchema,
  adminOrderListSchema,
  orderStatusSchema,
  adminCancelSchema,
  auditListSchema,
} from '../validators/adminValidators.js';

const router = Router();
const byId = validateParams(idParamSchema);

// images: kept in memory, 5 MB max, JPG / PNG / WebP only (the file content is checked again in the service)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) =>
    ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)
      ? cb(null, true)
      : cb(new AppError('Only JPG, PNG or WebP images are allowed', 400)),
});

// every route below needs a logged-in admin (the role is read from the database)
router.use(protect, restrictTo('admin'));

router.get('/dashboard', c.dashboard);
router.post('/uploads/image', upload.single('image'), c.uploadImage);

router.get('/brands', c.listBrands);
router.post('/brands', validate(brandCreateSchema), c.createBrand);
router.patch('/brands/:id', byId, validate(brandUpdateSchema), c.updateBrand);

router.get('/categories', c.listCategories);
router.post('/categories', validate(categoryCreateSchema), c.createCategory);
router.patch('/categories/:id', byId, validate(categoryUpdateSchema), c.updateCategory);

router.get('/products', validateQuery(adminProductListSchema), c.listProducts);
router.post('/products', validate(productCreateSchema), c.createProduct);
router.get('/products/:id', byId, c.getProduct);
router.patch('/products/:id', byId, validate(productUpdateSchema), c.updateProduct);
router.delete('/products/:id', byId, c.archiveProduct);
router.post('/products/:id/variants', byId, validate(variantCreateSchema), c.createVariant);

router.patch('/variants/:id', byId, validate(variantUpdateSchema), c.updateVariant);
router.post('/variants/:id/stock', byId, validate(stockAdjustSchema), c.adjustStock);

router.get('/stock/low', c.getLowStock);
router.get('/stock/movements', validateQuery(movementListSchema), c.listMovements);
router.post('/stock/resync', c.resyncStock);

router.get('/orders', validateQuery(adminOrderListSchema), c.listOrders);
router.get('/orders/:id', byId, c.getOrder);
router.patch('/orders/:id/status', byId, validate(orderStatusSchema), c.updateOrderStatus);
router.post('/orders/:id/cancel', byId, validate(adminCancelSchema), c.cancelOrder);
router.post('/orders/:id/mark-paid', byId, c.markCodPaid);

router.get('/audit-logs', validateQuery(auditListSchema), c.listAuditLogs);

export default router;