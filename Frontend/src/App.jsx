import { lazy, Suspense, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { Toaster } from 'react-hot-toast';
import { createQueryClient } from './lib/queryClient';
import AuthProvider from './context/AuthProvider';
import CartProvider from './context/CartProvider';
import UiProvider from './context/UiProvider';
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/routing/ProtectedRoute';
import AdminRoute from './components/routing/AdminRoute';
import PageLoader from './components/ui/PageLoader';
import Home from './pages/Home';
const Shop = lazy(() => import('./pages/Shop'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const Cart = lazy(() => import('./pages/Cart'));
const Checkout = lazy(() => import('./pages/Checkout'));
const PayDemo = lazy(() => import('./pages/PayDemo'));
const OrderSuccess = lazy(() => import('./pages/OrderSuccess'));
const Help = lazy(() => import('./pages/Help'));
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const AccountLayout = lazy(() => import('./pages/account/AccountLayout'));
const Orders = lazy(() => import('./pages/account/Orders'));
const OrderDetail = lazy(() => import('./pages/account/OrderDetail'));
const Addresses = lazy(() => import('./pages/account/Addresses'));
const Profile = lazy(() => import('./pages/account/Profile'));
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const Dashboard = lazy(() => import('./pages/admin/Dashboard'));
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'));
const AdminOrderDetail = lazy(() => import('./pages/admin/AdminOrderDetail'));
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'));
const ProductForm = lazy(() => import('./pages/admin/ProductForm'));
const AdminStock = lazy(() => import('./pages/admin/AdminStock'));
const Catalog = lazy(() => import('./pages/admin/Catalog'));
const AuditLog = lazy(() => import('./pages/admin/AuditLog'));
const AdminMissing = lazy(() => import('./pages/admin/AdminMissing'));
const AccessDenied = lazy(() => import('./pages/AccessDenied'));
const NotFound = lazy(() => import('./pages/NotFound'));

const toastOptions = {
  duration: 3500,
  style: { background: '#181548', color: '#fff', borderRadius: '9999px', padding: '10px 18px', fontWeight: 600, fontSize: '14px' },
  success: { iconTheme: { primary: '#17a673', secondary: '#fff' } },
  error: { iconTheme: { primary: '#f35c88', secondary: '#fff' } },
};

// "queryClient" is only passed in by the tests
export default function App({ queryClient }) {
  const [client] = useState(() => queryClient ?? createQueryClient());

  return (
    <QueryClientProvider client={client}>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <AuthProvider>
            <CartProvider>
              <UiProvider>
                <Toaster position="top-center" toastOptions={toastOptions} />
                <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route element={<Layout />}>
                    <Route index element={<Home />} />
                    <Route path="shop" element={<Shop />} />
                    <Route path="product/:slug" element={<ProductDetail />} />
                    <Route path="cart" element={<Cart />} />
                    <Route path="help" element={<Help />} />
                    <Route path="login" element={<Login />} />
                    <Route path="register" element={<Register />} />
                    <Route path="forgot-password" element={<ForgotPassword />} />
                    <Route path="reset-password" element={<ResetPassword />} />

                    {/* login required */}
                    <Route element={<ProtectedRoute />}>
                      <Route path="checkout" element={<Checkout />} />
                      <Route path="pay/:id" element={<PayDemo />} />
                      <Route path="order-success/:id" element={<OrderSuccess />} />
                      <Route path="account" element={<AccountLayout />}>
                        <Route index element={<Navigate to="orders" replace />} />
                        <Route path="orders" element={<Orders />} />
                        <Route path="orders/:id" element={<OrderDetail />} />
                        <Route path="addresses" element={<Addresses />} />
                        <Route path="profile" element={<Profile />} />
                      </Route>
                    </Route>

                    <Route path="access-denied" element={<AccessDenied />} />
                    <Route path="*" element={<NotFound />} />
                  </Route>

                  {/* admin only: its own screen layout, without the store header */}
                  <Route element={<AdminRoute />}>
                    <Route path="admin" element={<AdminLayout />}>
                      <Route index element={<Dashboard />} />
                      <Route path="orders" element={<AdminOrders />} />
                      <Route path="orders/:id" element={<AdminOrderDetail />} />
                      <Route path="products" element={<AdminProducts />} />
                      <Route path="products/new" element={<ProductForm />} />
                      <Route path="products/:id" element={<ProductForm />} />
                      <Route path="stock" element={<AdminStock />} />
                      <Route path="catalog" element={<Catalog />} />
                      <Route path="audit" element={<AuditLog />} />
                      <Route path="*" element={<AdminMissing />} />
                    </Route>
                  </Route>
                </Routes>
                </Suspense>
              </UiProvider>
            </CartProvider>
          </AuthProvider>
        </BrowserRouter>
      </MotionConfig>
    </QueryClientProvider>
  );
}
