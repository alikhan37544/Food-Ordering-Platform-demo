import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';

export interface CartItemData {
  productId: number;
  productName: string;
  variantId?: number;
  variantName?: string;
  unitPrice: number;
  extras: { name: string; price: number }[];
  quantity: number;
  specialInstructions?: string;
  imageUrl?: string;
}

interface CartState {
  items: CartItemData[];
  promoCode: string | null;
  promoDiscount: number;
  businessId: number | null;
}

export interface CartContextValue extends CartState {
  addItem: (item: CartItemData) => void;
  removeItem: (index: number) => void;
  updateQuantity: (index: number, qty: number) => void;
  clearCart: () => void;
  applyPromo: (code: string, discount: number) => void;
  removePromo: () => void;
  subtotal: number;
  itemCount: number;
}

const STORAGE_KEY = 'cart';

function loadCart(): CartState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as CartState;
  } catch {
    // ignore
  }
  return { items: [], promoCode: null, promoDiscount: 0, businessId: null };
}

function saveCart(state: CartState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CartState>(loadCart);

  // Persist on change
  useEffect(() => {
    saveCart(state);
  }, [state]);

  const addItem = useCallback((item: CartItemData) => {
    setState((prev) => {
      const items = [...prev.items];
      // Check for duplicate (same product + same variant + same extras)
      const existingIdx = items.findIndex(
        (i) =>
          i.productId === item.productId &&
          i.variantId === item.variantId &&
          JSON.stringify(i.extras) === JSON.stringify(item.extras)
      );
      if (existingIdx >= 0) {
        items[existingIdx] = {
          ...items[existingIdx]!,
          quantity: items[existingIdx]!.quantity + item.quantity,
        };
      } else {
        items.push(item);
      }
      return { ...prev, items };
    });
  }, []);

  const removeItem = useCallback((index: number) => {
    setState((prev) => {
      const items = prev.items.filter((_, i) => i !== index);
      // If empty, clear promo too
      return {
        ...prev,
        items,
        ...(items.length === 0 ? { promoCode: null, promoDiscount: 0 } : {}),
      };
    });
  }, []);

  const updateQuantity = useCallback((index: number, qty: number) => {
    setState((prev) => {
      if (qty <= 0) {
        const items = prev.items.filter((_, i) => i !== index);
        return {
          ...prev,
          items,
          ...(items.length === 0 ? { promoCode: null, promoDiscount: 0 } : {}),
        };
      }
      const items = prev.items.map((item, i) =>
        i === index ? { ...item, quantity: qty } : item
      );
      return { ...prev, items };
    });
  }, []);

  const clearCart = useCallback(() => {
    setState({ items: [], promoCode: null, promoDiscount: 0, businessId: null });
  }, []);

  const applyPromo = useCallback((code: string, discount: number) => {
    setState((prev) => ({ ...prev, promoCode: code, promoDiscount: discount }));
  }, []);

  const removePromo = useCallback(() => {
    setState((prev) => ({ ...prev, promoCode: null, promoDiscount: 0 }));
  }, []);

  const subtotal = useMemo(
    () =>
      state.items.reduce((sum, item) => {
        const itemTotal = item.unitPrice + item.extras.reduce((s, e) => s + e.price, 0);
        return sum + itemTotal * item.quantity;
      }, 0),
    [state.items]
  );

  const itemCount = useMemo(
    () => state.items.reduce((sum, item) => sum + item.quantity, 0),
    [state.items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      ...state,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      applyPromo,
      removePromo,
      subtotal,
      itemCount,
    }),
    [state, addItem, removeItem, updateQuantity, clearCart, applyPromo, removePromo, subtotal, itemCount]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
