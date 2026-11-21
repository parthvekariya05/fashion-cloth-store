import { describe, it, expect } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import api from '../src/api/client';
import { admin, customer } from './fixtures';
import { baseRoutes, fail, lastCall, mockApi, renderApp } from './helpers';

const guest = (extra = {}) => mockApi({ ...baseRoutes(), ...extra });

describe('login', () => {
  it('shows errors and sends nothing for an empty form', async () => {
    guest();
    renderApp('/login');
    const u = userEvent.setup();
    await screen.findByRole('heading', { name: 'Log in' });
    await u.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByText('Email is required')).toBeTruthy();
    expect(screen.getByText('Password is required')).toBeTruthy();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('logs in and shows the account in the header', async () => {
    guest({ 'POST /auth/login': { success: true, user: customer } });
    renderApp('/login');
    const u = userEvent.setup();
    await u.type(await screen.findByLabelText('Email'), 'r@x.com');
    await u.type(screen.getByLabelText('Password'), 'Customer@123');
    await u.click(screen.getByRole('button', { name: 'Log in' }));
    await screen.findByRole('heading', { name: 'Everyday style for the whole family' });
    expect(lastCall('post', '/auth/login')[1]).toEqual({ email: 'r@x.com', password: 'Customer@123' });
    expect(screen.getAllByText('Hi, Rahul').length).toBeGreaterThan(0);
  });

  it('shows the server message for a wrong password', async () => {
    guest({ 'POST /auth/login': () => { throw fail(401, 'Invalid email or password'); } });
    renderApp('/login');
    const u = userEvent.setup();
    await u.type(await screen.findByLabelText('Email'), 'r@x.com');
    await u.type(screen.getByLabelText('Password'), 'wrong');
    await u.click(screen.getByRole('button', { name: 'Log in' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Invalid email or password');
  });

  it('sends a logged-in visitor away from /login', async () => {
    mockApi(baseRoutes({ user: customer }));
    renderApp('/login');
    await screen.findByRole('heading', { name: 'Everyday style for the whole family' });
  });

  it('after login returns to the page the visitor wanted', async () => {
    guest({ 'POST /auth/login': { success: true, user: customer }, 'GET /orders': { success: true, orders: [], pagination: { page: 1, limit: 8, total: 0, totalPages: 1, hasNext: false, hasPrev: false } } });
    renderApp('/account/orders');
    const u = userEvent.setup();
    await u.type(await screen.findByLabelText('Email'), 'r@x.com');
    await u.type(screen.getByLabelText('Password'), 'Customer@123');
    await u.click(screen.getByRole('button', { name: 'Log in' }));
    await screen.findByText('No orders yet');
    expect(window.location.pathname).toBe('/account/orders');
  });
});

describe('register', () => {
  it('rejects weak and mismatching passwords', async () => {
    guest();
    renderApp('/register');
    const u = userEvent.setup();
    await u.type(await screen.findByLabelText('Full name'), 'Parth V');
    await u.type(screen.getByLabelText('Email'), 'p@x.com');
    await u.type(screen.getByLabelText('Password'), 'password');
    await u.type(screen.getByLabelText('Confirm password'), 'different1');
    await u.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Use at least one letter and one number')).toBeTruthy();
    expect(screen.getByText('Passwords do not match')).toBeTruthy();
    expect(api.post).not.toHaveBeenCalled();
  });

  it('registers without confirmPassword and without an empty phone', async () => {
    guest({ 'POST /auth/register': { success: true, user: customer } });
    renderApp('/register');
    const u = userEvent.setup();
    await u.type(await screen.findByLabelText('Full name'), 'Rahul Shah');
    await u.type(screen.getByLabelText('Email'), 'r@x.com');
    await u.type(screen.getByLabelText('Password'), 'Test@1234');
    await u.type(screen.getByLabelText('Confirm password'), 'Test@1234');
    await u.click(screen.getByRole('button', { name: 'Create account' }));
    await screen.findByRole('heading', { name: 'Everyday style for the whole family' });
    expect(lastCall('post', '/auth/register')[1]).toEqual({ name: 'Rahul Shah', email: 'r@x.com', password: 'Test@1234' });
  });

  it('sends the phone number when it is typed', async () => {
    guest({ 'POST /auth/register': { success: true, user: customer } });
    renderApp('/register');
    const u = userEvent.setup();
    await u.type(await screen.findByLabelText('Full name'), 'Rahul Shah');
    await u.type(screen.getByLabelText('Email'), 'r@x.com');
    await u.type(screen.getByLabelText('Phone (optional)'), '9876543210');
    await u.type(screen.getByLabelText('Password'), 'Test@1234');
    await u.type(screen.getByLabelText('Confirm password'), 'Test@1234');
    await u.click(screen.getByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(lastCall('post', '/auth/register')).toBeTruthy());
    expect(lastCall('post', '/auth/register')[1].phone).toBe('9876543210');
  });

  it('shows "already registered" from the server', async () => {
    guest({ 'POST /auth/register': () => { throw fail(409, 'Email is already registered'); } });
    renderApp('/register');
    const u = userEvent.setup();
    await u.type(await screen.findByLabelText('Full name'), 'Rahul Shah');
    await u.type(screen.getByLabelText('Email'), 'r@x.com');
    await u.type(screen.getByLabelText('Password'), 'Test@1234');
    await u.type(screen.getByLabelText('Confirm password'), 'Test@1234');
    await u.click(screen.getByRole('button', { name: 'Create account' }));
    expect((await screen.findByRole('alert')).textContent).toBe('Email is already registered');
  });

  it('puts a server field error under its field', async () => {
    guest({ 'POST /auth/register': () => { throw fail(400, 'Validation failed', [{ field: 'email', message: 'Enter a valid email' }]); } });
    renderApp('/register');
    const u = userEvent.setup();
    await u.type(await screen.findByLabelText('Full name'), 'Rahul Shah');
    await u.type(screen.getByLabelText('Email'), 'r@x.com');
    await u.type(screen.getByLabelText('Password'), 'Test@1234');
    await u.type(screen.getByLabelText('Confirm password'), 'Test@1234');
    await u.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText('Enter a valid email')).toBeTruthy();
  });
});

describe('password reset', () => {
  it('forgot password gives the same answer and posts the email', async () => {
    guest({ 'POST /auth/forgot-password': { success: true } });
    renderApp('/forgot-password');
    const u = userEvent.setup();
    await u.type(await screen.findByLabelText('Email'), 'nobody@x.com');
    await u.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(await screen.findByText(/we have sent a link/)).toBeTruthy();
    expect(lastCall('post', '/auth/forgot-password')[1]).toEqual({ email: 'nobody@x.com' });
  });

  it('refuses a malformed reset link', async () => {
    guest();
    renderApp('/reset-password?token=abc');
    expect(await screen.findByText(/incomplete or invalid/)).toBeTruthy();
  });

  it('updates the password and goes to login', async () => {
    guest({ 'POST /auth/reset-password': { success: true } });
    const token = 'a'.repeat(64);
    renderApp(`/reset-password?token=${token}`);
    const u = userEvent.setup();
    await u.type(await screen.findByLabelText('New password'), 'NewPass123');
    await u.type(screen.getByLabelText('Confirm new password'), 'NewPass123');
    await u.click(screen.getByRole('button', { name: 'Update password' }));
    await screen.findByRole('heading', { name: 'Log in' });
    expect(lastCall('post', '/auth/reset-password')[1]).toEqual({ token, password: 'NewPass123' });
  });

  it('shows an expired link message from the server', async () => {
    guest({ 'POST /auth/reset-password': () => { throw fail(400, 'This reset link is invalid or has expired'); } });
    renderApp(`/reset-password?token=${'b'.repeat(64)}`);
    const u = userEvent.setup();
    await u.type(await screen.findByLabelText('New password'), 'NewPass123');
    await u.type(screen.getByLabelText('Confirm new password'), 'NewPass123');
    await u.click(screen.getByRole('button', { name: 'Update password' }));
    expect((await screen.findByRole('alert')).textContent).toBe('This reset link is invalid or has expired');
  });
});

describe('who can open which page', () => {
  it('sends a guest from /account to login', async () => {
    guest();
    renderApp('/account/orders');
    await screen.findByRole('heading', { name: 'Log in' });
  });

  it('sends a guest from /checkout to login', async () => {
    guest();
    renderApp('/checkout');
    await screen.findByRole('heading', { name: 'Log in' });
  });

  it('blocks a customer from /admin and lets an admin in', async () => {
    mockApi(baseRoutes({ user: customer }));
    renderApp('/admin');
    await screen.findByRole('heading', { name: 'Access denied' });
  });

  it('lets an admin open the admin dashboard', async () => {
    mockApi({
      ...baseRoutes({ user: admin }),
      'GET /admin/dashboard': { success: true, dashboard: { revenue: 0, orders: 0, averageOrderValue: 0, customers: 0, activeProducts: 0, ordersByStatus: {}, lowStock: [], recentOrders: [] } },
    });
    renderApp('/admin');
    expect(await screen.findByText('Revenue (paid orders)')).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Admin' })).toBeTruthy();
  });

  it('sends a guest from /admin to login', async () => {
    guest();
    renderApp('/admin');
    await screen.findByRole('heading', { name: 'Log in' });
  });

  it('logs out from the account menu', async () => {
    mockApi({ ...baseRoutes({ user: customer }), 'POST /auth/logout': { success: true } });
    renderApp('/');
    const u = userEvent.setup();
    await u.click(await screen.findByRole('button', { name: /Hi, Rahul/ }));
    await u.click(await screen.findByRole('menuitem', { name: /Log out/ }));
    await waitFor(() => expect(lastCall('post', '/auth/logout')).toBeTruthy());
    await waitFor(() => expect(screen.getAllByText('Log in').length).toBeGreaterThan(0));
  });

  it('shows the 404 page', async () => {
    guest();
    renderApp('/nothing-here');
    await screen.findByRole('heading', { name: 'Page not found' });
  });
});
