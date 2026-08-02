import React, { useEffect, useState } from 'react';
import * as reportsApi from '../../api/reports';
import type { SalesReport, ProductReport, CustomerReport, VatReport } from '../../api/reports';
import { useBusiness } from '../../hooks/useBusiness';
import { Tabs } from '../../components/ui/Tabs';
import { Card } from '../../components/ui/Card';
import { Spinner } from '../../components/ui/Spinner';
import { StatCard } from '../../components/merchant/StatCard';
import { Input } from '../../components/ui/Input';

export function ReportsPage() {
  const { business } = useBusiness();
  const [activeTab, setActiveTab] = useState('sales');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sales, setSales] = useState<SalesReport | null>(null);
  const [products, setProducts] = useState<ProductReport[]>([]);
  const [customers, setCustomers] = useState<CustomerReport[]>([]);
  const [vat, setVat] = useState<VatReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!business) return;
    setLoading(true);
    const params = { from: from || undefined, to: to || undefined };

    const fetcher =
      activeTab === 'sales'
        ? reportsApi.getSales(params)
        : activeTab === 'products'
        ? reportsApi.getProducts(params)
        : activeTab === 'customers'
        ? reportsApi.getCustomers(params)
        : activeTab === 'vat'
        ? reportsApi.getVat(params)
        : reportsApi.getPayments(params);

    fetcher
      .then((res) => {
        if (res.success && res.data) {
          if (activeTab === 'sales') setSales(res.data as SalesReport);
          if (activeTab === 'products') setProducts(res.data as ProductReport[]);
          if (activeTab === 'customers') setCustomers(res.data as CustomerReport[]);
          if (activeTab === 'vat') setVat(res.data as VatReport);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [business, activeTab, from, to]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">Reports</h1>

      <div className="flex flex-col sm:flex-row gap-3">
        <Input label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="sm:w-48" />
        <Input label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} className="sm:w-48" />
      </div>

      <Tabs
        tabs={[
          { key: 'sales', label: 'Sales' },
          { key: 'products', label: 'Products' },
          { key: 'customers', label: 'Customers' },
          { key: 'vat', label: 'VAT' },
          { key: 'payments', label: 'Payments' },
        ]}
        activeKey={activeTab}
        onChange={setActiveTab}
      />

      {loading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : activeTab === 'sales' && sales ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard title="Total Sales" value={`£${sales.total_sales.toFixed(2)}`} icon="💰" />
            <StatCard title="Total Orders" value={sales.order_count} icon="📋" />
            <StatCard title="Avg Order Value" value={`£${sales.average_order_value.toFixed(2)}`} icon="📊" />
          </div>
          {sales.by_date.length > 0 && (
            <Card>
              <h3 className="font-semibold text-[var(--color-text-primary)] mb-4">Daily Sales</h3>
              <div className="space-y-2">
                {sales.by_date.map((d) => {
                  const maxTotal = Math.max(...sales.by_date.map((x) => x.total), 1);
                  return (
                    <div key={d.date} className="flex items-center gap-3">
                      <span className="text-xs text-[var(--color-text-secondary)] w-24">{d.date}</span>
                      <div className="flex-1 h-6 bg-[var(--color-surface-alt)] rounded-[var(--radius-md)]">
                        <div
                          className="h-full bg-[var(--color-primary)] rounded-[var(--radius-md)]"
                          style={{ width: `${(d.total / maxTotal) * 100}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium w-20 text-right">£{d.total.toFixed(2)}</span>
                    </div>
                  );
                })}
              </div>
            </Card>
          )}
        </div>
      ) : activeTab === 'products' && products.length > 0 ? (
        <div className="bg-[var(--color-surface-raised)] rounded-[var(--radius-lg)] border border-[var(--color-border)] overflow-hidden">
          <table className="w-full">
            <thead className="bg-[var(--color-surface-alt)]">
              <tr>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Product</th>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Sold</th>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {products.map((p) => (
                <tr key={p.product_id}>
                  <td className="px-4 py-3 text-sm font-medium">{p.product_name}</td>
                  <td className="px-4 py-3 text-sm">{p.quantity_sold}</td>
                  <td className="px-4 py-3 text-sm">£{p.revenue.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : activeTab === 'customers' && customers.length > 0 ? (
        <div className="bg-[var(--color-surface-raised)] rounded-[var(--radius-lg)] border border-[var(--color-border)] overflow-hidden">
          <table className="w-full">
            <thead className="bg-[var(--color-surface-alt)]">
              <tr>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Customer</th>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Orders</th>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Spent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {customers.map((c) => (
                <tr key={c.user_id}>
                  <td className="px-4 py-3 text-sm font-medium">{c.user_name}</td>
                  <td className="px-4 py-3 text-sm">{c.total_orders}</td>
                  <td className="px-4 py-3 text-sm">£{c.total_spent.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : activeTab === 'vat' && vat ? (
        <div className="space-y-4">
          <StatCard title="Total Tax Collected" value={`£${vat.total_tax.toFixed(2)}`} icon="🧾" />
          {vat.by_month.map((m) => {
            const maxTax = Math.max(...vat.by_month.map((x) => x.tax), 1);
            return (
              <div key={m.month} className="flex items-center gap-3">
                <span className="text-xs text-[var(--color-text-secondary)] w-24">{m.month}</span>
                <div className="flex-1 h-6 bg-[var(--color-surface-alt)] rounded-[var(--radius-md)]">
                  <div className="h-full bg-[var(--color-secondary)] rounded-[var(--radius-md)]" style={{ width: `${(m.tax / maxTax) * 100}%` }} />
                </div>
                <span className="text-sm font-medium w-20 text-right">£{m.tax.toFixed(2)}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-sm text-[var(--color-text-secondary)] py-8 text-center">No data available for the selected period.</p>
      )}
    </div>
  );
}