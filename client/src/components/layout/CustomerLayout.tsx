import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { BusinessProvider } from '../../contexts/BusinessContext';

export function CustomerLayout() {
  return (
    <BusinessProvider>
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Navbar />
        <main className="flex-1">
          <div className="max-w-7xl mx-auto px-4 py-6">
            <Outlet />
          </div>
        </main>
        <footer className="bg-white border-t border-gray-200 py-6">
          <div className="max-w-7xl mx-auto px-4 text-center text-sm text-gray-500">
            © {new Date().getFullYear()} Food Ordering Platform. All rights reserved.
          </div>
        </footer>
      </div>
    </BusinessProvider>
  );
}
