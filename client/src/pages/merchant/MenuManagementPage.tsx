import React, { useEffect, useState } from 'react';
import { UtensilsCrossed, FolderOpen } from 'lucide-react';
import type { Product, Category } from '../../types';
import * as productsApi from '../../api/products';
import * as categoriesApi from '../../api/categories';
import { useBusiness } from '../../hooks/useBusiness';
import { useToast } from '../../components/ui/Toast';
import { Tabs } from '../../components/ui/Tabs';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Spinner } from '../../components/ui/Spinner';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { SearchInput } from '../../components/ui/SearchInput';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { MenuItemForm } from '../../components/merchant/MenuItemForm';

export function MenuManagementPage() {
  const { business } = useBusiness();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('products');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Product form
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Category form
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [categoryName, setCategoryName] = useState('');
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleteType, setDeleteType] = useState<'product' | 'category'>('product');

  const loadData = async () => {
    if (!business) return;
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        productsApi.list(),
        categoriesApi.list(),
      ]);
      if (prodRes.success && prodRes.data) {
        setProducts(Array.isArray(prodRes.data) ? prodRes.data : []);
      }
      if (catRes.success && catRes.data) setCategories(catRes.data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [business]);

  const handleSaveProduct = async (data: Partial<Product>) => {
    if (editingProduct) {
      await productsApi.update(editingProduct.id, data);
      showToast({ type: 'success', message: 'Product updated!' });
    } else {
      await productsApi.create(data);
      showToast({ type: 'success', message: 'Product created!' });
    }
    loadData();
  };

  const handleDeleteProduct = async () => {
    if (!deleteId) return;
    await productsApi.remove(deleteId);
    showToast({ type: 'success', message: 'Product deleted' });
    setDeleteId(null);
    loadData();
  };

  const handleToggleAvailability = async (id: number) => {
    await productsApi.toggleAvailability(id);
    loadData();
  };

  const handleSaveCategory = async () => {
    if (!categoryName.trim()) return;
    await categoriesApi.create({ name: categoryName.trim() });
    showToast({ type: 'success', message: 'Category created!' });
    setCategoryName('');
    setShowCategoryForm(false);
    loadData();
  };

  const handleDeleteCategory = async () => {
    if (!deleteId) return;
    await categoriesApi.remove(deleteId);
    showToast({ type: 'success', message: 'Category deleted' });
    setDeleteId(null);
    loadData();
  };

  const filteredProducts = products.filter((p) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return p.name.toLowerCase().includes(q);
  });

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">Menu Management</h1>

      <Tabs
        tabs={[
          { key: 'products', label: 'Products' },
          { key: 'categories', label: 'Categories' },
        ]}
        activeKey={activeTab}
        onChange={setActiveTab}
      />

      {activeTab === 'products' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <SearchInput value={search} onChange={setSearch} placeholder="Search products..." className="sm:w-64" />
            <Button
              variant="primary"
              onClick={() => {
                setEditingProduct(null);
                setShowProductForm(true);
              }}
            >
              + Add Product
            </Button>
          </div>

          {filteredProducts.length === 0 ? (
            <EmptyState icon={<UtensilsCrossed className="w-12 h-12" strokeWidth={1.5} />} title="No products yet" description="Add your first product to the menu" />
          ) : (
            <div className="bg-[var(--color-surface-raised)] rounded-[var(--radius-lg)] border border-[var(--color-border)] overflow-hidden">
              <table className="w-full">
                <thead className="bg-[var(--color-surface-alt)]">
                  <tr>
                    <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Product</th>
                    <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3 hidden md:table-cell">Category</th>
                    <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Price</th>
                    <th className="text-left text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3 hidden sm:table-cell">Status</th>
                    <th className="text-right text-xs font-medium text-[var(--color-text-secondary)] uppercase px-4 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {filteredProducts.map((p) => (
                    <tr key={p.id} className="hover:bg-[var(--color-surface-alt)]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-[var(--color-surface-alt)] rounded-[var(--radius-md)] flex items-center justify-center text-lg">🍔</div>
                          <div>
                            <p className="text-sm font-medium text-[var(--color-text-primary)]">{p.name}</p>
                            <p className="text-xs text-[var(--color-text-muted)] hidden sm:block truncate max-w-[200px]">{p.description}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <span className="text-sm text-[var(--color-text-secondary)]">
                          {categories.find((c) => c.id === p.category_id)?.name ?? '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        {p.min_price != null ? `£${p.min_price.toFixed(2)}` : 'Varies'}
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell">
                        <button onClick={() => handleToggleAvailability(p.id)}>
                          <Badge variant={p.is_available ? 'success' : 'danger'} dot>
                            {p.is_available ? 'Available' : 'Unavailable'}
                          </Badge>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setEditingProduct(p);
                              setShowProductForm(true);
                            }}
                          >
                            ✏️
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setDeleteType('product');
                              setDeleteId(p.id);
                            }}
                          >
                            🗑️
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'categories' && (
        <div className="space-y-4">
          <Button variant="primary" onClick={() => setShowCategoryForm(true)}>+ Add Category</Button>

          {categories.length === 0 ? (
            <EmptyState icon={<FolderOpen className="w-12 h-12" strokeWidth={1.5} />} title="No categories" description="Create categories to organize your menu" />
          ) : (
            <div className="space-y-2">
              {categories.map((c, idx) => (
                <Card key={c.id}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-sm text-[var(--color-text-muted)]">#{idx + 1}</span>
                      <span className="font-medium text-[var(--color-text-primary)]">{c.name}</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setDeleteType('category');
                        setDeleteId(c.id);
                      }}
                    >
                      🗑️
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Product Form Modal */}
      <MenuItemForm
        isOpen={showProductForm}
        onClose={() => setShowProductForm(false)}
        onSubmit={handleSaveProduct}
        categories={categories}
        initialData={editingProduct}
      />

      {/* Category Form Modal */}
      <Modal isOpen={showCategoryForm} onClose={() => setShowCategoryForm(false)} title="Add Category">
        <div className="space-y-3">
          <Input label="Category Name" value={categoryName} onChange={(e) => setCategoryName(e.target.value)} placeholder="e.g. Appetizers" />
          <Button variant="primary" className="w-full" onClick={handleSaveCategory}>Create Category</Button>
        </div>
      </Modal>

      {/* Delete confirm */}
      <ConfirmDialog
        isOpen={deleteId !== null}
        onClose={() => setDeleteId(null)}
        onConfirm={deleteType === 'product' ? handleDeleteProduct : handleDeleteCategory}
        title={`Delete ${deleteType}`}
        message={`Are you sure you want to delete this ${deleteType}? This action cannot be undone.`}
        variant="danger"
        confirmLabel="Delete"
      />
    </div>
  );
}