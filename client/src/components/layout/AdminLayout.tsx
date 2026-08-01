import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { useAuth } from '../../hooks/useAuth';
import type { SidebarItem } from './Sidebar';

const adminNavItems: SidebarItem[] = [
  { label: 'Dashboard', icon: '📊', path: '/admin/dashboard' },
  { label: 'Businesses', icon: '🏢', path: '/admin/businesses' },
  { label: 'Users', icon: '👥', path: '/admin/users' },
  { label: 'Settings', icon: '⚙️', path: '/admin/settings' },
  { label: 'Audit Logs', icon: '📝', path: '/admin/audit-logs' },
];

export function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-gray-50">
      <Sidebar
        items={adminNavItems}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        title="Super Admin"
      />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-indigo-700 text-white h-16 flex items-center justify-between px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden p-1 text-white/80 hover:text-white"
              onClick={() => setSidebarOpen(true)}
            >
              ☰
            </button>
            <h1 className="text-lg font-bold">Super Admin Panel</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <button
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2 px-3 py-2 text-sm text-white/80 hover:text-white rounded-lg hover:bg-indigo-600"
              >
                <span className="w-8 h-8 bg-white text-indigo-700 rounded-full flex items-center justify-center text-sm font-medium">
                  {user?.name?.charAt(0).toUpperCase() ?? 'A'}
                </span>
                <span className="hidden sm:inline">{user?.name ?? 'Admin'}</span>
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

        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
