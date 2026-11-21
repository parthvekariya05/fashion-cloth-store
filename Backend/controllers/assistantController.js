import { asyncHandler } from '../utils/asyncHandler.js';
import { chat as chatWithAssistant } from '../services/assistantService.js';

export const chat = asyncHandler(async (req, res) => {
  const result = await chatWithAssistant(req.user._id, req.body.message);
  res.json({ success: true, ...result });
});