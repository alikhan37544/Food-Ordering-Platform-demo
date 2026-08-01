import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useParams } from 'react-router-dom';
import { useCart } from '../../hooks/useCart';
import { useToast } from '../../components/ui/Toast';
import * as promosApi from '../../api/promos';
import { useBusiness } from '../../hooks/useBusiness';
import { CartItem as CartItemComponent } from '../../components/customer/CartItem';
import { CartSummary } from '../../components/customer/CartSummary';
import { EmptyState } from '../../components/ui/EmptyState';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';

export function CartPage() {
  const { businessSlug } = useParams<{ businessSlug: string }>();
  const navigate = useNavigate();
  const { business } = useBusiness();
  const { items, promoCode, applyPromo, removePromo, updateQuantity, removeItem } = useCart();
  const { showToast } = useToast();
  const [promoInput, setPromoInput] = useState('');
  const [promoLoading, setPromoLoading] = useState(false);

  const handleApplyPromo = async () => {
    if (!promoInput.trim() || !business) return;
    setPromoLoading(true);
    try {
      const res = await promosApi.validate(business.id, {
        code: promoInput.trim().toUpperCase(),
        order_total: items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0),
      });
      if (res.success && res.data) {
        applyPromo(promoInput.trim().toUpperCase(), res.data.discount_amount);
        showToast({ type: 'success', message: `Promo applied! -$${res.data.discount_amount.toFixed(2)}` });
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
        icon="🛒"
        title="Your cart is empty"
        description="Add some delicious items from the menu!"
        action={{
          label: 'Browse Menu',
          onClick: () => navigate(`/${businessSlug}/menu`),
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Your Cart</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cart items */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-4">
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
          <div className="mt-4 pt-4 border-t border-gray-100">
            {promoCode ? (
              <div className="flex items-center justify-between bg-green-50 px-3 py-2 rounded-lg">
                <span className="text-sm text-green-700 font-medium">
                  🎉 Promo "{promoCode}" applied
                </span>
                <button
                  onClick={removePromo}
                  className="text-sm text-red-600 hover:underline"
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
            to={`/${businessSlug}/menu`}
            className="inline-flex items-center mt-4 text-sm text-[--color-primary] hover:underline"
          >
            ← Continue Shopping
          </Link>
        </div>

        {/* Summary */}
        <div>
          <CartSummary onCheckout={() => navigate(`/${businessSlug}/checkout`)} />
        </div>
      </div>
    </div>
  );
}
