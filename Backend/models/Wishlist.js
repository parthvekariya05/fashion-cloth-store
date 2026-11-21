import { Schema, model } from 'mongoose';

const wishlistSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  productIds: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
}, { timestamps: true });

// no duplicate products
wishlistSchema.pre('save', function () {
  const seen = new Set();
  this.productIds = this.productIds.filter((id) => {
    const k = String(id);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
});

export default model('Wishlist', wishlistSchema);
