import { Schema, model } from 'mongoose';

const contactSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  subject: { type: String, trim: true },
  message: { type: String, required: true, maxlength: 1000, trim: true },
  status: { type: String, enum: ['new', 'read', 'resolved'], default: 'new' },
}, { timestamps: true });

export default model('ContactMessage', contactSchema);
