import { Router } from 'express';
import {
  listProducts,
  getFilterOptions,
  suggest,
  getProduct,
} from '../controllers/productController.js';
import { validateQuery } from '../middleware/validate.js';
import { listProductsSchema, suggestSchema } from '../validators/productValidators.js';

const router = Router();

// fixed paths must come before '/:slug'
router.get('/', validateQuery(listProductsSchema), listProducts);
router.get('/filters', getFilterOptions);
router.get('/suggestions', validateQuery(suggestSchema), suggest);
router.get('/:slug', getProduct);

export default router;