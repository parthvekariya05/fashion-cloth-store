import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { User } from '../models/index.js';
import { env } from '../config/env.js';
import AppError from '../utils/AppError.js';
import { sendMail } from './emailService.js';
import { passwordResetEmail, passwordChangedEmail } from './emailTemplates.js';

const RESET_MINUTES = 15;
const COOLDOWN_MS = 60 * 1000; // at most one reset email per minute per account
const SALT_ROUNDS = 12;

// only the hash of the token is stored; the real token exists only in the email
const sha256 = (value) => createHash('sha256').update(value).digest('hex');

export async function requestPasswordReset(email) {
  const user = await User.findOne({ email, isActive: true }).select('name email resetTokenExpires');
  if (!user) return; // same silent result as for a real account

  const issuedAt = user.resetTokenExpires ? user.resetTokenExpires.getTime() - RESET_MINUTES * 60 * 1000 : 0;
  if (Date.now() - issuedAt < COOLDOWN_MS) return;

  const token = randomBytes(32).toString('hex');
  await User.updateOne(
    { _id: user._id },
    {
      $set: {
        resetTokenHash: sha256(token),
        resetTokenExpires: new Date(Date.now() + RESET_MINUTES * 60 * 1000),
      },
    }
  );

  // the link always uses CLIENT_URL from .env, never a value from the request
  const link = `${env.clientUrl}/reset-password?token=${token}`;
  await sendMail({ to: user.email, ...passwordResetEmail(user.name, link) });
}

export async function resetPassword(token, newPassword) {
  const user = await User.findOne({
    resetTokenHash: sha256(token),
    resetTokenExpires: { $gt: new Date() },
  }).select('+resetTokenHash name email');
  if (!user) throw new AppError('This reset link is invalid or has expired', 400);

  const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  // rounded to whole seconds so a login made right after the reset stays valid
  const passwordChangedAt = new Date(Math.floor(Date.now() / 1000) * 1000);

  // the hash condition makes the link usable only once, even with two parallel requests
  const result = await User.updateOne(
    { _id: user._id, resetTokenHash: user.resetTokenHash },
    {
      $set: { passwordHash, passwordChangedAt, failedLoginAttempts: 0 },
      $unset: { resetTokenHash: 1, resetTokenExpires: 1, lockUntil: 1 },
    }
  );
  if (result.modifiedCount === 0) throw new AppError('This reset link is invalid or has expired', 400);

  // notice email; a failure here must not undo the password change
  sendMail({ to: user.email, ...passwordChangedEmail(user.name) }).catch((err) =>
    console.error('Password changed email failed:', err.message)
  );
}