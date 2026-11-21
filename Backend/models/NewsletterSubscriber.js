import { Schema, model } from 'mongoose';

const subscriberSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  subscribedAt: { type: Date, default: Date.now },
}, { timestamps: true });

export default model('NewsletterSubscriber', subscriberSchema);
