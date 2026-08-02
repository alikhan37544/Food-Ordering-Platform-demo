import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import type { Business } from '../../types';
import * as adminApi from '../../api/admin';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Spinner } from '../../components/ui/Spinner';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';

export function BusinessesPage() {
  const { showToast } = useToast();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', address: '', slug: '' });
  const [creating, setCreating] = useState(false);
  const [suspendId, setSuspendId] = useState<number | null>(null);

  const load = async () => {
    const res = await adminApi.getBusinesses();
    if (res.success && res.data) setBusinesses(res.data);
  };

  useEffect(() => {
    load().catch(() => {}).finally(() => setLoading(false));
  }, []);

  const handleCreate = async () => {
    if (!form.name.trim()) return;
    setCreating(true);
    try {
      const data = {
        name: form.name,
        email: form.email || undefined,
        phone: form.phone || undefined,
        address: form.address || undefined,
        slug: form.slug || form.name.toLowerCase().replace(/\s+/g, '-'),
      };
      await adminApi.createBusiness(data);
      showToast({ type: 'success', message: 'Business created!' });
      setShowCreate(false);
      setForm({ name: '', email: '', phone: '', address: '', slug: '' });
      await load();
    } catch {
      showToast({ type: 'error', message: 'Failed to create business' });
    } finally {
      setCreating(false);
    }
  };

  const handleSuspend = async (id: number, currentActive: boolean) => {
    try {
      if (currentActive) {
        await adminApi.suspendBusiness(id);
      } else {
        await adminApi.reactivateBusiness(id);
      }
      showToast({ type: 'success', message: `Business ${currentActive ? 'suspended' : 'reactivated'}!` });
      await load();
    } catch {
      showToast({ type: 'error', message: 'Failed to update business status' });
    }
    setSuspendId(null);
  };

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">Businesses</h1>
        <Button variant="primary" onClick={() => setShowCreate(true)}>+ Create Business</Button>
      </div>

      {businesses.length === 0 ? (
        <EmptyState icon={<Building2 className="w-12 h-12" strokeWidth={1.5} />} title="No businesses yet" description="Create your first business to get started" />
      ) : (
        <div className="bg-[var(--color-surface-raised)] rounded-[var(--radius-lg)] border border-[var(--color-border)] overflow-hidden">
          <table className="w-full">
            <thead className="bg-[var(--color-surface-alt)]">
              <tr>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Name</th>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3 hidden md:table-cell">Slug</th>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Status</th>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3 hidden sm:table-cell">Created</th>
                <th className="text-right text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {businesses.map((b) => (
                <tr key={b.id} className="hover:bg-[var(--color-surface-alt)]">
                  <td className="px-4 py-3">
                    <p className="text-sm font-medium text-[var(--color-text-primary)]">{b.name}</p>
                    <p className="text-xs text-[var(--color-text-secondary)]">{b.email}</p>
                  </td>
                  <td className="px-4 py-3 text-sm text-[var(--color-text-secondary)] hidden md:table-cell">{b.slug}</td>
                  <td className="px-4 py-3">
                    <Badge variant={b.is_active ? 'success' : 'danger'} dot>{b.is_active ? 'Active' : 'Suspended'}</Badge>
                  </td>
                  <td className="px-4 py-3 text-sm text-[var(--color-text-secondary)] hidden sm:table-cell">{new Date(b.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <Link to={`/admin/businesses/${b.id}`}>
                        <Button variant="ghost" size="sm">✏️</Button>
                      </Link>
                      <Button variant="ghost" size="sm" onClick={() => setSuspendId(b.id)}>
                        {b.is_active ? '⏸️' : '▶️'}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create Business">
        <div className="space-y-3">
          <Input label="Business Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Input label="Slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto-generated if empty" />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Input label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Input label="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <Button variant="primary" className="w-full" onClick={handleCreate} loading={creating}>Create</Button>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={suspendId !== null}
        onClose={() => setSuspendId(null)}
        onConfirm={() => {
          const b = businesses.find((x) => x.id === suspendId);
          if (b) handleSuspend(b.id, b.is_active);
        }}
        title={(() => { const b = businesses.find((x) => x.id === suspendId); return b?.is_active ? 'Suspend Business' : 'Reactivate Business'; })()}
        message="Are you sure you want to change this business's status?"
        variant="warning"
      />
    </div>
  );
}