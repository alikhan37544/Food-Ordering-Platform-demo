import React, { useState } from 'react';
import { Outlet, Link } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { useAuth } from '../../hooks/useAuth';
import type { SidebarItem } from './Sidebar';

const merchantNavItems: SidebarItem[] = [
  { label: 'Dashboard', icon: '📊', path: '/merchant/dashboard' },
  { label: 'Menu', icon: '🍽️', path: '/merchant/menu' },
  { label: 'Orders', icon: '📋', path: '/merchant/orders' },
  { label: 'Customers', icon: '👥', path: '/merchant/customers' },
  { label: 'Discounts', icon: '🏷️', path: '/merchant/discounts' },
  { label: 'Delivery', icon: '🚚', path: '/merchant/delivery' },
  { label: 'Settings', icon: '⚙️', path: '/merchant/settings' },
  { label: 'Reports', icon: '📈', path: '/merchant/reports' },
];

export function MerchantLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-gray-50">
      <Sidebar
        items={merchantNavItems}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        title="Merchant Panel"
      />

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-4 lg:px-6">
          <button
            className="lg:hidden p-1 text-gray-600"
            onClick={() => setSidebarOpen(true)}
          >
            ☰
          </button>
          <div className="flex-1" />
          <div className="flex items-center gap-3">
            <Link
              to="/merchant/orders"
              className="relative p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
            >
              🔔
            </Link>
            <div className="relative">
              <button
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
              >
                <span className="w-8 h-8 bg-[--color-primary] text-white rounded-full flex items-center justify-center text-sm font-medium">
                  {user?.name?.charAt(0).toUpperCase() ?? 'M'}
                </span>
                <span className="hidden sm:inline">{user?.name ?? 'Merchant'}</span>
              </button>
              {profileOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setProfileOpen(false)} />
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-20">
                    <button
                      onClick={() => {
                        setProfileOpen(false);
                        logout();
                      }}
                      className="block w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-gray-50"
                    >
                      🚪 Logout
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
