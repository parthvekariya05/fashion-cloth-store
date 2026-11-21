import { describe, it, expect } from 'vitest';
import { formatPrice, makeKey } from '../src/lib/format';
import { FILTER_KEYS, countActiveFilters, listOf, toggled } from '../src/lib/filters';
import { addressSchema, loginSchema, registerSchema, resetPasswordSchema } from '../src/lib/validation';
import { getErrorMessage, getFieldErrors } from '../src/api/client';

describe('format', () => {
  it('shows rupees with Indian digit grouping', () => {
    expect(formatPrice(1999)).toBe('₹1,999');
    expect(formatPrice(125000)).toBe('₹1,25,000');
    expect(formatPrice(0)).toBe('₹0');
    expect(formatPrice('799.4')).toBe('₹799');
  });
  it('makes checkout keys the backend accepts', () => {
    expect(makeKey()).toMatch(/^[A-Za-z0-9_-]{16,100}$/);
    expect(makeKey()).not.toBe(makeKey());
  });
});

describe('filters in the address bar', () => {
  it('adds and removes a value from a comma list', () => {
    const p = new URLSearchParams('brand=a,b');
    expect(toggled(p, 'brand', 'c')).toBe('a,b,c');
    expect(toggled(p, 'brand', 'a')).toBe('b');
    expect(toggled(new URLSearchParams('brand=a'), 'brand', 'a')).toBeNull();
    expect(listOf(new URLSearchParams('size=S,M'), 'size')).toEqual(['S', 'M']);
  });
  it('counts active filters (min and max price count once)', () => {
    expect(countActiveFilters(new URLSearchParams(''))).toBe(0);
    expect(countActiveFilters(new URLSearchParams('gender=men&brand=a,b&minPrice=1&maxPrice=9&q=shirt&sort=price_asc'))).toBe(4);
    expect(FILTER_KEYS).not.toContain('sort');
    expect(FILTER_KEYS).not.toContain('q');
  });
});

describe('form rules match the backend', () => {
  it('login', () => {
    expect(loginSchema.safeParse({ email: 'a@b.co', password: 'x' }).success).toBe(true);
    expect(loginSchema.safeParse({ email: 'nope', password: 'x' }).success).toBe(false);
  });
  it('register: password needs a letter and a number, phone is optional', () => {
    const base = { name: 'Rahul Shah', email: 'r@x.com', phone: '', password: 'Test@1234', confirmPassword: 'Test@1234' };
    expect(registerSchema.safeParse(base).success).toBe(true);
    expect(registerSchema.safeParse({ ...base, password: 'password', confirmPassword: 'password' }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, phone: '12345' }).success).toBe(false);
    expect(registerSchema.safeParse({ ...base, phone: '9876543210' }).success).toBe(true);
    expect(registerSchema.safeParse({ ...base, confirmPassword: 'Other@1234' }).success).toBe(false);
  });
  it('reset password', () => {
    expect(resetPasswordSchema.safeParse({ password: 'NewPass123', confirmPassword: 'NewPass123' }).success).toBe(true);
    expect(resetPasswordSchema.safeParse({ password: 'short1', confirmPassword: 'short1' }).success).toBe(false);
  });
  it('address: mobile starts with 6-9, pincode is 6 digits and does not start with 0', () => {
    const ok = { fullName: 'Rahul Shah', phone: '9876543210', line1: '12 Satellite Road', line2: '', landmark: '', city: 'Ahmedabad', state: 'Gujarat', pincode: '380015', type: 'home', isDefault: false };
    expect(addressSchema.safeParse(ok).success).toBe(true);
    expect(addressSchema.safeParse({ ...ok, phone: '1234567890' }).success).toBe(false);
    expect(addressSchema.safeParse({ ...ok, pincode: '012345' }).success).toBe(false);
    expect(addressSchema.safeParse({ ...ok, pincode: '3800' }).success).toBe(false);
    expect(addressSchema.safeParse({ ...ok, state: '' }).success).toBe(false);
  });
});

describe('error helpers', () => {
  it('prefers the server message', () => {
    expect(getErrorMessage({ response: { data: { message: 'Only 2 left in stock' } } })).toBe('Only 2 left in stock');
    expect(getErrorMessage({ request: {} })).toMatch(/Cannot reach the server/);
    expect(getErrorMessage({ code: 'ECONNABORTED' })).toMatch(/too long/);
    expect(getErrorMessage({})).toMatch(/Something went wrong/);
  });
  it('reads field errors', () => {
    expect(getFieldErrors({ response: { data: { details: [{ field: 'email', message: 'Bad' }, { message: 'no field' }] } } })).toEqual({ email: 'Bad' });
    expect(getFieldErrors({})).toEqual({});
  });
});
