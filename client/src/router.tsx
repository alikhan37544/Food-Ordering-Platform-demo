import React from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { CustomerLayout } from './components/layout/CustomerLayout';
import { MerchantLayout } from './components/layout/MerchantLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { ProtectedRoute } from './components/auth/ProtectedRoute';

// Auth pages
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';

// Customer pages
import { HomePage } from './pages/customer/HomePage';
import { MenuPage } from './pages/customer/MenuPage';
import { ProductPage } from './pages/customer/ProductPage';
import { CartPage } from './pages/customer/CartPage';
import { CheckoutPage } from './pages/customer/CheckoutPage';
import { OrderTrackingPage } from './pages/customer/OrderTrackingPage';
import { OrderHistoryPage } from './pages/customer/OrderHistoryPage';
import { ProfilePage } from './pages/customer/ProfilePage';

// Merchant pages
import { DashboardPage as MerchantDashboard } from './pages/merchant/DashboardPage';
import { MenuManagementPage } from './pages/merchant/MenuManagementPage';
import { OrdersPage } from './pages/merchant/OrdersPage';
import { CustomersPage } from './pages/merchant/CustomersPage';
import { DiscountsPage } from './pages/merchant/DiscountsPage';
import { DeliveryPage } from './pages/merchant/DeliveryPage';
import { SettingsPage as MerchantSettings } from './pages/merchant/SettingsPage';
import { ReportsPage } from './pages/merchant/ReportsPage';

// Admin pages
import { AdminDashboardPage } from './pages/admin/DashboardPage';
import { BusinessesPage } from './pages/admin/BusinessesPage';
import { BusinessDetailPage } from './pages/admin/BusinessDetailPage';
import { UsersPage } from './pages/admin/UsersPage';
import { AdminSettingsPage } from './pages/admin/SettingsPage';
import { AuditLogsPage } from './pages/admin/AuditLogsPage';

// Error pages
import { ForbiddenPage } from './pages/errors/ForbiddenPage';
import { NotFoundPage } from './pages/errors/NotFoundPage';

export const router = createBrowserRouter([
  // Customer routes
  {
    path: '/',
    element: <CustomerLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: ':businessSlug', element: <HomePage /> },
      { path: ':businessSlug/menu', element: <MenuPage /> },
      { path: ':businessSlug/product/:id', element: <ProductPage /> },
      {
        path: ':businessSlug/cart',
        element: (
          <ProtectedRoute>
            <CartPage />
          </ProtectedRoute>
        ),
      },
      {
        path: ':businessSlug/checkout',
        element: (
          <ProtectedRoute>
            <CheckoutPage />
          </ProtectedRoute>
        ),
      },
      { path: ':businessSlug/order/:id', element: <OrderTrackingPage /> },
      {
        path: ':businessSlug/orders',
        element: (
          <ProtectedRoute>
            <OrderHistoryPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'profile',
        element: (
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        ),
      },
    ],
  },

  // Auth routes (standalone, no layout)
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },

  // Merchant routes
  {
    path: '/merchant',
    element: (
      <ProtectedRoute allowedRoles={['merchant', 'superadmin']}>
        <MerchantLayout />
      </ProtectedRoute>
    ),
    children: [
      { path: 'dashboard', element: <MerchantDashboard /> },
      { path: 'menu', element: <MenuManagementPage /> },
      { path: 'orders', element: <OrdersPage /> },
      { path: 'customers', element: <CustomersPage /> },
      { path: 'discounts', element: <DiscountsPage /> },
      { path: 'delivery', element: <DeliveryPage /> },
      { path: 'settings', element: <MerchantSettings /> },
      { path: 'reports', element: <ReportsPage /> },
      { index: true, element: <Navigate to="dashboard" replace /> },
    ],
  },

  // Admin routes
  {
    path: '/admin',
    element: (
      <ProtectedRoute allowedRoles={['superadmin']}>
        <AdminLayout />
      </ProtectedRoute>
    ),
    children: [
      { path: 'dashboard', element: <AdminDashboardPage /> },
      { path: 'businesses', element: <BusinessesPage /> },
      { path: 'businesses/:id', element: <BusinessDetailPage /> },
      { path: 'users', element: <UsersPage /> },
      { path: 'settings', element: <AdminSettingsPage /> },
      { path: 'audit-logs', element: <AuditLogsPage /> },
      { index: true, element: <Navigate to="dashboard" replace /> },
    ],
  },

  // Error routes
  { path: '/forbidden', element: <ForbiddenPage /> },
  { path: '*', element: <NotFoundPage /> },
]);
