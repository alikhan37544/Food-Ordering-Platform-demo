import React, { useEffect, useState } from 'react';
import { Tag } from 'lucide-react';
import type { PromoCode } from '../../types';
import * as promosApi from '../../api/promos';
import { useBusiness } from '../../hooks/useBusiness';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Spinner } from '../../components/ui/Spinner';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';

export function DiscountsPage() {
  const { business } = useBusiness();
  const { showToast } = useToast();
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [form, setForm] = useState({
    code: '', discount_type: 'percentage', discount_value: '', min_order_amount: '',
    max_uses: '', is_first_order_only: false, starts_at: '', expires_at: '',
  });
  const [formLoading, setFormLoading] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const loadPromos = async () => {
    if (!business) return;
    setLoading(true);
    try {
      const res = await promosApi.list();
      if (res.success && res.data) setPromos(res.data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadPromos(); }, [business]);

  const handleSubmit = async () => {
    if (!form.code.trim()) return;
    setFormLoading(true);
    try {
      const data = {
        code: form.code.trim().toUpperCase(),
        discount_type: form.discount_type as 'percentage' | 'fixed',
        discount_value: Number(form.discount_value),
        min_order_amount: Number(form.min_order_amount) || 0,
        max_uses: form.max_uses ? Number(form.max_uses) : null,
        is_first_order_only: form.is_first_order_only,
        starts_at: form.starts_at || null,
        expires_at: form.expires_at || null,
      };

      if (editingId) {
        await promosApi.update(editingId, data);
        showToast({ type: 'success', message: 'Promo updated!' });
      } else {
        await promosApi.create(data);
        showToast({ type: 'success', message: 'Promo created!' });
      }
      setShowForm(false);
      resetForm();
      loadPromos();
    } catch {
      showToast({ type: 'error', message: 'Failed to save promo' });
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await promosApi.remove(deleteId);
    showToast({ type: 'success', message: 'Promo deleted' });
    setDeleteId(null);
    loadPromos();
  };

  const resetForm = () => {
    setForm({ code: '', discount_type: 'percentage', discount_value: '', min_order_amount: '', max_uses: '', is_first_order_only: false, starts_at: '', expires_at: '' });
    setEditingId(null);
  };

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">Discounts & Promos</h1>
        <Button
          variant="primary"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
        >
          + Create Promo
        </Button>
      </div>

      {promos.length === 0 ? (
        <EmptyState icon={<Tag className="w-12 h-12" strokeWidth={1.5} />} title="No promo codes" description="Create discount codes for your customers" />
      ) : (
        <div className="bg-[var(--color-surface-raised)] rounded-[var(--radius-lg)] border border-[var(--color-border)] overflow-hidden">
          <table className="w-full">
            <thead className="bg-[var(--color-surface-alt)]">
              <tr>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Code</th>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Type</th>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Value</th>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3 hidden sm:table-cell">Usage</th>
                <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Status</th>
                <th className="text-right text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {promos.map((p) => (
                <tr key={p.id} className="hover:bg-[var(--color-surface-alt)]">
                  <td className="px-4 py-3 font-mono text-sm font-medium">{p.code}</td>
                  <td className="px-4 py-3 text-sm capitalize">{p.discount_type}</td>
                  <td className="px-4 py-3 text-sm">
                    {p.discount_type === 'percentage' ? `${p.discount_value}%` : `£${p.discount_value.toFixed(2)}`}
                  </td>
                  <td className="px-4 py-3 text-sm hidden sm:table-cell">{p.current_uses}/{p.max_uses ?? '∞'}</td>
                  <td className="px-4 py-3">
                    <Badge variant={p.is_active ? 'success' : 'danger'} dot>
                      {p.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="ghost" size="sm" onClick={() => { setEditingId(p.id); setForm({ code: p.code, discount_type: p.discount_type, discount_value: String(p.discount_value), min_order_amount: String(p.min_order_amount), max_uses: p.max_uses ? String(p.max_uses) : '', is_first_order_only: p.is_first_order_only, starts_at: p.starts_at ?? '', expires_at: p.expires_at ?? '' }); setShowForm(true); }}>✏️</Button>
                    <Button variant="ghost" size="sm" onClick={() => setDeleteId(p.id)}>🗑️</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editingId ? 'Edit Promo' : 'Create Promo Code'} size="lg">
        <div className="space-y-4">
          <Input label="Code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="SUMMER20" required />
          <Select
            label="Discount Type"
            options={[{ value: 'percentage', label: 'Percentage' }, { value: 'fixed', label: 'Fixed Amount' }]}
            value={form.discount_type}
            onChange={(e) => setForm({ ...form, discount_type: e.target.value })}
          />
          <Input label="Discount Value" type="number" value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: e.target.value })} step="0.01" />
          <Input label="Min Order Amount (£)" type="number" value={form.min_order_amount} onChange={(e) => setForm({ ...form, min_order_amount: e.target.value })} />
          <Input label="Max Uses" type="number" value={form.max_uses} onChange={(e) => setForm({ ...form, max_uses: e.target.value })} placeholder="Leave blank for unlimited" />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.is_first_order_only} onChange={(e) => setForm({ ...form, is_first_order_only: e.target.checked })} className="rounded" />
            First order only
          </label>
          <Input label="Starts At" type="datetime-local" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} />
          <Input label="Expires At" type="datetime-local" value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} />
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
            <Button variant="primary" onClick={handleSubmit} loading={formLoading}>{editingId ? 'Update' : 'Create'}</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog isOpen={deleteId !== null} onClose={() => setDeleteId(null)} onConfirm={handleDelete} title="Delete Promo" message="Are you sure you want to delete this promo code?" variant="danger" confirmLabel="Delete" />
    </div>
  );
}