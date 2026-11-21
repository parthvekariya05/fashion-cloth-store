import { Schema, model } from 'mongoose';

// Never store the message text or personal data here.
const aiUsageSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  messageLength: { type: Number, min: 0, max: 500 },
  returnedProductIds: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
  status: { type: String, enum: ['success', 'failed', 'timeout', 'rate_limited'], required: true },
  tokensUsed: { type: Number, default: 0, min: 0 },
}, { timestamps: true });

aiUsageSchema.index({ userId: 1, createdAt: -1 });

export default model('AiUsage', aiUsageSchema);
