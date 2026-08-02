import React, { useEffect, useState, useMemo } from 'react';
import { PackageSearch } from 'lucide-react';
import type { Product, Category } from '../../types';
import * as productsApi from '../../api/products';
import * as categoriesApi from '../../api/categories';
import { useBusiness } from '../../hooks/useBusiness';
import { useCart } from '../../hooks/useCart';
import { ProductCard } from '../../components/customer/ProductCard';
import { Spinner } from '../../components/ui/Spinner';
import { SearchInput } from '../../components/ui/SearchInput';
import { EmptyState } from '../../components/ui/EmptyState';

export function MenuPage() {
  const { business } = useBusiness();
  const { addItem } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');

  useEffect(() => {
    if (!business) return;
    setLoading(true);
    Promise.all([
      categoriesApi.list(),
      productsApi.list(),
    ])
      .then(([catRes, prodRes]) => {
        if (catRes.success && catRes.data) setCategories(catRes.data);
        if (prodRes.success && prodRes.data) {
          const data = Array.isArray(prodRes.data) ? prodRes.data : [];
          setProducts(data);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [business]);

  const filtered = useMemo(() => {
    let result = products;
    if (activeCategory !== 'all') {
      result = result.filter((p) => p.category_id === Number(activeCategory));
    }
    if (search) {
      const q = search.toLowerCase();
      result = result.filter((p) => p.name.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q));
    }
    return result;
  }, [products, activeCategory, search]);

  const handleAddToCart = (product: Product) => {
    const firstVariant = product.variants?.[0];
    addItem({
      productId: product.id,
      productName: product.name,
      variantId: firstVariant?.id,
      variantName: firstVariant?.name,
      unitPrice: firstVariant?.price ?? product.min_price ?? 0,
      extras: [],
      quantity: 1,
    });
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">Menu</h1>

      <SearchInput value={search} onChange={setSearch} placeholder="Search menu items..." />

      {/* Category tabs */}
      {categories.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-2">
          <button
            onClick={() => setActiveCategory('all')}
            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              activeCategory === 'all'
                ? 'bg-[var(--color-primary)] text-white'
                : 'bg-[var(--color-surface-alt)] text-[var(--color-text-secondary)] hover:bg-[var(--color-border)]'
            }`}
          >
            All
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setActiveCategory(String(c.id))}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                activeCategory === String(c.id)
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'bg-[var(--color-surface-alt)] text-[var(--color-text-secondary)] hover:bg-[var(--color-border)]'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState icon={<PackageSearch className="w-12 h-12" strokeWidth={1.5} />} title="No products found" description={search ? 'Try a different search term.' : 'No items in this category.'} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onAddToCart={handleAddToCart}
            />
          ))}
        </div>
      )}
    </div>
  );
}