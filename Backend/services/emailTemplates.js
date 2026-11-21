import { env } from '../config/env.js';

// every value that comes from a user or an order is escaped before it goes into HTML
const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const inr = (n) => `Rs. ${Number(n || 0).toLocaleString('en-IN')}`;
const dateText = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });

const METHOD = { cod: 'Cash on delivery', upi: 'UPI', card: 'Card', netbanking: 'Net Banking' };

const layout = (title, body) => `<!doctype html>
<html><body style="margin:0;background:#f4f4f4;font-family:Arial,Helvetica,sans-serif;color:#222;">
<div style="max-width:600px;margin:0 auto;padding:24px;">
  <div style="background:#ffffff;border-radius:8px;padding:24px;">
    <h2 style="margin:0 0 16px;">${esc(title)}</h2>
    ${body}
  </div>
  <p style="font-size:12px;color:#888;text-align:center;">Fashion Cloth Store is a demo project. No real payments are taken.</p>
</div>
</body></html>`;

const button = (href, label) =>
  `<p><a href="${esc(href)}" style="display:inline-block;background:#111;color:#fff;padding:12px 22px;border-radius:6px;text-decoration:none;">${esc(label)}</a></p>`;

export function orderConfirmationEmail(order, user) {
  const link = `${env.clientUrl}/account/orders/${order._id}`;
  const a = order.shippingAddress;
  const paymentLine =
    order.paymentMethod === 'cod'
      ? `Cash on delivery: please pay ${inr(order.total)} when your order arrives.`
      : `Paid with ${METHOD[order.paymentMethod]} (demo payment, no real money was charged).`;

  const rows = order.items
    .map(
      (i) => `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #eee;">${esc(i.name)}<br><span style="color:#777;font-size:13px;">${esc(i.size)} / ${esc(i.color)}</span></td>
        <td align="center" style="padding:8px;border-bottom:1px solid #eee;">${esc(i.quantity)}</td>
        <td align="right" style="padding:8px 0;border-bottom:1px solid #eee;">${inr(i.price * i.quantity)}</td>
      </tr>`
    )
    .join('');

  const html = layout(
    'Thank you for your order!',
    `<p>Hi ${esc(user.name)}, your order <strong>${esc(order.orderNumber)}</strong> is confirmed.</p>
     <table width="100%" cellspacing="0" cellpadding="0" style="font-size:14px;">
       <tr><th align="left" style="padding-bottom:6px;">Item</th><th>Qty</th><th align="right">Amount</th></tr>
       ${rows}
       <tr><td colspan="2" style="padding-top:10px;">Subtotal</td><td align="right" style="padding-top:10px;">${inr(order.subtotal)}</td></tr>
       <tr><td colspan="2">Shipping</td><td align="right">${order.shippingFee ? inr(order.shippingFee) : 'Free'}</td></tr>
       <tr><td colspan="2"><strong>Total</strong></td><td align="right"><strong>${inr(order.total)}</strong></td></tr>
     </table>
     <p style="font-size:14px;">${esc(paymentLine)}</p>
     <p style="font-size:14px;"><strong>Delivery address</strong><br>
       ${esc(a.fullName)}, ${esc(a.phone)}<br>
       ${esc(a.line1)}${a.line2 ? ', ' + esc(a.line2) : ''}${a.landmark ? ', ' + esc(a.landmark) : ''}<br>
       ${esc(a.city)}, ${esc(a.state)} - ${esc(a.pincode)}</p>
     <p style="font-size:14px;"><strong>Estimated delivery:</strong> ${esc(dateText(order.estimatedDelivery))}</p>
     ${button(link, 'View order')}`
  );

  const text = [
    `Hi ${user.name}, your order ${order.orderNumber} is confirmed.`,
    '',
    ...order.items.map((i) => `- ${i.name} (${i.size} / ${i.color}) x ${i.quantity}: ${inr(i.price * i.quantity)}`),
    '',
    `Subtotal: ${inr(order.subtotal)}`,
    `Shipping: ${order.shippingFee ? inr(order.shippingFee) : 'Free'}`,
    `Total: ${inr(order.total)}`,
    paymentLine,
    '',
    `Estimated delivery: ${dateText(order.estimatedDelivery)}`,
    `View your order: ${link}`,
  ].join('\n');

  return { subject: `Order confirmed: ${order.orderNumber}`, html, text };
}

export function passwordResetEmail(name, link) {
  const html = layout(
    'Reset your password',
    `<p>Hi ${esc(name)}, we received a request to reset your password.</p>
     ${button(link, 'Reset password')}
     <p style="font-size:13px;color:#555;">This link works for 15 minutes and can be used once. If you did not ask for this, you can ignore this email; your password will not change.</p>`
  );
  const text = `Hi ${name},\n\nReset your password using this link (valid for 15 minutes, one use):\n${link}\n\nIf you did not ask for this, ignore this email.`;
  return { subject: 'Reset your Fashion Cloth Store password', html, text };
}

export function passwordChangedEmail(name) {
  const html = layout(
    'Your password was changed',
    `<p>Hi ${esc(name)}, your password was just changed and all your other logins were signed out.</p>
     <p style="font-size:13px;color:#555;">If this was not you, reset your password again right away.</p>`
  );
  const text = `Hi ${name},\n\nYour password was just changed and all other logins were signed out.\nIf this was not you, reset your password again right away.`;
  return { subject: 'Your password was changed', html, text };
}