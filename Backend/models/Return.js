import { Schema, model } from 'mongoose';

const returnSchema = new Schema({
  returnNumber: { type: String, unique: true, sparse: true },
  orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  items: [{
    variantId: { type: Schema.Types.ObjectId, ref: 'Variant', required: true },
    quantity: { type: Number, required: true, min: 1 },
    _id: false,
  }],
  reason: { type: String, required: true, trim: true, maxlength: 500 },
  status: {
    type: String,
    enum: ['requested', 'approved', 'rejected', 'received', 'refunded'],
    default: 'requested',
  },
  adminDecision: String,
  refundStatus: { type: String, enum: ['none', 'pending', 'completed'], default: 'none' },
  refundAmount: { type: Number, min: 0 },
  adminNote: String,
}, { timestamps: true });

// Rule (enforce in service): only within returnWindowDays (7) of order.deliveredAt
returnSchema.index({ orderId: 1 });
returnSchema.index({ userId: 1 });
returnSchema.index({ status: 1 });

export default model('Return', returnSchema);
