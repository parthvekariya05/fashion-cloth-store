import mongoose from 'mongoose';
import { randomBytes } from 'node:crypto';
import {
  Cart,
  Variant,
  Product,
  Address,
  Order,
  Setting,
  StockMovement,
  StockReservation,
} from '../models/index.js';
import { nextSequence } from '../models/Counter.js';
import AppError from '../utils/AppError.js';
import { shippingFor } from '../utils/pricing.js';

const RESERVATION_MINUTES = 15; // time allowed to pay for online orders
const DELIVERY_DAYS = 5;
const CANCELLABLE = ['pending', 'placed', 'packed']; // cancel only before shipped

const availableOf = (v) => Math.max(0, v.stock - v.reservedStock);
const sum = (arr, fn) => arr.reduce((t, x) => t + fn(x), 0);
const byVariant = (a, b) => String(a.variantId).localeCompare(String(b.variantId));

// customer-facing shape (never expose the idempotency key)
function toView(order) {
  const o = order.toObject ? order.toObject() : { ...order };
  delete o.idempotencyKey;
  delete o.__v;
  if (o.reservationExpiresAt) o.payBy = o.reservationExpiresAt;
  delete o.reservationExpiresAt;
  return o;
}

async function generateOrderNumber() {
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const seq = await nextSequence(`order-${day}`);
  return `FCS-${day}-${String(seq).padStart(4, '0')}`;
}

// ---------------------------------------------------------------------------
// CHECKOUT
// ---------------------------------------------------------------------------

async function createOrderInTransaction(session, { userId, addressId, paymentMethod, idempotencyKey, orderNumber }) {
  const cart = await Cart.findOne({ userId }).session(session);
  if (!cart || cart.items.length === 0) throw new AppError('Your cart is empty', 400);

  const address = await Address.findOne({ _id: addressId, userId }).session(session).lean();
  if (!address) throw new AppError('Address not found', 404);

  const variants = await Variant.find({ _id: { $in: cart.items.map((i) => i.variantId) } })
    .session(session)
    .lean();
  const products = await Product.find({ _id: { $in: variants.map((v) => v.productId) }, status: 'active' })
    .select('name images mrp salePrice brandId categoryId')
    .populate('brandId', 'isActive')
    .populate('categoryId', 'isActive')
    .session(session)
    .lean();

  const vMap = new Map(variants.map((v) => [String(v._id), v]));
  const pMap = new Map(products.map((p) => [String(p._id), p]));

  // validate every line; prices always come from the database
  const lines = cart.items
    .map((item) => {
      const v = vMap.get(String(item.variantId));
      const p = v && pMap.get(String(v.productId));
      if (!v || !v.isActive || !p || !p.brandId?.isActive || !p.categoryId?.isActive) {
        throw new AppError('Some items in your cart are no longer available. Please review your cart.', 409);
      }
      if (availableOf(v) < item.quantity) {
        throw new AppError(`Not enough stock for ${p.name} (${v.size}, ${v.color})`, 409);
      }
      return { v, p, quantity: item.quantity, variantId: v._id };
    })
    .sort(byVariant);

  const settings = await Setting.findOne({ key: 'store' }).session(session).lean();
  const subtotal = sum(lines, (l) => l.p.salePrice * l.quantity);
  const shippingFee = shippingFor(subtotal, settings);
  const total = subtotal + shippingFee;

  const isCod = paymentMethod === 'cod';
  const now = new Date();
  const holdUntil = new Date(now.getTime() + RESERVATION_MINUTES * 60 * 1000);

  // atomic stock change: the condition guarantees stock never goes below zero
  const movements = [];
  for (const l of lines) {
    const guard = {
      _id: l.v._id,
      isActive: true,
      $expr: { $gte: [{ $subtract: ['$stock', '$reservedStock'] }, l.quantity] },
    };
    const update = isCod ? { $inc: { stock: -l.quantity } } : { $inc: { reservedStock: l.quantity } };
    const updated = await Variant.findOneAndUpdate(guard, update, { new: true, session });
    if (!updated) throw new AppError(`Not enough stock for ${l.p.name} (${l.v.size}, ${l.v.color})`, 409);

    if (isCod) {
      movements.push({
        variantId: l.v._id,
        type: 'sale',
        quantity: -l.quantity,
        stockAfter: updated.stock,
        reason: 'Order placed (COD)',
      });
    }
  }

  const status = isCod ? 'placed' : 'pending';
  const [order] = await Order.create(
    [
      {
        orderNumber,
        userId,
        items: lines.map((l) => ({
          productId: l.p._id,
          variantId: l.v._id,
          name: l.p.name,
          sku: l.v.sku,
          size: l.v.size,
          color: l.v.color,
          image: l.p.images?.[0]?.url,
          price: l.p.salePrice,
          mrp: l.p.mrp,
          quantity: l.quantity,
        })),
        shippingAddress: {
          fullName: address.fullName,
          phone: address.phone,
          line1: address.line1,
          line2: address.line2,
          landmark: address.landmark,
          city: address.city,
          state: address.state,
          pincode: address.pincode,
        },
        subtotal,
        discount: 0,
        shippingFee,
        total,
        paymentMethod,
        paymentStatus: isCod ? 'pay_on_delivery' : 'pending',
        orderStatus: status,
        statusHistory: [{ status, at: now, by: userId }],
        idempotencyKey,
        estimatedDelivery: new Date(now.getTime() + DELIVERY_DAYS * 24 * 60 * 60 * 1000),
        ...(isCod ? {} : { reservationExpiresAt: holdUntil }),
      },
    ],
    { session }
  );

  if (isCod) {
    await StockMovement.insertMany(movements.map((m) => ({ ...m, orderId: order._id })), { session });
  } else {
    await StockReservation.insertMany(
      lines.map((l) => ({ userId, variantId: l.v._id, quantity: l.quantity, expiresAt: holdUntil, orderId: order._id })),
      { session }
    );
  }

  await Cart.updateOne({ _id: cart._id }, { $set: { items: [] }, $unset: { couponCode: 1 } }, { session });
  return order;
}

