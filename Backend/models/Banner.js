import { Schema, model } from 'mongoose';

const bannerSchema = new Schema({
  title: String,
  image: { url: { type: String, required: true }, publicId: String },
  link: String,
  position: { type: String, enum: ['hero', 'offer', 'category'], default: 'hero' },
  sortOrder: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export default model('Banner', bannerSchema);
