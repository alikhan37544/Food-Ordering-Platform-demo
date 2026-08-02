import React, { useState, useEffect } from 'react';
import type { Product, Category } from '../../types';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

interface MenuItemFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Partial<Product>) => Promise<void>;
  categories: Category[];
  initialData?: Partial<Product> | null;
}

export function MenuItemForm({
  isOpen,
  onClose,
  onSubmit,
  categories,
  initialData,
}: MenuItemFormProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [price, setPrice] = useState('');
  const [allergens, setAllergens] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setName(initialData.name ?? '');
      setDescription(initialData.description ?? '');
      setCategoryId(String(initialData.category_id ?? ''));
      setPrice('');
      setAllergens('');
    } else {
      setName('');
      setDescription('');
      setCategoryId('');
      setPrice('');
      setAllergens('');
    }
  }, [initialData, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await onSubmit({
        name,
        description,
        category_id: Number(categoryId),
        ...(price ? { base_price: Number(price) } : {}),
        ...(allergens ? { allergens: allergens } : {}),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialData ? 'Edit Product' : 'Add Product'}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="bg-[var(--color-error)]/10 text-[var(--color-error)] px-3 py-2 rounded-lg text-sm">{error}</div>
        )}
        <Input
          label="Product Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
        <div>
          <label className="block text-sm font-medium text-[var(--color-text-primary)] mb-1">Description</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-lg border border-[var(--color-border)] bg-white px-3 py-2 text-sm focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
            rows={3}
          />
        </div>
        <Select
          label="Category"
          options={categories.map((c) => ({ value: String(c.id), label: c.name }))}
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          placeholder="Select category"
          required
        />
        <Input
          label="Base Price (£)"
          type="number"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="9.99"
          step="0.01"
          min="0"
        />
        <Input
          label="Allergens (comma separated)"
          value={allergens}
          onChange={(e) => setAllergens(e.target.value)}
          placeholder="nuts, dairy, gluten"
        />
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={loading}>
            {initialData ? 'Update' : 'Create'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
