import { Order, User } from '../models/index.js';
import { sendMail } from './emailService.js';
import { orderConfirmationEmail } from './emailTemplates.js';

// Sends the confirmation email once per order, even if this is called several times
// (double click, retry). The first caller "claims" the order by setting a timestamp.
export async function sendOrderConfirmationOnce(orderId) {
  const order = await Order.findOneAndUpdate(
    { _id: orderId, orderStatus: 'placed', confirmationEmailSentAt: { $exists: false } },
    { $set: { confirmationEmailSentAt: new Date() } },
    { new: true }
  ).lean();
  if (!order) return; // not placed yet, or already sent

  const user = await User.findById(order.userId).select('name email').lean();
  if (!user) return;

  try {
    await sendMail({ to: user.email, ...orderConfirmationEmail(order, user) });
  } catch (err) {
    console.error('Order confirmation email failed:', err.message);
    // release the claim so a later retry can send it
    await Order.updateOne({ _id: orderId }, { $unset: { confirmationEmailSentAt: 1 } });
  }
}