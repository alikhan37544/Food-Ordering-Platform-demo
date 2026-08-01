import React, { useEffect, useState } from 'react';
import * as reportsApi from '../../api/reports';
import { useAuth } from '../../hooks/useAuth';
import type { CustomerReport } from '../../api/reports';
import { Card } from '../../components/ui/Card';
import { SearchInput } from '../../components/ui/SearchInput';
import { Spinner } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';

export function CustomersPage() {
  const { businessId } = useAuth();
  const [customers, setCustomers] = useState<CustomerReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!businessId) return;
    reportsApi
      .getCustomers(businessId)
      .then((res) => {
        if (res.success && res.data) setCustomers(res.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [businessId]);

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
      <h1 className="text-2xl font-bold text-gray-900">Customers</h1>

      <SearchInput value={search} onChange={setSearch} placeholder="Search customers..." className="max-w-sm" />

      {filtered.length === 0 ? (
        <EmptyState icon="👥" title="No customers yet" description="Customer data will appear here after orders" />
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left text-xs font-medium text-gray-500 uppercase px-4 py-3">Customer</th>
                <th className="text-left text-xs font-medium text-gray-500 uppercase px-4 py-3">Total Orders</th>
                <th className="text-left text-xs font-medium text-gray-500 uppercase px-4 py-3">Total Spent</th>
                <th className="text-left text-xs font-medium text-gray-500 uppercase px-4 py-3 hidden sm:table-cell">Last Order</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((c) => (
                <tr key={c.user_id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <p className="text-sm font-medium text-gray-900">{c.user_name}</p>
                  </td>
                  <td className="px-4 py-3 text-sm">{c.total_orders}</td>
                  <td className="px-4 py-3 text-sm font-medium">${c.total_spent.toFixed(2)}</td>
                  <td className="px-4 py-3 text-sm text-gray-500 hidden sm:table-cell">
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
