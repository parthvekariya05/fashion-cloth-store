import { z } from 'zod';
import { objectId } from './common.js';

export const checkoutSchema = z.object({
  addressId: objectId,
  paymentMethod: z.enum(['cod', 'upi', 'card', 'netbanking']),
});

export const payDemoSchema = z.object({
  outcome: z.enum(['success', 'failure']).default('success'),
});

export const cancelSchema = z.object({
  reason: z.string().trim().max(200).optional(),
});

export const listOrdersSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(20).default(10),
});

export const idempotencyKeySchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{16,100}$/, 'Idempotency-Key must be 16-100 characters (letters, numbers, - or _)');