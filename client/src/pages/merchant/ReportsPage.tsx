import React, { useEffect, useState } from 'react';
import * as reportsApi from '../../api/reports';
import type { SalesReport, ProductReport, CustomerReport, VatReport, PaymentReport } from '../../api/reports';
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
  const [customers, setCustomers] = useState<CustomerReport | null>(null);
  const [vat, setVat] = useState<VatReport | null>(null);
  const [payments, setPayments] = useState<PaymentReport | null>(null);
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
          if (activeTab === 'customers') setCustomers(res.data as CustomerReport);
          if (activeTab === 'vat') setVat(res.data as VatReport);
          if (activeTab === 'payments') setPayments(res.data as PaymentReport);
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
            <StatCard title="Total Discounts" value={`£${sales.total_discounts.toFixed(2)}`} icon="🏷️" />
            <StatCard title="Total Tax" value={`£${sales.total_tax.toFixed(2)}`} icon="🧾" />
            <StatCard title="Delivery Fees" value={`£${sales.total_delivery_fees.toFixed(2)}`} icon="🚚" />
          </div>
          {sales.dataPoints.length > 0 && (
            <Card>
              <h3 className="font-semibold text-[var(--color-text-primary)] mb-4">Sales by Period</h3>
              <div className="space-y-2">
                {sales.dataPoints.map((d) => {
                  const maxRevenue = Math.max(...sales.dataPoints.map((x) => x.revenue), 1);
                  return (
                    <div key={d.period} className="flex items-center gap-3">
                      <span className="text-xs text-[var(--color-text-secondary)] w-24">{d.period}</span>
                      <div className="flex-1 h-6 bg-[var(--color-surface-alt)] rounded-[var(--radius-md)]">
                        <div
                          className="h-full bg-[var(--color-primary)] rounded-[var(--radius-md)]"
                          style={{ width: `${(d.revenue / maxRevenue) * 100}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium w-20 text-right">£{d.revenue.toFixed(2)}</span>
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
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Orders</th>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Qty Sold</th>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {products.map((p, i) => (
                <tr key={p.product_name || i}>
                  <td className="px-4 py-3 text-sm font-medium">{p.product_name}</td>
                  <td className="px-4 py-3 text-sm">{p.order_count}</td>
                  <td className="px-4 py-3 text-sm">{p.total_quantity}</td>
                  <td className="px-4 py-3 text-sm">£{p.total_revenue.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : activeTab === 'customers' && customers ? (
        <div className="space-y-6">
          {customers.newVsReturning.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {customers.newVsReturning.map((nv) => (
                <StatCard
                  key={nv.type}
                  title={nv.type === 'new' ? 'New Customers' : 'Returning Customers'}
                  value={nv.customer_count}
                  icon={nv.type === 'new' ? '🆕' : '🔄'}
                />
              ))}
            </div>
          )}
          {customers.topCustomers.length > 0 && (
            <div className="bg-[var(--color-surface-raised)] rounded-[var(--radius-lg)] border border-[var(--color-border)] overflow-hidden">
              <table className="w-full">
                <thead className="bg-[var(--color-surface-alt)]">
                  <tr>
                    <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Customer</th>
                    <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Email</th>
                    <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Orders</th>
                    <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Spent</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {customers.topCustomers.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-3 text-sm font-medium">{c.name}</td>
                      <td className="px-4 py-3 text-sm text-[var(--color-text-secondary)]">{c.email}</td>
                      <td className="px-4 py-3 text-sm">{c.order_count}</td>
                      <td className="px-4 py-3 text-sm">£{c.total_spend.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : activeTab === 'vat' && vat ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <StatCard title="Tax Collected" value={`£${vat.total_tax_collected.toFixed(2)}`} icon="🧾" />
            <StatCard title="Total Gross" value={`£${vat.total_gross.toFixed(2)}`} icon="💰" />
            <StatCard title="Total Subtotal" value={`£${vat.total_subtotal.toFixed(2)}`} icon="📦" />
            <StatCard title="Total Discounts" value={`£${vat.total_discounts.toFixed(2)}`} icon="🏷️" />
            <StatCard title="Delivery Fees" value={`£${vat.total_delivery_fees.toFixed(2)}`} icon="🚚" />
            <StatCard title="Taxable Orders" value={vat.taxable_orders} icon="📋" />
          </div>
        </div>
      ) : activeTab === 'payments' && payments ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <StatCard title="Orders with Promo" value={payments.promoUsage.orders_with_promo} icon="🏷️" />
            <StatCard title="Total Discount Amount" value={`£${payments.promoUsage.total_discount_amount.toFixed(2)}`} icon="💷" />
          </div>
          {payments.byType.length > 0 && (
            <div className="bg-[var(--color-surface-raised)] rounded-[var(--radius-lg)] border border-[var(--color-border)] overflow-hidden">
              <table className="w-full">
                <thead className="bg-[var(--color-surface-alt)]">
                  <tr>
                    <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Order Type</th>
                    <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Count</th>
                    <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {payments.byType.map((bt) => (
                    <tr key={bt.order_type}>
                      <td className="px-4 py-3 text-sm font-medium capitalize">{bt.order_type}</td>
                      <td className="px-4 py-3 text-sm">{bt.count}</td>
                      <td className="px-4 py-3 text-sm">£{bt.revenue.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <p className="text-sm text-[var(--color-text-secondary)] py-8 text-center">No data available for the selected period.</p>
      )}
    </div>
  );
}
