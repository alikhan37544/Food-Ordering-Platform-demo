import React, { useEffect, useState } from 'react';
import type { Order } from '../../types';
import * as ordersApi from '../../api/orders';
import * as reportsApi from '../../api/reports';
import { useBusiness } from '../../hooks/useBusiness';
import { StatCard } from '../../components/merchant/StatCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Card } from '../../components/ui/Card';
import { Spinner } from '../../components/ui/Spinner';
import { Link } from 'react-router-dom';

export function DashboardPage() {
  const { business } = useBusiness();
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [sales, setSales] = useState<{
    total_sales: number;
    order_count: number;
    average_order_value: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!business) return;
    setLoading(true);
    Promise.all([
      ordersApi.list({ limit: 5 }),
      reportsApi.getSales(),
    ])
      .then(([orderRes, salesRes]) => {
        if (orderRes.success && orderRes.data) setRecentOrders(orderRes.data);
        if (salesRes.success && salesRes.data) setSales(salesRes.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [business]);

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">Dashboard</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Today's Sales" value={`£${((sales?.total_sales ?? 0) * 0.15).toFixed(2)}`} icon="💰" />
        <StatCard title="Total Orders" value={sales?.order_count ?? 0} icon="📋" trend={{ value: '12% from last week', positive: true }} />
        <StatCard title="Avg Order Value" value={`£${(sales?.average_order_value ?? 0).toFixed(2)}`} icon="📊" />
        <StatCard title="Weekly Sales" value={`£${(sales?.total_sales ?? 0).toFixed(2)}`} icon="📈" trend={{ value: '8%', positive: true }} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-[var(--color-text-primary)]">Recent Orders</h3>
            <Link to="/merchant/orders" className="text-sm text-[var(--color-primary)] hover:underline">View All</Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="text-sm text-[var(--color-text-secondary)] py-4">No orders yet</p>
          ) : (
            <div className="space-y-3">
              {recentOrders.map((o) => (
                <div key={o.id} className="flex items-center justify-between py-2 border-b border-[var(--color-border)] last:border-0">
                  <div>
                    <p className="text-sm font-medium text-[var(--color-text-primary)]">Order #{o.id}</p>
                    <p className="text-xs text-[var(--color-text-secondary)]">£{o.total.toFixed(2)} · {new Date(o.created_at).toLocaleTimeString()}</p>
                  </div>
                  <StatusBadge status={o.status} />
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h3 className="font-semibold text-[var(--color-text-primary)] mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-3">
            <Link to="/merchant/menu" className="p-4 bg-[var(--color-surface-alt)] rounded-[var(--radius-md)] hover:bg-[var(--color-border)] text-center">
              <p className="text-2xl">🍽️</p>
              <p className="text-sm font-medium mt-1 text-[var(--color-text-primary)]">Manage Menu</p>
            </Link>
            <Link to="/merchant/discounts" className="p-4 bg-[var(--color-surface-alt)] rounded-[var(--radius-md)] hover:bg-[var(--color-border)] text-center">
              <p className="text-2xl">🏷️</p>
              <p className="text-sm font-medium mt-1 text-[var(--color-text-primary)]">Promos</p>
            </Link>
            <Link to="/merchant/settings" className="p-4 bg-[var(--color-surface-alt)] rounded-[var(--radius-md)] hover:bg-[var(--color-border)] text-center">
              <p className="text-2xl">⚙️</p>
              <p className="text-sm font-medium mt-1 text-[var(--color-text-primary)]">Settings</p>
            </Link>
            <Link to="/merchant/reports" className="p-4 bg-[var(--color-surface-alt)] rounded-[var(--radius-md)] hover:bg-[var(--color-border)] text-center">
              <p className="text-2xl">📈</p>
              <p className="text-sm font-medium mt-1 text-[var(--color-text-primary)]">Reports</p>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}