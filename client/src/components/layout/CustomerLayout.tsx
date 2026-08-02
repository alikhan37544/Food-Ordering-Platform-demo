import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Navbar } from './Navbar';
import { BusinessProvider } from '../../contexts/BusinessContext';

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -20 },
};

export function CustomerLayout() {
  const location = useLocation();
  return (
    <BusinessProvider>
      <div className="min-h-screen flex flex-col bg-[var(--color-surface)]">
        <Navbar />
        <main className="flex-1">
          <div className="max-w-7xl mx-auto px-4 py-6">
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
          </div>
        </main>
        <footer className="bg-[var(--color-surface-raised)] border-t border-[var(--color-border)] py-6">
          <div className="max-w-7xl mx-auto px-4 text-center text-sm text-[var(--color-text-muted)]">
            © {new Date().getFullYear()} Food Ordering Platform. All rights reserved.
          </div>
        </footer>
      </div>
    </BusinessProvider>
  );
}