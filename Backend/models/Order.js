import { Schema, model } from 'mongoose';

const orderItemSchema = new Schema({
  productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  variantId: { type: Schema.Types.ObjectId, ref: 'Variant', required: true },
  name: { type: String, required: true },
  sku: { type: String, required: true },
  size: String,
  color: String,
  image: String,
  price: { type: Number, required: true, min: 0 },
  mrp: { type: Number, min: 0 },
  quantity: { type: Number, required: true, min: 1 },
}, { _id: false });

const orderSchema = new Schema({
  orderNumber: { type: String, required: true, unique: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  items: { type: [orderItemSchema], validate: (v) => v.length > 0 },
  shippingAddress: {
    fullName: { type: String, required: true },
    phone: { type: String, required: true },
    line1: { type: String, required: true },
    line2: String,
    landmark: String,
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
  },
  subtotal: { type: Number, required: true, min: 0 },
  discount: { type: Number, default: 0, min: 0 },
  shippingFee: { type: Number, required: true, min: 0 },
  total: { type: Number, required: true, min: 0 },
  couponCode: String,
  couponId: { type: Schema.Types.ObjectId, ref: 'Coupon' },
  paymentMethod: { type: String, enum: ['cod', 'upi', 'card', 'netbanking'], required: true },
  paymentStatus: {
    type: String,
    enum: ['pay_on_delivery', 'pending', 'paid', 'failed', 'refunded'],
    required: true,
  },
  demoPayment: { transactionId: String, paidAt: Date },
  orderStatus: {
    type: String,
    enum: ['pending', 'placed', 'packed', 'shipped', 'delivered', 'cancelled', 'returned'],
    default: 'pending',
  },
  statusHistory: [{
    status: String,
    at: { type: Date, default: Date.now },
    by: { type: Schema.Types.ObjectId, ref: 'User' },
    _id: false,
  }],
  trackingReference: String,
  idempotencyKey: { type: String, required: true },
  estimatedDelivery: Date,
  reservationExpiresAt: Date, // online payment hold (set only while waiting for payment)
    confirmationEmailSentAt: Date, // makes sure the confirmation email is sent only once
  cancelledAt: Date,
  cancelReason: String,
  deliveredAt: Date,
}, { timestamps: true });

orderSchema.index({ userId: 1, createdAt: -1 });
orderSchema.index({ userId: 1, idempotencyKey: 1 }, { unique: true });
orderSchema.index({ orderStatus: 1 });
orderSchema.index({ paymentStatus: 1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ orderStatus: 1, reservationExpiresAt: 1 });

export default model('Order', orderSchema);