export async function placeOrder(userId, { addressId, paymentMethod }, idempotencyKey) {
  // same key again (double click / retry) returns the same order
  const existing = await Order.findOne({ userId, idempotencyKey }).lean();
  if (existing) return { order: toView(existing), duplicate: true };

  const orderNumber = await generateOrderNumber();
  try {
    const order = await mongoose.connection.transaction((session) =>
      createOrderInTransaction(session, { userId, addressId, paymentMethod, idempotencyKey, orderNumber })
    );
    return { order: toView(order), duplicate: false };
  } catch (err) {
    if (err.code === 11000) {
      // a parallel request with the same key won; its transaction already committed
      const dup = await Order.findOne({ userId, idempotencyKey }).lean();
      if (dup) return { order: toView(dup), duplicate: true };
    }
    throw err;
  }
}

// ---------------------------------------------------------------------------
// DEMO PAYMENT (no real money)
// ---------------------------------------------------------------------------

export async function payDemo(userId, orderId, outcome = 'success') {
  const order = await Order.findOne({ _id: orderId, userId }).lean();
  if (!order) throw new AppError('Order not found', 404);
  if (order.paymentMethod === 'cod') throw new AppError('Cash on delivery orders need no online payment', 400);
  if (order.paymentStatus === 'paid') return toView(order); // double click is safe
  if (order.orderStatus !== 'pending') throw new AppError('This order can no longer be paid', 409);

  if (order.reservationExpiresAt && order.reservationExpiresAt < new Date()) {
    await cancelCore({ _id: order._id }, { reason: 'Payment window expired', by: null, allowed: ['pending'] });
    throw new AppError('Payment window expired. Your items were released. Please place the order again.', 410);
  }

  if (outcome === 'failure') {
    await Order.updateOne(
      { _id: order._id, orderStatus: 'pending', paymentStatus: { $ne: 'paid' } },
      { $set: { paymentStatus: 'failed' } }
    );
    throw new AppError('Payment failed (demo). You can try again.', 402);
  }

  const paid = await mongoose.connection.transaction(async (session) => {
    const now = new Date();
    const updated = await Order.findOneAndUpdate(
      {
        _id: order._id,
        userId,
        orderStatus: 'pending',
        paymentStatus: { $in: ['pending', 'failed'] },
        reservationExpiresAt: { $gt: now },
      },
      {
        $set: {
          paymentStatus: 'paid',
          orderStatus: 'placed',
          demoPayment: { transactionId: `DEMO-${randomBytes(6).toString('hex').toUpperCase()}`, paidAt: now },
        },
        $push: { statusHistory: { status: 'placed', at: now, by: userId } },
        $unset: { reservationExpiresAt: 1 },
      },
      { new: true, session }
    );
    if (!updated) throw new AppError('This order can no longer be paid', 409);

    // turn the reservation into a real sale
    const movements = [];
    for (const item of [...updated.items].sort(byVariant)) {
      const v = await Variant.findOneAndUpdate(
        { _id: item.variantId, stock: { $gte: item.quantity }, reservedStock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity, reservedStock: -item.quantity } },
        { new: true, session }
      );
      if (!v) throw new AppError('Stock could not be confirmed. Please contact support.', 409);
      movements.push({
        variantId: item.variantId,
        type: 'sale',
        quantity: -item.quantity,
        stockAfter: v.stock,
        reason: 'Order paid (demo)',
        orderId: updated._id,
      });
    }
    await StockMovement.insertMany(movements, { session });
    await StockReservation.deleteMany({ orderId: updated._id }, { session });
    return updated;
  });

  return toView(paid);
}

