import { Schema, model } from 'mongoose';

const addressSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  fullName: { type: String, required: true, trim: true },
  phone: { type: String, required: true, match: /^\d{10}$/ },
  line1: { type: String, required: true, trim: true },
  line2: { type: String, trim: true },
  landmark: { type: String, trim: true },
  city: { type: String, required: true, trim: true },
  state: { type: String, required: true, trim: true },
  pincode: { type: String, required: true, match: /^\d{6}$/ },
  type: { type: String, enum: ['home', 'work', 'other'], default: 'home' },
  isDefault: { type: Boolean, default: false },
}, { timestamps: true });

// max 10 addresses per user
addressSchema.pre('save', async function () {
  if (this.isNew) {
    const count = await this.constructor.countDocuments({ userId: this.userId });
    if (count >= 10) throw new Error('Maximum 10 addresses allowed per user');
  }
});

// only one default address per user
addressSchema.post('save', async function () {
  if (this.isDefault) {
    await this.constructor.updateMany(
      { userId: this.userId, _id: { $ne: this._id } },
      { isDefault: false }
    );
  }
});

export default model('Address', addressSchema);
