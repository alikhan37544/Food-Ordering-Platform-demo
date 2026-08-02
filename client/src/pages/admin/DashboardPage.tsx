import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as adminApi from '../../api/admin';
import { StatCard } from '../../components/merchant/StatCard';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Spinner } from '../../components/ui/Spinner';

export function AdminDashboardPage() {
  const [data, setData] = useState<{
    total_businesses: number;
    total_orders: number;
    total_revenue: number;
    active_users: number;
    orders_today: number;
    recent_businesses: { id: number; name: string; slug: string; is_active: boolean; created_at: string }[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.getDashboard().then((res) => {
      if (res.success && res.data) setData(res.data);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">Platform Overview</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard title="Total Businesses" value={data?.total_businesses ?? 0} icon="🏢" />
        <StatCard title="Total Orders" value={data?.total_orders ?? 0} icon="📋" />
        <StatCard title="Total Revenue" value={`£${(Number(data?.total_revenue) || 0).toFixed(2)}`} icon="💰" />
        <StatCard title="Active Users" value={data?.active_users ?? 0} icon="👥" />
        <StatCard title="Orders Today" value={data?.orders_today ?? 0} icon="📦" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-[var(--color-text-primary)]">Recent Businesses</h3>
            <Link to="/admin/businesses" className="text-sm text-[var(--color-primary)] hover:underline">View All</Link>
          </div>
          {data?.recent_businesses && data.recent_businesses.length > 0 ? (
            <div className="space-y-2">
              {data.recent_businesses.map((b) => (
                <div key={b.id} className="flex items-center justify-between py-2 border-b border-[var(--color-border)] last:border-0">
                  <div>
                    <p className="text-sm font-medium text-[var(--color-text-primary)]">{b.name}</p>
                    <p className="text-xs text-[var(--color-text-secondary)]">{b.slug} · {new Date(b.created_at).toLocaleDateString()}</p>
                  </div>
                  <Badge variant={b.is_active ? 'success' : 'danger'} dot>{b.is_active ? 'Active' : 'Suspended'}</Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--color-text-secondary)] py-4">No businesses yet</p>
          )}
        </Card>

        <Card>
          <h3 className="font-semibold text-[var(--color-text-primary)] mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-3">
            <Link to="/admin/businesses" className="p-4 bg-[var(--color-surface-alt)] rounded-[var(--radius-md)] hover:bg-[var(--color-border)] text-center">
              <p className="text-2xl">🏢</p>
              <p className="text-sm font-medium mt-1 text-[var(--color-text-primary)]">Businesses</p>
            </Link>
            <Link to="/admin/users" className="p-4 bg-[var(--color-surface-alt)] rounded-[var(--radius-md)] hover:bg-[var(--color-border)] text-center">
              <p className="text-2xl">👥</p>
              <p className="text-sm font-medium mt-1 text-[var(--color-text-primary)]">Users</p>
            </Link>
            <Link to="/admin/audit-logs" className="p-4 bg-[var(--color-surface-alt)] rounded-[var(--radius-md)] hover:bg-[var(--color-border)] text-center">
              <p className="text-2xl">📝</p>
              <p className="text-sm font-medium mt-1 text-[var(--color-text-primary)]">Audit Logs</p>
            </Link>
            <Link to="/admin/settings" className="p-4 bg-[var(--color-surface-alt)] rounded-[var(--radius-md)] hover:bg-[var(--color-border)] text-center">
              <p className="text-2xl">⚙️</p>
              <p className="text-sm font-medium mt-1 text-[var(--color-text-primary)]">Settings</p>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}