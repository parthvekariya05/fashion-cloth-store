import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { chat } from '../controllers/assistantController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { chatSchema } from '../validators/assistantValidators.js';
import { AiUsage } from '../models/index.js';

const router = Router();

// 15 messages per 10 minutes for each logged-in user
const assistantLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 15,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user._id),
  handler: async (req, res) => {
    await AiUsage.create({ userId: req.user._id, messageLength: 0, status: 'rate_limited' }).catch(() => {});
    res.status(429).json({ success: false, message: 'You are sending messages too fast. Please wait a few minutes.' });
  },
});

router.use(protect); // only logged-in customers can chat
router.post('/chat', assistantLimiter, validate(chatSchema), chat);

export default router;