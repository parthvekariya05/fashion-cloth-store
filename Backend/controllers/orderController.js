import { asyncHandler } from '../utils/asyncHandler.js';
import AppError from '../utils/AppError.js';
import * as orderService from '../services/orderService.js';
import { sendOrderConfirmationOnce } from '../services/notificationService.js';
import { idempotencyKeySchema } from '../validators/orderValidators.js';

// the email is sent in the background; it never delays or breaks the order response
const emailOrderConfirmation = (orderId) =>
  sendOrderConfirmationOnce(orderId).catch((err) =>
    console.error('Order confirmation email failed:', err.message)
  );

export const checkout = asyncHandler(async (req, res) => {
  const header = req.get('Idempotency-Key');
  if (!header) throw new AppError('Idempotency-Key header is required', 400);
  const key = idempotencyKeySchema.parse(header);

  const { order, duplicate } = await orderService.placeOrder(req.user._id, req.body, key);
  if (order.orderStatus === 'placed') emailOrderConfirmation(order._id); // COD orders are placed right away
  res.status(duplicate ? 200 : 201).json({ success: true, duplicate, order });
});

export const payDemo = asyncHandler(async (req, res) => {
  const order = await orderService.payDemo(req.user._id, req.validatedParams.id, req.body.outcome);
  if (order.orderStatus === 'placed') emailOrderConfirmation(order._id); // online orders: after payment
  res.json({ success: true, order });
});

export const cancel = asyncHandler(async (req, res) => {
  const order = await orderService.cancelOrder(req.user._id, req.validatedParams.id, req.body.reason);
  res.json({ success: true, order });
});

export const list = asyncHandler(async (req, res) => {
  const { orders, pagination } = await orderService.listOrders(req.user._id, req.validatedQuery);
  res.json({ success: true, orders, pagination });
});

export const getOne = asyncHandler(async (req, res) => {
  res.json({ success: true, order: await orderService.getOrder(req.user._id, req.validatedParams.id) });
});