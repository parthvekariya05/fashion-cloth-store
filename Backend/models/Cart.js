import { Schema, model } from 'mongoose';

const itemSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  variantId: { type: Schema.Types.ObjectId, ref: 'Variant', required: true },
  quantity: { type: Number, required: true, min: 1, max: 10 },
}, { _id: false });

const cartSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User' },
  guestId: { type: String },
  items: [itemSchema],
  savedForLater: [itemSchema],
  couponCode: { type: String, uppercase: true, trim: true },
}, { timestamps: true });

// prices are never stored in the cart
cartSchema.index({ userId: 1 }, { unique: true, sparse: true });
cartSchema.index({ guestId: 1 }, { unique: true, sparse: true });
// guest carts auto-delete 30 days after last update
cartSchema.index(
  { updatedAt: 1 },
  { expireAfterSeconds: 60 * 60 * 24 * 30, partialFilterExpression: { guestId: { $exists: true } } }
);

export default model('Cart', cartSchema);
