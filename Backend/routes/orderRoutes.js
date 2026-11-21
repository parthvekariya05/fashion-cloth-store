import { Router } from 'express';
import { checkout, payDemo, cancel, list, getOne } from '../controllers/orderController.js';
import { protect } from '../middleware/auth.js';
import { validate, validateParams, validateQuery } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.js';
import {
  checkoutSchema,
  payDemoSchema,
  cancelSchema,
  listOrdersSchema,
} from '../validators/orderValidators.js';

const router = Router();
const byId = validateParams(idParamSchema);

router.use(protect); // login is required for every order action

router.post('/', validate(checkoutSchema), checkout);
router.get('/', validateQuery(listOrdersSchema), list);
router.get('/:id', byId, getOne);
router.post('/:id/pay-demo', byId, validate(payDemoSchema), payDemo);
router.post('/:id/cancel', byId, validate(cancelSchema), cancel);

export default router;