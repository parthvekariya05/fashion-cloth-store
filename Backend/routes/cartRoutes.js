import { Router } from 'express';
import {
  getCart,
  addItem,
  updateItem,
  removeItem,
  clearCart,
  saveForLater,
  moveToCart,
  removeSaved,
} from '../controllers/cartController.js';
import { optionalAuth } from '../middleware/auth.js';
import { cartOwner } from '../middleware/cartOwner.js';
import { validate, validateParams } from '../middleware/validate.js';
import { addItemSchema, updateQtySchema, variantParamSchema } from '../validators/cartValidators.js';

const router = Router();
const byVariant = validateParams(variantParamSchema);

// works for guests (guestId cookie) and logged-in users
router.use(optionalAuth, cartOwner);

router.get('/', getCart);
router.delete('/', clearCart);
router.post('/items', validate(addItemSchema), addItem);
router.patch('/items/:variantId', byVariant, validate(updateQtySchema), updateItem);
router.delete('/items/:variantId', byVariant, removeItem);
router.post('/items/:variantId/save-for-later', byVariant, saveForLater);
router.post('/saved/:variantId/move-to-cart', byVariant, moveToCart);
router.delete('/saved/:variantId', byVariant, removeSaved);

export default router;