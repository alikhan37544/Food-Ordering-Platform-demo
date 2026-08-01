import React from 'react';
import { useBusiness } from '../../hooks/useBusiness';
import { useCart } from '../../hooks/useCart';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

interface CartSummaryProps {
  onCheckout?: () => void;
}

export function CartSummary({ onCheckout }: CartSummaryProps) {
  const { business } = useBusiness();
  const { subtotal, promoDiscount } = useCart();

  const deliveryFee = business?.delivery_fee ?? 0;
  const freeThreshold = business?.free_delivery_threshold ?? Infinity;
  const isFreeDelivery = subtotal >= freeThreshold;
  const actualDeliveryFee = isFreeDelivery ? 0 : deliveryFee;
  const taxRate = business?.tax_rate ?? 0;
  const tax = (subtotal - promoDiscount) * taxRate;
  const total = subtotal - promoDiscount + actualDeliveryFee + tax;

  return (
    <Card className="space-y-3">
      <h3 className="font-semibold text-gray-900">Order Summary</h3>
      <div className="space-y-2 text-sm">
        <div className="flex justify-between text-gray-600">
          <span>Subtotal</span>
          <span>${subtotal.toFixed(2)}</span>
        </div>
        {promoDiscount > 0 && (
          <div className="flex justify-between text-green-600">
            <span>Promo Discount</span>
            <span>-${promoDiscount.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between text-gray-600">
          <span>Delivery Fee</span>
          <span>
            {isFreeDelivery ? (
              <span className="text-green-600">Free!</span>
            ) : (
              `$${actualDeliveryFee.toFixed(2)}`
            )}
          </span>
        </div>
        <div className="flex justify-between text-gray-600">
          <span>Tax ({(taxRate * 100).toFixed(0)}%)</span>
          <span>${tax.toFixed(2)}</span>
        </div>
        <div className="border-t border-gray-200 pt-2 flex justify-between font-semibold text-gray-900">
          <span>Total</span>
          <span>${total.toFixed(2)}</span>
        </div>
      </div>
      {onCheckout && (
        <Button variant="primary" className="w-full" onClick={onCheckout}>
          Proceed to Checkout
        </Button>
      )}
    </Card>
  );
}
