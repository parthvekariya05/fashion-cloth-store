import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/index.js';
import AppError from '../utils/AppError.js';

const SALT_ROUNDS = 12;
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;
// used so login takes the same time whether or not the email exists
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', SALT_ROUNDS);

export const signToken = (user) =>
  jwt.sign({ id: user._id }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

export const toPublicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  avatar: user.avatar,
});

export async function registerUser({ name, email, password, phone }) {
  if (await User.exists({ email })) throw new AppError('Email is already registered', 409);

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  // role is always customer here; never accepted from the client
  return User.create({ name, email, phone, passwordHash, role: 'customer' });
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');

  if (!user) {
    await bcrypt.compare(password, DUMMY_HASH);
    throw new AppError('Invalid email or password', 401);
  }

  if (user.lockUntil && user.lockUntil > new Date()) {
    throw new AppError('Too many failed attempts. Try again after some time.', 423);
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    const updated = await User.findByIdAndUpdate(
      user._id,
      { $inc: { failedLoginAttempts: 1 } },
      { new: true }
    );
    if (updated.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
      await User.updateOne(
        { _id: user._id },
        { $set: { lockUntil: new Date(Date.now() + LOCK_MS), failedLoginAttempts: 0 } }
      );
    }
    throw new AppError('Invalid email or password', 401);
  }

  if (!user.isActive) throw new AppError('This account is disabled', 403);

  await User.updateOne(
    { _id: user._id },
    { $set: { failedLoginAttempts: 0, lastLoginAt: new Date() }, $unset: { lockUntil: 1 } }
  );
  return user;
}