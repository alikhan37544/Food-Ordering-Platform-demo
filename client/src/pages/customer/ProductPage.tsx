import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Minus, Plus } from 'lucide-react';
import type { Product, ProductVariant, NutritionInfo } from '../../types';
import * as productsApi from '../../api/products';
import { useBusiness } from '../../hooks/useBusiness';
import { useCart } from '../../hooks/useCart';
import { useToast } from '../../components/ui/Toast';
import { VariantSelector } from '../../components/customer/VariantSelector';
import { ExtrasSelector } from '../../components/customer/ExtrasSelector';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Spinner } from '../../components/ui/Spinner';
import { Card } from '../../components/ui/Card';

export function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const { business } = useBusiness();
  const { addItem } = useCart();
  const { showToast } = useToast();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>();
  const [selectedExtras, setSelectedExtras] = useState<number[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [instructions, setInstructions] = useState('');

  useEffect(() => {
    if (!business || !id) return;
    setLoading(true);
    productsApi
      .getById(Number(id))
      .then((res) => {
        if (res.success && res.data) {
          setProduct(res.data);
          const defaultVariant = res.data.variants?.[0];
          setSelectedVariant(defaultVariant);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [business, id]);

  const price = useMemo(() => {
    if (!product) return 0;
    const base = selectedVariant?.price ?? product.variants?.[0]?.price ?? 0;
    const extrasTotal = (product.extras ?? [])
      .filter((e) => selectedExtras.includes(e.id))
      .reduce((s, e) => s + e.price, 0);
    return (base + extrasTotal) * quantity;
  }, [product, selectedVariant, selectedExtras, quantity]);

  const handleAddToCart = () => {
    if (!product) return;

    // Validate required extras
    const requiredExtras = (product.extras ?? []).filter((e) => e.is_required);
    const allRequiredSelected = requiredExtras.every((e) => selectedExtras.includes(e.id));
    if (!allRequiredSelected) {
      showToast({ type: 'warning', message: 'Please select all required extras' });
      return;
    }

    addItem({
      productId: product.id,
      productName: product.name,
      variantId: selectedVariant?.id,
      variantName: selectedVariant?.name,
      unitPrice: selectedVariant?.price ?? product.variants?.[0]?.price ?? 0,
      extras: (product.extras ?? [])
        .filter((e) => selectedExtras.includes(e.id))
        .map((e) => ({ id: e.id, name: e.name, price: e.price })),
      quantity,
      specialInstructions: instructions || undefined,
    });

    showToast({ type: 'success', message: 'Added to cart!' });
  };

  if (loading) {
    return <div className="flex justify-center py-20"><Spinner size="lg" /></div>;
  }

  if (!product) {
    return <div className="text-center py-20 text-[var(--color-text-secondary)]">Product not found</div>;
  }

  const allergens: string[] = Array.isArray(product.allergens)
    ? product.allergens
    : product.allergens ? JSON.parse(product.allergens as string) : [];
  const nutritionalInfo: NutritionInfo | null = product.nutritional_info;

  return (
    <div className="space-y-6">
      <Link
        to="/menu"
        className="inline-flex items-center gap-1 text-sm text-[var(--color-primary)] hover:underline"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Menu
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Image */}
        <div
          className="h-64 lg:h-96 rounded-[var(--radius-lg)] flex items-center justify-center text-6xl"
          style={{ backgroundColor: 'var(--color-primary)' + '15' }}
        >
          {product.image_url ? (
            <img src={product.image_url} alt={product.name} className="w-full h-full object-cover rounded-[var(--radius-lg)]" />
          ) : (
            '🍔'
          )}
        </div>

        {/* Details */}
        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">{product.name}</h1>
            {product.description && (
              <p className="text-[var(--color-text-secondary)] mt-2">{product.description}</p>
            )}
          </div>

          {/* Allergens */}
          {allergens.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {allergens.map((a) => (
                <Badge key={a} variant="warning">{a}</Badge>
              ))}
            </div>
          )}

          {/* Variants */}
          {(product.variants ?? []).length > 0 && (
            <VariantSelector
              variants={product.variants}
              selectedId={selectedVariant?.id}
              onChange={setSelectedVariant}
            />
          )}

          {/* Extras */}
          {(product.extras ?? []).length > 0 && (
            <ExtrasSelector
              extras={product.extras}
              selectedIds={selectedExtras}
              onChange={setSelectedExtras}
            />
          )}

          {/* Special instructions */}
          <div>
            <label className="block text-sm font-medium text-[var(--color-text-secondary)] mb-1">
              Special Instructions
            </label>
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] px-3 py-2 text-sm focus:border-[var(--color-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--color-primary)]"
              rows={2}
              placeholder="Any special requests..."
            />
          </div>

          {/* Quantity */}
          <div className="flex items-center gap-4">
            <label className="text-sm font-medium text-[var(--color-text-secondary)]">Quantity</label>
            <div className="flex items-center border border-[var(--color-border)] rounded-[var(--radius-md)]">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="px-3 py-2 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="px-4 py-2 font-medium">{quantity}</span>
              <button
                onClick={() => setQuantity(Math.min(99, quantity + 1))}
                className="px-3 py-2 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Nutritional Info */}
          {nutritionalInfo && (
            <details className="border border-[var(--color-border)] rounded-[var(--radius-md)]">
              <summary className="px-4 py-2 text-sm font-medium text-[var(--color-text-secondary)] cursor-pointer hover:bg-[var(--color-surface-alt)]">
                Nutritional Information
              </summary>
              <div className="px-4 py-2 border-t border-[var(--color-border)] text-sm text-[var(--color-text-secondary)] space-y-1">
                <div className="flex justify-between"><span>Calories</span><span className="font-medium">{nutritionalInfo.calories} kcal</span></div>
                <div className="flex justify-between"><span>Protein</span><span className="font-medium">{nutritionalInfo.protein_grams} g</span></div>
                <div className="flex justify-between"><span>Carbs</span><span className="font-medium">{nutritionalInfo.carbs_grams} g</span></div>
                <div className="flex justify-between"><span>Fat</span><span className="font-medium">{nutritionalInfo.fat_grams} g</span></div>
                <div className="flex justify-between"><span>Salt</span><span className="font-medium">{nutritionalInfo.salt_grams} g</span></div>
              </div>
            </details>
          )}

          {/* Add to cart */}
          <Card className="flex items-center justify-between">
            <span className="text-2xl font-bold text-[var(--color-primary)]">
              £{price.toFixed(2)}
            </span>
            <Button variant="primary" size="lg" onClick={handleAddToCart} disabled={!product.is_available}>
              {product.is_available ? 'Add to Cart' : 'Unavailable'}
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}