import { Router } from 'express';
import { list, create, update, remove } from '../controllers/addressController.js';
import { protect } from '../middleware/auth.js';
import { validate, validateParams } from '../middleware/validate.js';
import { idParamSchema } from '../validators/common.js';
import { createAddressSchema, updateAddressSchema } from '../validators/addressValidators.js';

const router = Router();
const byId = validateParams(idParamSchema);

router.use(protect);

router.get('/', list);
router.post('/', validate(createAddressSchema), create);
router.patch('/:id', byId, validate(updateAddressSchema), update);
router.delete('/:id', byId, remove);

export default router;