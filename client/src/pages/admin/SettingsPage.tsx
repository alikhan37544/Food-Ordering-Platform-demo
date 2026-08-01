import React, { useState } from 'react';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';

export function AdminSettingsPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState({
    platform_name: 'Food Ordering Platform',
    support_email: 'support@foodordering.com',
    default_currency: 'USD',
  });
  const [saving, setSaving] = useState(false);

  const handleSave = () => {
    setSaving(true);
    setTimeout(() => {
      setSaving(false);
      showToast({ type: 'success', message: 'Settings saved!' });
    }, 500);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900">Platform Settings</h1>
      <Card>
        <div className="space-y-4">
          <Input label="Platform Name" value={form.platform_name} onChange={(e) => setForm({ ...form, platform_name: e.target.value })} />
          <Input label="Support Email" type="email" value={form.support_email} onChange={(e) => setForm({ ...form, support_email: e.target.value })} />
          <Input label="Default Currency" value={form.default_currency} onChange={(e) => setForm({ ...form, default_currency: e.target.value })} />
          <Button variant="primary" onClick={handleSave} loading={saving} style={{ backgroundColor: '#4f46e5' }}>Save Settings</Button>
        </div>
      </Card>
    </div>
  );
}
