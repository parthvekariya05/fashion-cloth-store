import { Router } from 'express';
import { listBrands, listCategories } from '../controllers/catalogController.js';

const router = Router();

router.get('/brands', listBrands);
router.get('/categories', listCategories);

export default router;