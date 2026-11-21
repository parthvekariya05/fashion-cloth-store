import { Schema, model } from 'mongoose';

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  phone: { type: String, match: /^\d{10}$/ },
  avatar: { url: String, publicId: String },
  role: { type: String, enum: ['customer', 'admin', 'support'], default: 'customer' },
  isActive: { type: Boolean, default: true },
  failedLoginAttempts: { type: Number, default: 0 },
  lockUntil: Date,
  resetTokenHash: { type: String, select: false },
  resetTokenExpires: Date,
  recentSearches: { type: [String], validate: (v) => v.length <= 10 },
  recentlyViewed: { type: [{ type: Schema.Types.ObjectId, ref: 'Product' }], validate: (v) => v.length <= 20 },
  lastLoginAt: Date,
    passwordChangedAt: Date, // login sessions created before this time are no longer valid
}, { timestamps: true });

userSchema.index({ role: 1 });

export default model('User', userSchema);
