import { Schema, model } from 'mongoose';

const movementSchema = new Schema({
  variantId: { type: Schema.Types.ObjectId, ref: 'Variant', required: true, index: true },
  type: { type: String, enum: ['sale', 'cancel', 'return', 'adjustment', 'restock'], required: true },
  quantity: { type: Number, required: true }, // positive or negative
  stockAfter: Number,
  reason: String,
  orderId: { type: Schema.Types.ObjectId, ref: 'Order' },
  adminId: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

movementSchema.index({ createdAt: -1 });

export default model('StockMovement', movementSchema);
