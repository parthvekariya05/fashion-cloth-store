import { Schema, model } from 'mongoose';

const brandSchema = new Schema({
  name: { type: String, required: true, unique: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  logo: { url: String, publicId: String },
  description: String,
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

brandSchema.index({ isActive: 1 });

export default model('Brand', brandSchema);
