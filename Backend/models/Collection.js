import { Schema, model } from 'mongoose';

const collectionSchema = new Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  description: String,
  image: { url: String, publicId: String },
  productIds: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export default model('Collection', collectionSchema);
