import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCart } from '../../hooks/useCart';
import { useAuth } from '../../hooks/useAuth';
import { useBusiness } from '../../hooks/useBusiness';
import { useToast } from '../../components/ui/Toast';
import * as ordersApi from '../../api/orders';
import * as stripeApi from '../../api/stripe';
import { CartItem } from '../../components/customer/CartItem';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Spinner } from '../../components/ui/Spinner';

export function CheckoutPage() {
  const { businessSlug } = useParams<{ businessSlug: string }>();
  const navigate = useNavigate();
  const { business } = useBusiness();
  const { isAuthenticated } = useAuth();
  const { items, subtotal, promoCode, promoDiscount, clearCart } = useCart();
  const { showToast } = useToast();

  const [orderType, setOrderType] = useState<'delivery' | 'collection'>('delivery');
  const [address, setAddress] = useState({ label: '', address_line: '', city: '', postcode: '' });
  const [scheduled, setScheduled] = useState('');
  const [notes, setNotes] = useState('');
  const [processing, setProcessing] = useState(false);

  const deliveryFee = business?.delivery_fee ?? 0;
  const freeThreshold = business?.free_delivery_threshold ?? Infinity;
  const isFreeDelivery = subtotal >= freeThreshold;
  const actualDeliveryFee = orderType === 'collection' ? 0 : isFreeDelivery ? 0 : deliveryFee;
  const taxRate = business?.tax_rate ?? 0;
  const tax = (subtotal - promoDiscount) * taxRate;
  const total = subtotal - promoDiscount + actualDeliveryFee + tax;

  const handlePlaceOrder = async () => {
    if (!business || !businessSlug) return;

    // Validate address for delivery
    if (orderType === 'delivery' && (!address.address_line || !address.city)) {
      showToast({ type: 'warning', message: 'Please provide a delivery address' });
      return;
    }

    setProcessing(true);
    try {
      // Create payment intent
      let paymentIntent;
      try {
        const paymentRes = await stripeApi.createPaymentIntent(0, Math.round(total * 100) / 100);
        paymentIntent = paymentRes.data;
      } catch {
        // Continue without real Stripe for demo
      }

      // Place order
      const orderRes = await ordersApi.place(business.id, {
        order_type: orderType,
        items: items.map((i) => ({
          product_id: i.productId,
          product_variant_id: i.variantId,
          quantity: i.quantity,
          special_instructions: i.specialInstructions,
          extra_ids: i.extras.map((e) => 0), // extras handled by names
        })),
        delivery_address: orderType === 'delivery' ? address : undefined,
        notes: notes || undefined,
        promo_code: promoCode ?? undefined,
        scheduled_time: scheduled || undefined,
      });

      if (orderRes.success && orderRes.data) {
        clearCart();
        showToast({ type: 'success', message: 'Order placed successfully!' });
        navigate(`/${businessSlug}/order/${orderRes.data.id}`);
      } else {
        showToast({ type: 'error', message: orderRes.error ?? 'Failed to place order' });
      }
    } catch (err) {
      showToast({ type: 'error', message: 'Failed to place order. Please try again.' });
    } finally {
      setProcessing(false);
    }
  };

  if (!isAuthenticated) {
    navigate(`/login?return=${encodeURIComponent(`/${businessSlug}/checkout`)}`);
    return null;
  }

  if (items.length === 0) {
    navigate(`/${businessSlug}/cart`);
    return null;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Order type */}
          <Card>
            <h3 className="font-semibold text-gray-900 mb-3">Order Type</h3>
            <div className="flex gap-3">
              {(['delivery', 'collection'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setOrderType(t)}
                  className={`flex-1 px-4 py-3 rounded-lg border-2 text-sm font-medium capitalize transition-colors ${
                    orderType === t
                      ? 'border-[--color-primary] bg-[--color-primary]/5 text-[--color-primary]'
                      : 'border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  {t === 'delivery' ? '🚚 ' : '🏪 '}{t}
                </button>
              ))}
            </div>
          </Card>

          {/* Delivery Address */}
          {orderType === 'delivery' && (
            <Card>
              <h3 className="font-semibold text-gray-900 mb-3">Delivery Address</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Label"
                  value={address.label}
                  onChange={(e) => setAddress({ ...address, label: e.target.value })}
                  placeholder="Home / Work"
                />
                <Input
                  label="City"
                  value={address.city}
                  onChange={(e) => setAddress({ ...address, city: e.target.value })}
                  placeholder="City"
                />
                <div className="sm:col-span-2">
                  <Input
                    label="Address"
                    value={address.address_line}
                    onChange={(e) => setAddress({ ...address, address_line: e.target.value })}
                    placeholder="Street address"
                  />
                </div>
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
              <h3 className="font-semibold text-gray-900 mb-2">Collection Address</h3>
              <p className="text-sm text-gray-600">{business.address}</p>
            </Card>
          )}

          {/* Schedule */}
          <Card>
            <h3 className="font-semibold text-gray-900 mb-3">When?</h3>
            <div className="flex gap-4 items-center">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="schedule"
                  checked={!scheduled}
                  onChange={() => setScheduled('')}
                  className="text-[--color-primary]"
                />
                ASAP
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="schedule"
                  checked={!!scheduled}
                  onChange={() => setScheduled(new Date().toISOString().slice(0, 16))}
                  className="text-[--color-primary]"
                />
                Schedule
              </label>
              {scheduled && (
                <input
                  type="datetime-local"
                  value={scheduled}
                  onChange={(e) => setScheduled(e.target.value)}
                  className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm"
                />
              )}
            </div>
          </Card>

          {/* Notes */}
          <Card>
            <h3 className="font-semibold text-gray-900 mb-3">Special Notes</h3>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:border-[--color-primary] focus:outline-none focus:ring-1 focus:ring-[--color-primary]"
              rows={3}
              placeholder="Any special requests for the order..."
            />
          </Card>

          {/* Order Items */}
          <Card>
            <h3 className="font-semibold text-gray-900 mb-3">Order Items</h3>
            <div className="divide-y divide-gray-100">
              {items.map((item, idx) => (
                <div key={idx} className="flex justify-between py-2 text-sm">
                  <span>
                    {item.quantity}x {item.productName}
                    {item.variantName && ` (${item.variantName})`}
                  </span>
                  <span className="font-medium">
                    ${((item.unitPrice + item.extras.reduce((s, e) => s + e.price, 0)) * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Summary sidebar */}
        <div>
          <Card className="space-y-3 sticky top-20">
            <h3 className="font-semibold text-gray-900">Order Summary</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              {promoDiscount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Promo ({promoCode})</span>
                  <span>-${promoDiscount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-gray-600">
                <span>Delivery</span>
                <span>{actualDeliveryFee === 0 ? 'Free!' : `$${actualDeliveryFee.toFixed(2)}`}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Tax ({(taxRate * 100).toFixed(0)}%)</span>
                <span>${tax.toFixed(2)}</span>
              </div>
              <div className="border-t border-gray-200 pt-2 flex justify-between font-bold text-gray-900 text-lg">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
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
            <p className="text-xs text-gray-400 text-center">
              Demo: No real payment required
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
