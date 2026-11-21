import { Schema, model } from 'mongoose';

const sizeGuideSchema = new Schema({
  categoryId: { type: Schema.Types.ObjectId, ref: 'Category', required: true, unique: true },
  title: String,
  columns: [String],
  rows: [[String]],
}, { timestamps: true });

export default model('SizeGuide', sizeGuideSchema);
