import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { useCart } from '../../hooks/useCart';
import { useBusiness } from '../../hooks/useBusiness';
import { Button } from '../ui/Button';

export function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const { itemCount } = useCart();
  const { business, isLoading: businessLoading } = useBusiness();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const businessSlug = business?.slug ?? location.pathname.split('/')[1];

  const homeLink = businessSlug ? `/${businessSlug}` : '/';

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Left: Logo/Home */}
          <div className="flex items-center gap-3">
            <button
              className="lg:hidden p-1 text-gray-600"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              ☰
            </button>
            <Link to={homeLink} className="flex items-center gap-2">
              {businessLoading ? (
                <div className="w-8 h-8 bg-gray-200 rounded-full animate-pulse" />
              ) : business?.logo_url ? (
                <img src={business.logo_url} alt={business.name} className="w-8 h-8 rounded-full object-cover" />
              ) : (
                <span className="text-2xl">🍕</span>
              )}
              <span className="font-semibold text-gray-900 hidden sm:inline">
                {businessLoading ? '...' : business?.name ?? 'Food Ordering'}
              </span>
            </Link>
          </div>

          {/* Right: Nav items */}
          <div className="flex items-center gap-2">
            {businessSlug && (
              <>
                <Link
                  to={`/${businessSlug}/menu`}
                  className="px-3 py-2 text-sm text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
                >
                  Menu
                </Link>
                <Link
                  to={`/${businessSlug}/cart`}
                  className="relative px-3 py-2 text-sm text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
                >
                  🛒 Cart
                  {itemCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-[--color-primary] text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                      {itemCount}
                    </span>
                  )}
                </Link>
              </>
            )}

            {isAuthenticated ? (
              <div className="relative">
                <button
                  onClick={() => setProfileOpen(!profileOpen)}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
                >
                  <span className="w-8 h-8 bg-[--color-primary] text-white rounded-full flex items-center justify-center text-sm font-medium">
                    {user?.name?.charAt(0).toUpperCase() ?? '?'}
                  </span>
                  <span className="hidden sm:inline">{user?.name}</span>
                </button>
                {profileOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setProfileOpen(false)} />
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-20">
                      {businessSlug && (
                        <Link
                          to={`/${businessSlug}/orders`}
                          className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                          onClick={() => setProfileOpen(false)}
                        >
                          📋 My Orders
                        </Link>
                      )}
                      <Link
                        to="/profile"
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                        onClick={() => setProfileOpen(false)}
                      >
                        👤 Profile
                      </Link>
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
          <div className="absolute top-16 left-0 right-0 bg-white border-b border-gray-200 shadow-lg z-30 lg:hidden">
            <div className="px-4 py-3 space-y-2">
              {businessSlug && (
                <>
                  <Link
                    to={`/${businessSlug}/menu`}
                    className="block px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-100"
                    onClick={() => setMenuOpen(false)}
                  >
                    🍽️ Menu
                  </Link>
                  <Link
                    to={`/${businessSlug}/cart`}
                    className="block px-3 py-2 rounded-lg text-gray-600 hover:bg-gray-100"
                    onClick={() => setMenuOpen(false)}
                  >
                    🛒 Cart {itemCount > 0 && `(${itemCount})`}
                  </Link>
                </>
              )}
            </div>
          </div>
        </>
      )}
    </nav>
  );
}
