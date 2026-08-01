import React, { useEffect, useState } from 'react';
import type { Business } from '../../types';
import * as businessesApi from '../../api/businesses';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Spinner } from '../../components/ui/Spinner';

export function SettingsPage() {
  const { businessId } = useAuth();
  const { showToast } = useToast();
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '', email: '', phone: '', address: '',
    logo_url: '', primary_color: '#2563eb', secondary_color: '#1e40af',
    tax_rate: 0, is_closed: false, closure_message: '',
  });

  useEffect(() => {
    if (!businessId) return;
    businessesApi.getBySlug(String(businessId))
      .then((res) => {
        if (res.success && res.data) {
          setBusiness(res.data);
          setForm({
            name: res.data.name,
            email: res.data.email ?? '',
            phone: res.data.phone ?? '',
            address: res.data.address ?? '',
            logo_url: res.data.logo_url ?? '',
            primary_color: res.data.primary_color,
            secondary_color: res.data.secondary_color,
            tax_rate: res.data.tax_rate,
            is_closed: !res.data.is_active,
            closure_message: '',
          });
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [businessId]);

  const handleSave = async () => {
    if (!business || !businessId) return;
    setSaving(true);
    try {
      await businessesApi.update(business.id, {
        ...form,
        is_active: !form.is_closed,
      });
      showToast({ type: 'success', message: 'Settings saved!' });
    } catch {
      showToast({ type: 'error', message: 'Failed to save settings' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900">Business Settings</h1>

      <Card>
        <h3 className="font-semibold text-gray-900 mb-4">General Info</h3>
        <div className="space-y-4">
          <Input label="Business Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        </div>
      </Card>

      <Card>
        <h3 className="font-semibold text-gray-900 mb-4">Branding</h3>
        <div className="space-y-4">
          <Input label="Logo URL" value={form.logo_url} onChange={(e) => setForm({ ...form, logo_url: e.target.value })} placeholder="https://..." />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Primary Color</label>
              <div className="flex gap-2 items-center">
                <input type="color" value={form.primary_color} onChange={(e) => setForm({ ...form, primary_color: e.target.value })} className="w-10 h-10 rounded border cursor-pointer" />
                <Input value={form.primary_color} onChange={(e) => setForm({ ...form, primary_color: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Secondary Color</label>
              <div className="flex gap-2 items-center">
                <input type="color" value={form.secondary_color} onChange={(e) => setForm({ ...form, secondary_color: e.target.value })} className="w-10 h-10 rounded border cursor-pointer" />
                <Input value={form.secondary_color} onChange={(e) => setForm({ ...form, secondary_color: e.target.value })} />
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <h3 className="font-semibold text-gray-900 mb-4">Operations</h3>
        <div className="space-y-4">
          <Input label="Tax Rate" type="number" step="0.01" value={String(form.tax_rate)} onChange={(e) => setForm({ ...form, tax_rate: Number(e.target.value) })} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.is_closed} onChange={(e) => setForm({ ...form, is_closed: e.target.checked })} className="rounded" />
            Temporarily close
          </label>
          {form.is_closed && (
            <Input label="Closure Message" value={form.closure_message} onChange={(e) => setForm({ ...form, closure_message: e.target.value })} placeholder="We'll be back soon!" />
          )}
        </div>
      </Card>

      <Button variant="primary" onClick={handleSave} loading={saving} className="w-full">Save Settings</Button>
    </div>
  );
}
