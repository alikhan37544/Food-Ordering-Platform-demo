import React, { useEffect, useState } from 'react';
import type { Business } from '../../types';
import * as businessesApi from '../../api/businesses';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Spinner } from '../../components/ui/Spinner';

export function DeliveryPage() {
  const { businessId } = useAuth();
  const { showToast } = useToast();
  const [business, setBusiness] = useState<Business | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    delivery_radius_km: 5,
    delivery_fee: 3.99,
    free_delivery_threshold: 30,
    min_order_amount: 10,
    delivery_time_slots: ['9:00-12:00', '12:00-15:00', '15:00-18:00', '18:00-21:00'],
  });

  useEffect(() => {
    if (!businessId) return;
    businessesApi.getBySlug(String(businessId)).then((res) => {
      if (res.success && res.data) {
        setBusiness(res.data);
        setForm({
          delivery_radius_km: res.data.delivery_radius_km,
          delivery_fee: res.data.delivery_fee,
          free_delivery_threshold: res.data.free_delivery_threshold,
          min_order_amount: res.data.min_order_amount,
          delivery_time_slots: ['9:00-12:00', '12:00-15:00', '15:00-18:00', '18:00-21:00'],
        });
      }
      setLoading(false);
    }).catch(() => setLoading(false));
  }, [businessId]);

  const handleSave = async () => {
    if (!businessId || !business) return;
    setSaving(true);
    try {
      await businessesApi.update(business.id, form);
      showToast({ type: 'success', message: 'Delivery settings saved!' });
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
      <h1 className="text-2xl font-bold text-gray-900">Delivery Settings</h1>

      <Card>
        <div className="space-y-4">
          <Input
            label="Delivery Radius (km)"
            type="number"
            value={String(form.delivery_radius_km)}
            onChange={(e) => setForm({ ...form, delivery_radius_km: Number(e.target.value) })}
          />
          <Input
            label="Delivery Fee ($)"
            type="number"
            step="0.01"
            value={String(form.delivery_fee)}
            onChange={(e) => setForm({ ...form, delivery_fee: Number(e.target.value) })}
          />
          <Input
            label="Free Delivery Threshold ($)"
            type="number"
            step="0.01"
            value={String(form.free_delivery_threshold)}
            onChange={(e) => setForm({ ...form, free_delivery_threshold: Number(e.target.value) })}
          />
          <Input
            label="Minimum Order Amount ($)"
            type="number"
            step="0.01"
            value={String(form.min_order_amount)}
            onChange={(e) => setForm({ ...form, min_order_amount: Number(e.target.value) })}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Delivery Time Slots</label>
            <div className="space-y-2">
              {form.delivery_time_slots.map((slot, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <Input
                    value={slot}
                    onChange={(e) => {
                      const slots = [...form.delivery_time_slots];
                      slots[idx] = e.target.value;
                      setForm({ ...form, delivery_time_slots: slots });
                    }}
                    placeholder="HH:MM-HH:MM"
                  />
                  <Button variant="ghost" size="sm" onClick={() => {
                    setForm({ ...form, delivery_time_slots: form.delivery_time_slots.filter((_, i) => i !== idx) });
                  }}>✕</Button>
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={() => {
                setForm({ ...form, delivery_time_slots: [...form.delivery_time_slots, ''] });
              }}>+ Add Slot</Button>
            </div>
          </div>

          <Button variant="primary" onClick={handleSave} loading={saving}>Save Settings</Button>
        </div>
      </Card>
    </div>
  );
}
