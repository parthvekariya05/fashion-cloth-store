import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const { host, port, user, pass, from } = env.smtp;

// Brevo's web API works on hosts that block SMTP ports (Render's free plan does).
// Set BREVO_API_KEY to use it; otherwise the SMTP settings are used.
const brevoKey = process.env.BREVO_API_KEY;
const BREVO_URL = process.env.BREVO_API_URL || 'https://api.brevo.com/v3/smtp/email';

// email is sent only when the Brevo key or the SMTP settings exist in .env
export const emailEnabled = Boolean(brevoKey || (host && user && pass));

// 'Fashion Cloth Store <shop@gmail.com>' -> { name, email }, or just { email }
export function parseSender(value) {
  const text = String(value || '').trim();
  const match = /^"?([^"<]*?)"?\s*<([^>]+)>$/.exec(text);
  return match ? { ...(match[1].trim() && { name: match[1].trim() }), email: match[2].trim() } : { email: text };
}

let transporter;
function getTransporter() {
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465, // 465 = SSL, 587 = STARTTLS
      auth: { user, pass },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
  }
  return transporter;
}

async function sendWithBrevo({ to, subject, html, text }) {
  const sender = parseSender(from || user);
  if (!sender.email) throw new Error('MAIL_FROM is not set. Use the sender address you verified in Brevo.');

  const response = await fetch(BREVO_URL, {
    method: 'POST',
    headers: { 'api-key': brevoKey, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ sender, to: [{ email: to }], subject, htmlContent: html, textContent: text }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    let detail = '';
    try {
      detail = (await response.json())?.message || '';
    } catch {
      // ignore
    }
    throw new Error(`Brevo returned ${response.status}${detail ? `: ${detail}` : ''}`);
  }
}

export async function sendMail({ to, subject, html, text }) {
  if (brevoKey) return sendWithBrevo({ to, subject, html, text });

  if (!emailEnabled) {
    if (env.nodeEnv === 'development') {
      // DEVELOPMENT ONLY: print the email so you can test without an email account
      console.log(
        `\n--- EMAIL (not sent: email is not configured) ---\nTo: ${to}\nSubject: ${subject}\n\n${text}\n------------------------------------------------\n`
      );
      return undefined;
    }
    throw new Error('Email is not configured');
  }
  return getTransporter().sendMail({ from: from || user, to, subject, html, text });
}