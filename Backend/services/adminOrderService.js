import { Order, User, Product } from '../models/index.js';
import AppError from '../utils/AppError.js';
import { escapeRegex } from '../utils/escapeRegex.js';
import { lowStock } from './adminCatalogService.js';

const paginate = (total, page, limit) => {
  const totalPages = Math.ceil(total / limit);
  return { page, limit, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 };
};

// the only allowed status flow: placed -> packed -> shipped -> delivered
const NEXT_STATUS = { placed: 'packed', packed: 'shipped', shipped: 'delivered' };

export async function listOrders({ q, status, paymentStatus, page, limit }) {
  const filter = {};
  if (status) filter.orderStatus = status;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (q) filter.orderNumber = new RegExp(escapeRegex(q), 'i');

  const [total, orders] = await Promise.all([
    Order.countDocuments(filter),
    Order.find(filter)
      .select('-idempotencyKey -__v')
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);
  return { orders, pagination: paginate(total, page, limit) };
}

export async function getOrder(id) {
  const order = await Order.findById(id)
    .select('-idempotencyKey -__v')
    .populate('userId', 'name email phone')
    .lean();
  if (!order) throw new AppError('Order not found', 404);
  return order;
}

export async function updateStatus(adminId, id, { status, trackingReference }) {
  const current = await Order.findById(id).select('orderStatus').lean();
  if (!current) throw new AppError('Order not found', 404);

  if (NEXT_STATUS[current.orderStatus] !== status) {
    throw new AppError(`Cannot change status from "${current.orderStatus}" to "${status}"`, 409);
  }

  const now = new Date();
  const set = { orderStatus: status };
  if (status === 'shipped' && trackingReference) set.trackingReference = trackingReference;
  if (status === 'delivered') set.deliveredAt = now;

  // the status condition stops two admins from changing the same order at once
  const order = await Order.findOneAndUpdate(
    { _id: id, orderStatus: current.orderStatus },
    { $set: set, $push: { statusHistory: { status, at: now, by: adminId } } },
    { new: true }
  )
    .select('-idempotencyKey -__v')
    .lean();
  if (!order) throw new AppError('This order was changed by someone else. Refresh and try again.', 409);

  return { previous: current.orderStatus, order };
}

// COD: the admin marks it paid after the parcel is delivered
export async function markCodPaid(id) {
  const order = await Order.findOneAndUpdate(
    { _id: id, paymentMethod: 'cod', paymentStatus: 'pay_on_delivery', orderStatus: 'delivered' },
    { $set: { paymentStatus: 'paid' } },
    { new: true }
  )
    .select('-idempotencyKey -__v')
    .lean();
  if (!order) throw new AppError('Only delivered COD orders waiting for payment can be marked paid', 409);
  return order;
}

export async function getDashboard() {
  const [revenueRow, valueRow, statusRows, customers, activeProducts, lowStockList, recentOrders] =
    await Promise.all([
      Order.aggregate([
        { $match: { paymentStatus: 'paid' } },
        { $group: { _id: null, revenue: { $sum: '$total' } } },
      ]),
      Order.aggregate([
        { $match: { orderStatus: { $ne: 'cancelled' } } },
        { $group: { _id: null, orders: { $sum: 1 }, value: { $sum: '$total' } } },
      ]),
      Order.aggregate([{ $group: { _id: '$orderStatus', count: { $sum: 1 } } }]),
      User.countDocuments({ role: 'customer', isActive: true }),
      Product.countDocuments({ status: 'active' }),
      lowStock(10),
      Order.find()
        .select('orderNumber total orderStatus paymentStatus paymentMethod createdAt userId')
        .populate('userId', 'name')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

  const orders = valueRow[0]?.orders ?? 0;
  return {
    revenue: revenueRow[0]?.revenue ?? 0, // paid orders only
    orders, // cancelled orders are not counted
    averageOrderValue: orders ? Math.round(valueRow[0].value / orders) : 0,
    customers,
    activeProducts,
    ordersByStatus: Object.fromEntries(statusRows.map((r) => [r._id, r.count])),
    lowStock: lowStockList,
    recentOrders,
  };
}