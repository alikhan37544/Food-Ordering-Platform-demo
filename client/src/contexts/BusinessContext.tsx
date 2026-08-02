import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import type { Business } from '../types';
import * as businessesApi from '../api/businesses';

interface BusinessState {
  business: Business | null;
  isLoading: boolean;
  error: string | null;
}

export interface BusinessContextValue extends BusinessState {
  reload: () => Promise<void>;
}

export const BusinessContext = createContext<BusinessContextValue | null>(null);

export function BusinessProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<BusinessState>({
    business: null,
    isLoading: true,
    error: null,
  });

  const loadBusiness = useCallback(async () => {
    setState((s) => ({ ...s, isLoading: true, error: null }));
    try {
      const res = await businessesApi.getBusiness();
      if (res.success && res.data) {
        const business = res.data;
        setState({ business, isLoading: false, error: null });
        // Apply white-label theming
        document.documentElement.style.setProperty('--color-primary', business.primary_color);
        document.documentElement.style.setProperty('--color-primary-hover', adjustColor(business.primary_color, -10));
        document.documentElement.style.setProperty('--color-secondary', business.secondary_color);
        document.documentElement.style.setProperty('--color-secondary-hover', adjustColor(business.secondary_color, -10));
      } else {
        setState({ business: null, isLoading: false, error: res.error || 'Business not found' });
      }
    } catch {
      setState({ business: null, isLoading: false, error: 'Failed to load business' });
    }
  }, []);

  useEffect(() => {
    loadBusiness();
  }, [loadBusiness]);

  const value = useMemo<BusinessContextValue>(
    () => ({ ...state, reload: loadBusiness }),
    [state, loadBusiness]
  );

  return <BusinessContext.Provider value={value}>{children}</BusinessContext.Provider>;
}

// Simple hex color darkening helper
function adjustColor(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 0xff) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + amount));
  const b = Math.max(0, Math.min(255, (num & 0xff) + amount));
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}
