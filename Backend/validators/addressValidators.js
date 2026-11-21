import { z } from 'zod';

const fields = {
  fullName: z.string().trim().min(2, 'Enter full name').max(80),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  line1: z.string().trim().min(3, 'Enter address line 1').max(120),
  line2: z.string().trim().max(120).optional(),
  landmark: z.string().trim().max(120).optional(),
  city: z.string().trim().min(2).max(60),
  state: z.string().trim().min(2).max(60),
  pincode: z.string().regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit pincode'),
  type: z.enum(['home', 'work', 'other']),
  isDefault: z.boolean().optional(),
};

export const createAddressSchema = z.object({ ...fields, type: fields.type.default('home') });

export const updateAddressSchema = z
  .object(fields)
  .partial()
  .refine((d) => Object.keys(d).length > 0, 'Nothing to update');