import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useCart } from '../../hooks/useCart';
import { useAuth } from '../../hooks/useAuth';
import { useBusiness } from '../../hooks/useBusiness';
import { useToast } from '../../components/ui/Toast';
import * as ordersApi from '../../api/orders';
import * as stripeApi from '../../api/stripe';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Spinner } from '../../components/ui/Spinner';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { business } = useBusiness();
  const { user, isAuthenticated } = useAuth();
  const { items, subtotal, promoCode, promoDiscount, clearCart } = useCart();
  const { showToast } = useToast();

  const [orderType, setOrderType] = useState<'delivery' | 'collection'>('delivery');
  const [address, setAddress] = useState({ line1: '', city: '', postcode: '' });
  const [guestEmail, setGuestEmail] = useState('');
  const [guestName, setGuestName] = useState('');
  const [scheduled, setScheduled] = useState('');
  const [notes, setNotes] = useState('');
  const [processing, setProcessing] = useState(false);

  const deliveryFee = business?.delivery_fee ?? 0;
  const freeThreshold = business?.free_delivery_threshold ?? Infinity;
  const isFreeDelivery = subtotal >= freeThreshold;
  const actualDeliveryFee = orderType === 'collection' ? 0 : isFreeDelivery ? 0 : deliveryFee;
  const taxRate = business?.tax_rate ?? 0;
  const tax = (subtotal - promoDiscount + actualDeliveryFee) * (taxRate / 100);
  const total = subtotal - promoDiscount + actualDeliveryFee + tax;

  const handlePlaceOrder = async () => {
    if (!business) return;

    // Validate address for delivery
    if (orderType === 'delivery') {
      if (!address.line1.trim() || !address.city.trim() || !address.postcode.trim()) {
        showToast({ type: 'warning', message: 'Please complete all delivery address fields' });
        return;
      }
    }

    if (!isAuthenticated && !guestEmail) {
      showToast({ type: 'warning', message: 'Please provide your email address' });
      return;
    }

    setProcessing(true);
    try {
      const deliveryAddressJson =
        orderType === 'delivery'
          ? JSON.stringify({
              line1: address.line1,
              line2: undefined,
              city: address.city,
              postcode: address.postcode,
              country: 'GB',
            })
          : undefined;

      // Place order first to get the real order ID
      const orderRes = await ordersApi.place({
        order_type: orderType,
        items: items.map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          quantity: i.quantity,
          specialInstructions: i.specialInstructions,
          extras: i.extras.map((e) => ({ extraId: e.id })),
        })),
        delivery_address: deliveryAddressJson,
        notes: notes || undefined,
        promo_code: promoCode ?? undefined,
        scheduled_time: scheduled || undefined,
        guest_email: !isAuthenticated ? guestEmail || undefined : undefined,
        guest_name: !isAuthenticated ? guestName || undefined : undefined,
      });

      if (orderRes.success && orderRes.data) {
        const orderId = orderRes.data.id;
        // Create payment intent with the real order ID
        try {
          await stripeApi.createPaymentIntent(orderId, Math.round(total * 100) / 100);
        } catch {
          // Continue without real Stripe for demo
        }
        clearCart();
        showToast({ type: 'success', message: 'Order placed successfully!' });
        navigate(`/order/${orderId}`);
      } else {
        showToast({ type: 'error', message: orderRes.error ?? 'Failed to place order' });
      }
    } catch {
      showToast({ type: 'error', message: 'Failed to place order. Please try again.' });
    } finally {
      setProcessing(false);
    }
  };

  if (items.length === 0) {
    return <Navigate to="/cart" replace />;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Order type */}
          <Card>
            <h3 className="font-semibold text-[var(--color-text-primary)] mb-3">Order Type</h3>
            <div className="flex gap-3">
              {(['delivery', 'collection'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setOrderType(t)}
                  className={`flex-1 px-4 py-3 rounded-[var(--radius-md)] border-2 text-sm font-medium capitalize transition-colors ${
                    orderType === t
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5 text-[var(--color-primary)]'
                      : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:border-[var(--color-border-hover)]'
                  }`}
                >
                  {t === 'delivery' ? '🚚 ' : '🏪 '}{t}
                </button>
              ))}
            </div>
          </Card>

          {/* Guest Details */}
          {!isAuthenticated && (
            <Card>
              <h3 className="font-semibold text-[var(--color-text-primary)] mb-3">Your Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Name"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Your name"
                />
                <Input
                  label="Email"
                  type="email"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="your@email.com"
                />
              </div>
            </Card>
          )}

          {/* Delivery Address */}
          {orderType === 'delivery' && (
            <Card>
              <h3 className="font-semibold text-[var(--color-text-primary)] mb-3">Delivery Address</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <Input
                    label="Address"
                    value={address.line1}
                    onChange={(e) => setAddress({ ...address, line1: e.target.value })}
                    placeholder="Street address"
                  />
                </div>
                <Input
                  label="City"
                  value={address.city}
                  onChange={(e) => setAddress({ ...address, city: e.target.value })}
                  placeholder="City"
                />
                <Input
                  label="Postcode"
                  value={address.postcode}
                  onChange={(e) => setAddress({ ...address, postcode: e.target.value })}
                  placeholder="Postcode"
                />
              </div>
            </Card>
          )}

          {/* Collection info */}
          {orderType === 'collection' && business?.address && (
            <Card>
              <h3 className="font-semibold text-[var(--color-text-primary)] mb-2">Collection Address</h3>
              <p className="text-sm text-[var(--color-text-secondary)]">{business.address}</p>
            </Card>
          )}

          {/* Schedule */}
          <Card>
            <h3 className="font-semibold text-[var(--color-text-primary)] mb-3">When?</h3>
            <div className="flex gap-4 items-center">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="schedule"
                  checked={!scheduled}
                  onChange={() => setScheduled('')}
                  className="text-[var(--color-primary)]"
                />
                ASAP
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="schedule"
                  checked={!!scheduled}
                  onChange={() => setScheduled(new Date().toISOString().slice(0, 16))}
                  className="text-[var(--color-primary)]"
                />
                Schedule
              </label>
              {scheduled && (
                <input
                  type="datetime-local"
                  value={scheduled}
                  onChange={(e) => setScheduled(e.target.value)}
                  className="border border-[var(--color-border)] rounded-[var(--radius-md)] px-3 py-1.5 text-sm"
                />
              )}
            </div>
          </Card>

          {/* Notes */}
          <Card>
            <h3 className="font-semibold text-[var(--color-text-primary)] mb-3">Special Notes</h3>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full border border-[var(--color-border)] rounded-[var(--radius-md)] px-3 py-2 text-sm focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
              rows={3}
              placeholder="Any special requests for the order..."
            />
          </Card>

          {/* Order Items */}
          <Card>
            <h3 className="font-semibold text-[var(--color-text-primary)] mb-3">Order Items</h3>
            <div className="divide-y divide-[var(--color-border)]">
              {items.map((item, idx) => (
                <div key={idx} className="flex justify-between py-2 text-sm">
                  <span>
                    {item.quantity}x {item.productName}
                    {item.variantName && ` (${item.variantName})`}
                  </span>
                  <span className="font-medium">
                    £{((item.unitPrice + item.extras.reduce((s, e) => s + e.price, 0)) * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Summary sidebar */}
        <div>
          <Card className="space-y-3 sticky top-20">
            <h3 className="font-semibold text-[var(--color-text-primary)]">Order Summary</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-[var(--color-text-secondary)]">
                <span>Subtotal</span>
                <span>£{subtotal.toFixed(2)}</span>
              </div>
              {promoDiscount > 0 && (
                <div className="flex justify-between text-[var(--color-success)]">
                  <span>Promo ({promoCode})</span>
                  <span>-£{promoDiscount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-[var(--color-text-secondary)]">
                <span>Delivery</span>
                <span>{actualDeliveryFee === 0 ? 'Free!' : `£${actualDeliveryFee.toFixed(2)}`}</span>
              </div>
              <div className="flex justify-between text-[var(--color-text-secondary)]">
                <span>Tax ({taxRate.toFixed(0)}%)</span>
                <span>£{tax.toFixed(2)}</span>
              </div>
              <div className="border-t border-[var(--color-border)] pt-2 flex justify-between font-bold text-[var(--color-text-primary)] text-lg">
                <span>Total</span>
                <span>£{total.toFixed(2)}</span>
              </div>
            </div>
            <Button
              variant="primary"
              className="w-full"
              size="lg"
              onClick={handlePlaceOrder}
              loading={processing}
            >
              {processing ? 'Processing...' : 'Place Order'}
            </Button>
            <p className="text-xs text-[var(--color-text-muted)] text-center">
              Demo: No real payment required
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}