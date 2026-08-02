import React, { useEffect, useState } from 'react';
import * as businessesApi from '../../api/businesses';
import { useBusiness } from '../../hooks/useBusiness';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Spinner } from '../../components/ui/Spinner';

export function SettingsPage() {
  const { business, reload } = useBusiness();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '', email: '', phone: '', address: '',
    logo_url: '', primary_color: '#E07B39', secondary_color: '#2D1B0E',
    tax_rate: 0, is_closed: false, closure_message: '',
  });

  useEffect(() => {
    if (!business) return;
    setForm({
      name: business.name,
      email: business.email ?? '',
      phone: business.phone ?? '',
      address: business.address ?? '',
      logo_url: business.logo_url ?? '',
      primary_color: business.primary_color,
      secondary_color: business.secondary_color,
      tax_rate: business.tax_rate,
      is_closed: !business.is_active,
      closure_message: business.closure_message ?? '',
    });
    setLoading(false);
  }, [business]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await businessesApi.update({
        ...form,
        is_active: !form.is_closed,
      } as never);
      await reload();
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
      <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">Business Settings</h1>

      <Card>
        <h3 className="font-semibold text-[var(--color-text-primary)] mb-4">General Info</h3>
        <div className="space-y-4">
          <Input label="Business Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        </div>
      </Card>

      <Card>
        <h3 className="font-semibold text-[var(--color-text-primary)] mb-4">Branding</h3>
        <div className="space-y-4">
          <Input label="Logo URL" value={form.logo_url} onChange={(e) => setForm({ ...form, logo_url: e.target.value })} placeholder="https://..." />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Primary Color</label>
              <div className="flex gap-2 items-center">
                <input type="color" value={form.primary_color} onChange={(e) => setForm({ ...form, primary_color: e.target.value })} className="w-10 h-10 rounded border cursor-pointer" />
                <Input value={form.primary_color} onChange={(e) => setForm({ ...form, primary_color: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">Secondary Color</label>
              <div className="flex gap-2 items-center">
                <input type="color" value={form.secondary_color} onChange={(e) => setForm({ ...form, secondary_color: e.target.value })} className="w-10 h-10 rounded border cursor-pointer" />
                <Input value={form.secondary_color} onChange={(e) => setForm({ ...form, secondary_color: e.target.value })} />
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Card>
        <h3 className="font-semibold text-[var(--color-text-primary)] mb-4">Operations</h3>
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