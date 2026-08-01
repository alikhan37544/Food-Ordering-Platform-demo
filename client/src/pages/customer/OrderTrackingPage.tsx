import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import type { Order } from '../../types';
import * as ordersApi from '../../api/orders';
import * as reviewsApi from '../../api/reviews';
import { useToast } from '../../components/ui/Toast';
import { OrderTimeline } from '../../components/customer/OrderTimeline';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Spinner } from '../../components/ui/Spinner';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';

export function OrderTrackingPage() {
  const { businessSlug, id } = useParams<{ businessSlug: string; id: string }>();
  const { showToast } = useToast();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  const fetchOrder = async () => {
    if (!id) return;
    try {
      const res = await ordersApi.track(Number(id));
      if (res.success && res.data) setOrder(res.data);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchOrder().finally(() => setLoading(false));
    const interval = setInterval(fetchOrder, 10000);
    return () => clearInterval(interval);
  }, [id]);

  const handleReorder = async () => {
    if (!order) return;
    try {
      const res = await ordersApi.reorder(order.id);
      if (res.success && res.data) {
        showToast({ type: 'success', message: 'Order placed again! Redirecting...' });
        window.location.href = `/${businessSlug}/order/${res.data.id}`;
      }
    } catch {
      showToast({ type: 'error', message: 'Failed to reorder' });
    }
  };

  const handleSubmitReview = async () => {
    if (!order || rating === 0) return;
    try {
      const res = await reviewsApi.create(order.id, { rating, comment: comment || undefined });
      if (res.success) {
        setReviewSubmitted(true);
        showToast({ type: 'success', message: 'Thank you for your review!' });
      }
    } catch {
      showToast({ type: 'error', message: 'Failed to submit review' });
    }
  };

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  }

  if (!order) {
    return <div className="text-center py-20 text-gray-500">Order not found</div>;
  }

  const showReviewSection = order.status === 'completed' && !reviewSubmitted;

  return (
    <div className="space-y-6">
      <Link to={`/${businessSlug}/orders`} className="text-sm text-[--color-primary] hover:underline">
        ← My Orders
      </Link>

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Order #{order.id}</h1>
        <StatusBadge status={order.status} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Timeline */}
        <Card className="lg:col-span-2">
          <h2 className="font-semibold text-gray-900 mb-4">Order Status</h2>
          <OrderTimeline currentStatus={order.status} />
        </Card>

        {/* Details */}
        <div className="space-y-4">
          <Card>
            <h3 className="font-semibold text-gray-900 mb-3">Order Details</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Type</span>
                <span className="capitalize">{order.order_type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Subtotal</span>
                <span>${order.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Delivery Fee</span>
                <span>${order.delivery_fee.toFixed(2)}</span>
              </div>
              {order.discount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Discount</span>
                  <span>-${order.discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-gray-500">Tax</span>
                <span>${order.tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold pt-2 border-t">
                <span>Total</span>
                <span>${order.total.toFixed(2)}</span>
              </div>
            </div>
          </Card>

          <Card>
            <h3 className="font-semibold text-gray-900 mb-3">Items</h3>
            <div className="space-y-2">
              {order.items.map((item) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span>
                    {item.quantity}x {item.product_name}
                    {item.variant_name && ` (${item.variant_name})`}
                  </span>
                  <span className="font-medium">${(item.unit_price * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <Button variant="outline" onClick={handleReorder}>🔄 Order Again</Button>
      </div>

      {/* Review section */}
      {showReviewSection && (
        <Card>
          <h3 className="font-semibold text-gray-900 mb-3">Rate this Order</h3>
          <div className="space-y-3">
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  onClick={() => setRating(s)}
                  className={`text-2xl transition-colors ${
                    s <= rating ? 'text-yellow-400' : 'text-gray-300 hover:text-yellow-300'
                  }`}
                >
                  ★
                </button>
              ))}
            </div>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write a comment (optional)"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
              rows={3}
            />
            <Button variant="primary" onClick={handleSubmitReview} disabled={rating === 0}>
              Submit Review
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