// ---------------------------------------------------------------------------
// CANCEL (customer, or automatic when the payment window expires)
// ---------------------------------------------------------------------------

async function cancelCore(filter, { reason, by, allowed = CANCELLABLE }) {
  return mongoose.connection.transaction(async (session) => {
    const now = new Date();

    // the status condition makes sure an order is cancelled only once
    const before = await Order.findOneAndUpdate(
      { ...filter, orderStatus: { $in: allowed } },
      {
        $set: { orderStatus: 'cancelled', cancelledAt: now, cancelReason: reason },
        $push: { statusHistory: { status: 'cancelled', at: now, by } },
        $unset: { reservationExpiresAt: 1 },
      },
      { new: false, session } // returns the order as it was before
    );
    if (!before) return null;

    const movements = [];
    for (const item of [...before.items].sort(byVariant)) {
      if (before.orderStatus === 'pending') {
        // online order still holding a reservation: release it
        await Variant.updateOne(
          { _id: item.variantId, reservedStock: { $gte: item.quantity } },
          { $inc: { reservedStock: -item.quantity } },
          { session }
        );
      } else {
        // stock was already sold: put it back
        const v = await Variant.findOneAndUpdate(
          { _id: item.variantId },
          { $inc: { stock: item.quantity } },
          { new: true, session }
        );
        if (v) {
          movements.push({
            variantId: item.variantId,
            type: 'cancel',
            quantity: item.quantity,
            stockAfter: v.stock,
            reason,
            orderId: before._id,
          });
        }
      }
    }
    if (movements.length) await StockMovement.insertMany(movements, { session });
    await StockReservation.deleteMany({ orderId: before._id }, { session });

    const nextPay =
      before.paymentStatus === 'paid'
        ? 'refunded' // demo refund
        : before.paymentMethod === 'cod'
          ? before.paymentStatus
          : 'failed';
    if (nextPay !== before.paymentStatus) {
      await Order.updateOne({ _id: before._id }, { $set: { paymentStatus: nextPay } }, { session });
    }
    return before._id;
  });
}

export async function cancelOrder(userId, orderId, reason) {
  const id = await cancelCore(
    { _id: orderId, userId },
    { reason: reason || 'Cancelled by customer', by: userId }
  );

  if (!id) {
    const current = await Order.findOne({ _id: orderId, userId }).select('orderStatus').lean();
    if (!current) throw new AppError('Order not found', 404);
    throw new AppError(
      current.orderStatus === 'cancelled' ? 'Order is already cancelled' : 'This order can no longer be cancelled',
      409
    );
  }
  return toView(await Order.findById(id).lean());
}

// runs every minute: releases stock held by unpaid online orders
export async function expireStaleOrders() {
  const stale = await Order.find({
    orderStatus: 'pending',
    paymentMethod: { $ne: 'cod' },
    reservationExpiresAt: { $lt: new Date() },
  })
    .select('_id')
    .limit(50)
    .lean();

  for (const o of stale) {
    try {
      await cancelCore(
        { _id: o._id, reservationExpiresAt: { $lt: new Date() } },
        { reason: 'Payment window expired', by: null, allowed: ['pending'] }
      );
    } catch (err) {
      console.error('Could not expire order:', err.message);
    }
  }
  return stale.length;
}

// ---------------------------------------------------------------------------
// READ
// ---------------------------------------------------------------------------

export async function listOrders(userId, { page, limit }) {
  const [total, orders] = await Promise.all([
    Order.countDocuments({ userId }),
    Order.find({ userId })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);
  const totalPages = Math.ceil(total / limit);
  return {
    orders: orders.map(toView),
    pagination: { page, limit, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
  };
}

// ownership check: the order is found only if it belongs to this user
export async function getOrder(userId, orderId) {
  const order = await Order.findOne({ _id: orderId, userId }).lean();
  if (!order) throw new AppError('Order not found', 404);
  return toView(order);
}


// ---------------------------------------------------------------------------
// ADMIN CANCEL (used by the admin API)
// ---------------------------------------------------------------------------

export async function cancelOrderAsAdmin(orderId, adminId, reason) {
  const id = await cancelCore({ _id: orderId }, { reason, by: adminId });

  if (!id) {
    const current = await Order.findById(orderId).select('orderStatus').lean();
    if (!current) throw new AppError('Order not found', 404);
    throw new AppError(
      current.orderStatus === 'cancelled' ? 'Order is already cancelled' : 'This order can no longer be cancelled',
      409
    );
  }
  return toView(await Order.findById(id).lean());
}