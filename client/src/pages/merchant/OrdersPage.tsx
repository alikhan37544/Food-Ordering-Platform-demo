import React, { useEffect, useState } from 'react';
import type { Order, OrderStatus } from '../../types';
import * as ordersApi from '../../api/orders';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../components/ui/Toast';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { OrderStatusActions } from '../../components/merchant/OrderStatusActions';
import { Card } from '../../components/ui/Card';
import { Spinner } from '../../components/ui/Spinner';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';
import { Badge } from '../../components/ui/Badge';

const STATUS_FILTERS: { key: string; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready' },
  { key: 'out_for_delivery', label: 'Out for Delivery' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

export function OrdersPage() {
  const { businessId } = useAuth();
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const fetchOrders = async () => {
    if (!businessId) return;
    try {
      const params: Record<string, unknown> = { limit: 50 };
      if (statusFilter !== 'all') params.status = statusFilter;
      const res = await ordersApi.list(businessId, params);
      if (res.success && res.data) setOrders(res.data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchOrders();
    const interval = setInterval(fetchOrders, 15000);
    return () => clearInterval(interval);
  }, [businessId, statusFilter]);

  const handleUpdateStatus = async (id: number, newStatus: OrderStatus) => {
    if (!businessId) return;
    setUpdatingId(id);
    try {
      await ordersApi.updateStatus(businessId, id, newStatus);
      showToast({ type: 'success', message: `Order ${newStatus.replace(/_/g, ' ')}` });
      fetchOrders();
    } catch {
      showToast({ type: 'error', message: 'Failed to update order status' });
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  }

  const pendingCount = orders.filter((o) => o.status === 'pending').length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">
          Orders
          {pendingCount > 0 && (
            <Badge variant="warning" className="ml-2">{pendingCount} new</Badge>
          )}
        </h1>
      </div>

      {/* Status filter tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setStatusFilter(f.key)}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              statusFilter === f.key
                ? 'bg-[--color-primary] text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {orders.length === 0 ? (
        <EmptyState icon="📋" title="No orders" description="No orders match the current filter" />
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <Card key={order.id}>
              <div>
                <div
                  className="flex items-center justify-between cursor-pointer"
                  onClick={() => setExpandedId(expandedId === order.id ? null : order.id)}
                >
                  <div className="flex items-center gap-4">
                    <div>
                      <p className="font-medium text-gray-900">Order #{order.id}</p>
                      <p className="text-sm text-gray-500">
                        {order.guest_name ?? 'Customer'} · {order.items.length} items · ${order.total.toFixed(2)}
                      </p>
                      <p className="text-xs text-gray-400">
                        {new Date(order.created_at).toLocaleString()} · {order.order_type}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={order.status} />
                    <span className="text-gray-400 text-sm">{expandedId === order.id ? '▲' : '▼'}</span>
                  </div>
                </div>

                {expandedId === order.id && (
                  <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
                    <div>
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Items</h4>
                      {order.items.map((item) => (
                        <div key={item.id} className="flex justify-between text-sm py-1">
                          <span>{item.quantity}x {item.product_name}</span>
                          <span>${(item.unit_price * item.quantity).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                    {order.notes && (
                      <p className="text-sm text-gray-500">📝 Note: {order.notes}</p>
                    )}
                    {order.delivery_address && (
                      <p className="text-sm text-gray-500">📍 {JSON.stringify(order.delivery_address)}</p>
                    )}
                    <OrderStatusActions
                      currentStatus={order.status}
                      onUpdateStatus={(s) => handleUpdateStatus(order.id, s)}
                      loading={updatingId === order.id}
                    />
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
