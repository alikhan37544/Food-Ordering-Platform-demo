import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import type { Business } from '../../types';
import * as adminApi from '../../api/admin';
import * as businessesApi from '../../api/businesses';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Spinner } from '../../components/ui/Spinner';

export function BusinessDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '', email: '', phone: '', address: '',
    logo_url: '', primary_color: '#E07B39', secondary_color: '#2D1B0E',
  });

  useEffect(() => {
    if (!id) return;
    adminApi.getBusiness(Number(id)).then((res) => {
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
        });
      }
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [id]);

  const handleSave = async () => {
    if (!business || !id) return;
    setSaving(true);
    try {
      await businessesApi.update({
        name: form.name,
        email: form.email,
        phone: form.phone,
        address: form.address,
      } as never);
      await adminApi.updateWhiteLabel(business.id, {
        logo_url: form.logo_url,
        primary_color: form.primary_color,
        secondary_color: form.secondary_color,
      } as never);
      showToast({ type: 'success', message: 'Business updated!' });
    } catch {
      showToast({ type: 'error', message: 'Failed to save' });
    } finally {
      setSaving(false);
    }
  };

  const handleSuspend = async () => {
    if (!business) return;
    try {
      if (business.is_active) {
        await adminApi.suspendBusiness(business.id);
      } else {
        await adminApi.reactivateBusiness(business.id);
      }
      setBusiness({ ...business, is_active: !business.is_active });
      showToast({ type: 'success', message: `Business ${business.is_active ? 'suspended' : 'reactivated'}!` });
    } catch {
      showToast({ type: 'error', message: 'Failed to update status' });
    }
  };

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  }

  if (!business) {
    return <div className="text-center py-20 text-[var(--color-text-secondary)]">Business not found</div>;
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <Link to="/admin/businesses" className="inline-flex items-center gap-1 text-sm text-[var(--color-primary)] hover:underline">
        <ArrowLeft className="w-4 h-4" /> Back to Businesses
      </Link>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">{business.name}</h1>
        <Badge variant={business.is_active ? 'success' : 'danger'} dot>
          {business.is_active ? 'Active' : 'Suspended'}
        </Badge>
      </div>

      <Card>
        <h3 className="font-semibold text-[var(--color-text-primary)] mb-4">Business Info</h3>
        <div className="space-y-4">
          <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Input label="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        </div>
      </Card>

      <Card>
        <h3 className="font-semibold text-[var(--color-text-primary)] mb-4">White-label</h3>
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

      <div className="flex gap-3">
        <Button variant="primary" onClick={handleSave} loading={saving}>Save Changes</Button>
        <Button variant={business.is_active ? 'danger' : 'primary'} onClick={handleSuspend}>
          {business.is_active ? 'Suspend Business' : 'Reactivate Business'}
        </Button>
      </div>
    </div>
  );
}