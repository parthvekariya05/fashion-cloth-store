import { Schema, model } from 'mongoose';

const categorySchema = new Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  gender: { type: String, enum: ['men', 'women', 'kids', 'unisex'] },
  parentId: { type: Schema.Types.ObjectId, ref: 'Category', default: null },
  image: { url: String, publicId: String },
  sortOrder: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

categorySchema.index({ gender: 1 });
categorySchema.index({ parentId: 1 });

export default model('Category', categorySchema);
