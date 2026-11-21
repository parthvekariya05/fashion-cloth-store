import { z } from 'zod';

// These rules match the backend, so most mistakes are caught before the request is sent.
const email = z.string().trim().min(1, 'Email is required').email('Enter a valid email');

const password = z
  .string()
  .min(8, 'Use at least 8 characters')
  .max(72, 'Password is too long')
  .regex(/^(?=.*[A-Za-z])(?=.*\d).+$/, 'Use at least one letter and one number');

const confirmPassword = z.string().min(1, 'Confirm your password');

const passwordsMatch = {
  check: (d) => d.password === d.confirmPassword,
  options: { message: 'Passwords do not match', path: ['confirmPassword'] },
};

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name').max(60, 'Name is too long'),
    email,
    phone: z.string().trim().regex(/^(\d{10})?$/, 'Enter a 10-digit phone number'),
    password,
    confirmPassword,
  })
  .refine(passwordsMatch.check, passwordsMatch.options);

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password, confirmPassword })
  .refine(passwordsMatch.check, passwordsMatch.options);

export const addressSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter the full name').max(80, 'Name is too long'),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  line1: z.string().trim().min(3, 'Enter house number and street').max(120, 'Too long'),
  line2: z.string().trim().max(120, 'Too long'),
  landmark: z.string().trim().max(120, 'Too long'),
  city: z.string().trim().min(2, 'Enter the city').max(60, 'Too long'),
  state: z.string().min(1, 'Choose a state'),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit pincode'),
  type: z.enum(['home', 'work', 'other']),
  isDefault: z.boolean(),
});
