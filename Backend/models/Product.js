import { Schema, model } from 'mongoose';

const productSchema = new Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  description: String, // sanitize (XSS) in the service layer before saving
  careInstructions: String,
  brandId: { type: Schema.Types.ObjectId, ref: 'Brand', required: true },
  categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
  gender: { type: String, enum: ['men', 'women', 'kids', 'unisex'], required: true },
  images: [{ url: { type: String, required: true }, publicId: String, alt: String }],
  mrp: { type: Number, required: true, min: 1 },
  discountPercent: { type: Number, min: 0, max: 90, default: 0 },
  salePrice: { type: Number, min: 0 }, // always computed on the server
  tags: [{ type: String, lowercase: true, trim: true }],
  isFeatured: { type: Boolean, default: false },
  isBestseller: { type: Boolean, default: false },
  ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
  ratingCount: { type: Number, default: 0, min: 0 },
  totalStock: { type: Number, default: 0, min: 0 },
  status: { type: String, enum: ['draft', 'active', 'archived'], default: 'draft' },
  seo: { title: String, description: String },
}, { timestamps: true });

// salePrice is never trusted from the client
productSchema.pre('validate', function () {
  this.salePrice = Math.round(this.mrp * (1 - (this.discountPercent || 0) / 100));
  if (this.status === 'active' && (!this.images || this.images.length < 1)) {
    this.invalidate('images', 'Active product needs at least 1 image');
  }
});

productSchema.index({ name: 'text', tags: 'text', description: 'text' });
productSchema.index({ brandId: 1 });
productSchema.index({ categoryId: 1 });
productSchema.index({ gender: 1, status: 1 });
productSchema.index({ salePrice: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ isFeatured: 1 });
productSchema.index({ isBestseller: 1 });

export default model('Product', productSchema);
