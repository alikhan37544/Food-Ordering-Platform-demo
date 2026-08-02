import React, { useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import * as reportsApi from '../../api/reports';
import { useBusiness } from '../../hooks/useBusiness';
import type { CustomerReport } from '../../api/reports';
import { SearchInput } from '../../components/ui/SearchInput';
import { Spinner } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';

export function CustomersPage() {
  const { business } = useBusiness();
  const [customers, setCustomers] = useState<CustomerReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!business) return;
    reportsApi
      .getCustomers()
      .then((res) => {
        if (res.success && res.data) setCustomers(res.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [business]);

  const filtered = customers.filter((c) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return c.user_name.toLowerCase().includes(q);
  });

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">Customers</h1>

      <SearchInput value={search} onChange={setSearch} placeholder="Search customers..." className="max-w-sm" />

      {filtered.length === 0 ? (
        <EmptyState icon={<Users className="w-12 h-12" strokeWidth={1.5} />} title="No customers yet" description="Customer data will appear here after orders" />
      ) : (
        <div className="bg-[var(--color-surface-raised)] rounded-[var(--radius-lg)] border border-[var(--color-border)] overflow-hidden">
          <table className="w-full">
            <thead className="bg-[var(--color-surface-alt)]">
              <tr>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Customer</th>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Total Orders</th>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Total Spent</th>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3 hidden sm:table-cell">Last Order</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {filtered.map((c) => (
                <tr key={c.user_id} className="hover:bg-[var(--color-surface-alt)]">
                  <td className="px-4 py-3">
                    <p className="text-sm font-medium text-[var(--color-text-primary)]">{c.user_name}</p>
                  </td>
                  <td className="px-4 py-3 text-sm">{c.total_orders}</td>
                  <td className="px-4 py-3 text-sm font-medium">£{c.total_spent.toFixed(2)}</td>
                  <td className="px-4 py-3 text-sm text-[var(--color-text-secondary)] hidden sm:table-cell">
                    {new Date(c.last_order_date).toLocaleDateString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}