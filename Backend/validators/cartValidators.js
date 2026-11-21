import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid ID');

export const addItemSchema = z.object({
  variantId: objectId,
  quantity: z.coerce.number().int().min(1).max(10).default(1),
});

export const updateQtySchema = z.object({
  quantity: z.coerce.number().int().min(1, 'Minimum quantity is 1').max(10, 'Maximum 10 per item'),
});

export const variantParamSchema = z.object({ variantId: objectId });