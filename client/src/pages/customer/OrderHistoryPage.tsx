import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Order } from '../../types';
import * as ordersApi from '../../api/orders';
import { useBusiness } from '../../hooks/useBusiness';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Card } from '../../components/ui/Card';
import { Spinner } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';

export function OrderHistoryPage() {
  const { businessSlug } = useParams<{ businessSlug: string }>();
  const { business } = useBusiness();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!business) return;
    setLoading(true);
    ordersApi
      .list(business.id)
      .then((res) => {
        if (res.success && res.data) setOrders(res.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [business]);

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  }

  if (orders.length === 0) {
    return (
      <EmptyState
        icon="📋"
        title="No orders yet"
        description="Your order history will appear here"
        action={{
          label: 'Browse Menu',
          onClick: () => window.location.href = `/${businessSlug}/menu`,
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Order History</h1>
      <div className="space-y-3">
        {orders.map((order) => (
          <Link key={order.id} to={`/${businessSlug}/order/${order.id}`}>
            <Card hover className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div>
                  <p className="font-medium text-gray-900">Order #{order.id}</p>
                  <p className="text-sm text-gray-500">
                    {new Date(order.created_at).toLocaleDateString()} · {order.items.length} items · ${order.total.toFixed(2)}
                  </p>
                </div>
              </div>
              <StatusBadge status={order.status} />
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
