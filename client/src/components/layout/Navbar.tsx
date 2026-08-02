import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu as MenuIcon, ShoppingCart, User as UserIcon, LogOut, ClipboardList } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { useBusiness } from '../../hooks/useBusiness';
import { Button } from '../ui/Button';

export function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const { itemCount } = useCart();
  const { business, isLoading: businessLoading } = useBusiness();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <nav className="bg-[var(--color-surface-raised)] border-b border-[var(--color-border)] sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Left: Logo/Home */}
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden p-1 text-[var(--color-text-secondary)]"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              <MenuIcon className="w-5 h-5" />
            </button>
            <Link to="/" className="flex items-center gap-2">
              {businessLoading ? (
                <div className="w-8 h-8 bg-[var(--color-surface-alt)] rounded-full animate-pulse" />
              ) : business?.logo_url ? (
                <img src={business.logo_url} alt={business.name} className="w-8 h-8 rounded-full object-cover" />
              ) : (
                <span className="text-2xl">🍔</span>
              )}
              <span className="font-semibold text-[var(--color-text-primary)] hidden sm:inline">
                {businessLoading ? '...' : business?.name ?? 'Burger Republic'}
              </span>
            </Link>
          </div>

          {/* Right: Nav items */}
          <div className="flex items-center gap-2">
            <Link
              to="/menu"
              className="px-3 py-2 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] rounded-lg hover:bg-[var(--color-surface-alt)]"
            >
              Menu
            </Link>
            <Link
              to="/cart"
              className="relative px-3 py-2 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] rounded-lg hover:bg-[var(--color-surface-alt)] flex items-center gap-1"
            >
              <ShoppingCart className="w-4 h-4" />
              <span className="hidden sm:inline">Cart</span>
              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-[var(--color-primary)] text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {itemCount}
                </span>
              )}
            </Link>

            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] rounded-lg hover:bg-[var(--color-surface-alt)]"
                >
                  <span className="w-8 h-8 bg-[var(--color-primary)] text-white rounded-full flex items-center justify-center text-sm font-medium">
                    {user?.name?.charAt(0).toUpperCase() ?? '?'}
                  </span>
                  <span className="hidden sm:inline">{user?.name}</span>
                </button>
                {profileOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setProfileOpen(false)} />
                    <div className="absolute right-0 mt-2 w-48 bg-[var(--color-surface-raised)] rounded-lg shadow-[var(--shadow-lg)] border border-[var(--color-border)] py-1 z-20">
                      <Link
                        to="/orders"
                        className="flex items-center gap-2 px-4 py-2 text-sm text-[var(--color-text-primary)] hover:bg-[var(--color-surface-alt)]"
                        onClick={() => setProfileOpen(false)}
                      >
                        <ClipboardList className="w-4 h-4" /> My Orders
                      </Link>
                      <Link
                        to="/profile"
                        className="flex items-center gap-2 px-4 py-2 text-sm text-[var(--color-text-primary)] hover:bg-[var(--color-surface-alt)]"
                        onClick={() => setProfileOpen(false)}
                      >
                        <UserIcon className="w-4 h-4" /> Profile
                      </Link>
                      <button
                        onClick={() => {
                          setProfileOpen(false);
                          logout();
                        }}
                        className="flex items-center gap-2 w-full text-left px-4 py-2 text-sm text-[var(--color-error)] hover:bg-[var(--color-surface-alt)]"
                      >
                        <LogOut className="w-4 h-4" /> Logout
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login">
                  <Button variant="ghost" size="sm">Login</Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm">Register</Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <>
          <div className="fixed inset-0 z-20 bg-black/50 lg:hidden" onClick={() => setMenuOpen(false)} />
          <div className="absolute top-16 left-0 right-0 bg-[var(--color-surface-raised)] border-b border-[var(--color-border)] shadow-[var(--shadow-lg)] z-30 lg:hidden">
            <div className="px-4 py-3 space-y-2">
              <Link
                to="/menu"
                className="block px-3 py-2 rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-alt)]"
                onClick={() => setMenuOpen(false)}
              >
                🍽️ Menu
              </Link>
              <Link
                to="/cart"
                className="block px-3 py-2 rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-alt)]"
                onClick={() => setMenuOpen(false)}
              >
                🛒 Cart {itemCount > 0 && `(${itemCount})`}
              </Link>
            </div>
          </div>
        </>
      )}
    </nav>
  );
}