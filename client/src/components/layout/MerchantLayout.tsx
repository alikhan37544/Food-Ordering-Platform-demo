import React, { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Sidebar } from './Sidebar';
import { useAuth } from '../../hooks/useAuth';
import { BusinessProvider } from '../../contexts/BusinessContext';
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

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
};

export function MerchantLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const location = useLocation();

  return (
    <BusinessProvider>
      <div className="min-h-screen flex bg-[var(--color-surface)]">
        <Sidebar
          items={merchantNavItems}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          title="Merchant Panel"
        />

        {/* Main content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top bar */}
          <header className="bg-[var(--color-surface-raised)] border-b border-[var(--color-border)] h-16 flex items-center justify-between px-4 lg:px-6">
            <button
              className="lg:hidden p-1 text-[var(--color-text-secondary)]"
              onClick={() => setSidebarOpen(true)}
            >
              ☰
            </button>
            <div className="flex-1" />
            <div className="flex items-center gap-3">
              <Link
                to="/merchant/orders"
                className="relative p-2 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] rounded-lg hover:bg-[var(--color-surface-alt)]"
              >
                🔔
              </Link>
              <div className="relative">
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] rounded-lg hover:bg-[var(--color-surface-alt)]"
                >
                  <span className="w-8 h-8 bg-[var(--color-primary)] text-white rounded-full flex items-center justify-center text-sm font-medium">
                    {user?.name?.charAt(0).toUpperCase() ?? 'M'}
                  </span>
                  <span className="hidden sm:inline">{user?.name ?? 'Merchant'}</span>
                </button>
                {profileOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setProfileOpen(false)} />
                    <div className="absolute right-0 mt-2 w-48 bg-[var(--color-surface-raised)] rounded-lg shadow-[var(--shadow-lg)] border border-[var(--color-border)] py-1 z-20">
                      <button
                        onClick={() => {
                          setProfileOpen(false);
                          logout();
                        }}
                        className="block w-full text-left px-4 py-2 text-sm text-[var(--color-error)] hover:bg-[var(--color-surface-alt)]"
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
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                variants={pageVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{ duration: 0.3 }}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>
    </BusinessProvider>
  );
}