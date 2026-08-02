import React, { useState } from 'react';
import { ShoppingCart, ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../hooks/useCart';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../components/ui/Toast';
import * as promosApi from '../../api/promos';
import { useBusiness } from '../../hooks/useBusiness';
import { CartItem as CartItemComponent } from '../../components/customer/CartItem';
import { CartSummary } from '../../components/customer/CartSummary';
import { EmptyState } from '../../components/ui/EmptyState';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';

export function CartPage() {
  const navigate = useNavigate();
  const { business } = useBusiness();
  const { user } = useAuth();
  const { items, subtotal, promoCode, applyPromo, removePromo, updateQuantity, removeItem } = useCart();
  const { showToast } = useToast();
  const [promoInput, setPromoInput] = useState('');
  const [promoLoading, setPromoLoading] = useState(false);

  const handleApplyPromo = async () => {
    if (!promoInput.trim() || !business) return;
    setPromoLoading(true);
    try {
      const res = await promosApi.validate({
        code: promoInput.trim().toUpperCase(),
        subtotal,
        userId: user?.id,
      });
      if (res.success && res.data) {
        applyPromo(promoInput.trim().toUpperCase(), res.data.discount);
        showToast({ type: 'success', message: `Promo applied! -£${res.data.discount.toFixed(2)}` });
      } else {
        showToast({ type: 'error', message: res.error ?? 'Invalid promo code' });
      }
    } catch {
      showToast({ type: 'error', message: 'Failed to validate promo code' });
    } finally {
      setPromoLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingCart className="w-12 h-12" strokeWidth={1.5} />}
        title="Your cart is empty"
        description="Add some delicious items from the menu!"
        action={{
          label: 'Browse Menu',
          onClick: () => navigate('/menu'),
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">Your Cart</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cart items */}
        <div className="lg:col-span-2 bg-[var(--color-surface-raised)] rounded-[var(--radius-lg)] border border-[var(--color-border)] p-4">
          {items.map((item, idx) => (
            <CartItemComponent
              key={`${item.productId}-${item.variantId}-${idx}`}
              item={item}
              index={idx}
              onUpdateQuantity={updateQuantity}
              onRemove={removeItem}
            />
          ))}

          {/* Promo section */}
          <div className="mt-4 pt-4 border-t border-[var(--color-border)]">
            {promoCode ? (
              <div className="flex items-center justify-between bg-[var(--color-success)]/10 px-3 py-2 rounded-[var(--radius-md)]">
                <span className="text-sm text-[var(--color-success)] font-medium">
                  🎉 Promo "{promoCode}" applied
                </span>
                <button
                  onClick={removePromo}
                  className="text-sm text-[var(--color-error)] hover:underline"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Input
                  placeholder="Enter promo code"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  className="flex-1"
                />
                <Button
                  variant="outline"
                  onClick={handleApplyPromo}
                  loading={promoLoading}
                  disabled={!promoInput.trim()}
                >
                  Apply
                </Button>
              </div>
            )}
          </div>

          <Link
            to="/menu"
            className="inline-flex items-center gap-1 mt-4 text-sm text-[var(--color-primary)] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" /> Continue Shopping
          </Link>
        </div>

        {/* Summary */}
        <div>
          <CartSummary onCheckout={() => navigate('/checkout')} />
        </div>
      </div>
    </div>
  );
}