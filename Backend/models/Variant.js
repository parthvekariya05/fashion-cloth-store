import { Schema, model } from 'mongoose';
import { syncProductStock } from '../services/stockSync.js';

const variantSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
  size: { type: String, required: true, trim: true },
  color: { type: String, required: true, trim: true },
  colorHex: { type: String, match: /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/ },
  stock: { type: Number, required: true, min: 0 },
  reservedStock: { type: Number, default: 0, min: 0 },
  lowStockThreshold: { type: Number, default: 5, min: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

variantSchema.index({ productId: 1, size: 1, color: 1 }, { unique: true });

// available stock = stock - reservedStock
variantSchema.virtual('available').get(function () {
  return this.stock - this.reservedStock;
});
variantSchema.set('toJSON', { virtuals: true });
variantSchema.set('toObject', { virtuals: true });

// Keep product.totalStock correct whenever stock changes (orders, cancels, admin edits).
const safeSync = async (productId, session) => {
  try {
    await syncProductStock(productId, session);
  } catch (err) {
    console.error('Product stock sync failed:', err.message);
  }
};

variantSchema.post('findOneAndUpdate', async function (doc) {
  if (doc?.productId) await safeSync(doc.productId, this.getOptions().session);
});

variantSchema.post('updateOne', async function () {
  const id = this.getFilter()._id;
  if (!id) return;
  const session = this.getOptions().session;
  const variant = await this.model.findOne({ _id: id }).select('productId').session(session || null).lean();
  if (variant) await safeSync(variant.productId, session);
});

export default model('Variant', variantSchema);