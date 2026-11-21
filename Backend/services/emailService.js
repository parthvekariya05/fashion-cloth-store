import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const { host, port, user, pass, from } = env.smtp;

// email is sent only when SMTP settings exist in .env
export const emailEnabled = Boolean(host && user && pass);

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

export async function sendMail({ to, subject, html, text }) {
  if (!emailEnabled) {
    if (env.nodeEnv === 'development') {
      // DEVELOPMENT ONLY: print the email so you can test without an email account
      console.log(
        `\n--- EMAIL (not sent: SMTP is not configured) ---\nTo: ${to}\nSubject: ${subject}\n\n${text}\n------------------------------------------------\n`
      );
      return;
    }
    throw new Error('Email is not configured');
  }
  await getTransporter().sendMail({ from: from || user, to, subject, html, text });
}