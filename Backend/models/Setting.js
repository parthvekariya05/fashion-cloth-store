import { Schema, model } from 'mongoose';

const settingSchema = new Schema({
  key: { type: String, default: 'store', unique: true, immutable: true }, // single document
  storeName: { type: String, default: 'Fashion Cloth Store' },
  contactEmail: String,
  contactPhone: String,
  address: String,
  shippingFee: { type: Number, default: 99, min: 0 },
  freeShippingAbove: { type: Number, min: 0 },
  returnWindowDays: { type: Number, default: 7, min: 0 },
  defaultLowStockThreshold: { type: Number, default: 5, min: 0 },
  announcementText: String,
}, { timestamps: true });

export default model('Setting', settingSchema);
