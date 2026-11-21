import { Schema, model } from 'mongoose';

const reviewSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true }, // verified buyer only
  rating: { type: Number, required: true, min: 1, max: 5 },
  title: { type: String, maxlength: 100, trim: true },
  comment: { type: String, maxlength: 1000, trim: true }, // sanitize (XSS) before saving
  status: { type: String, enum: ['pending', 'published', 'hidden'], default: 'pending' },
}, { timestamps: true });

reviewSchema.index({ userId: 1, productId: 1 }, { unique: true });
reviewSchema.index({ productId: 1, status: 1 });

export default model('Review', reviewSchema);
