import { Schema, model } from 'mongoose';

const reservationSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  variantId: { type: Schema.Types.ObjectId, ref: 'Variant', required: true, index: true },
  quantity: { type: Number, required: true, min: 1 },
  expiresAt: { type: Date, required: true },
  orderId: { type: Schema.Types.ObjectId, ref: 'Order' },
}, { timestamps: true });

// TTL: MongoDB deletes the document at expiresAt.
// A cleanup job must also release variant.reservedStock (backend stage).
reservationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default model('StockReservation', reservationSchema);
