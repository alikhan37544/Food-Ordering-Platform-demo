import React from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../../types';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface ProductCardProps {
  product: Product;
  onAddToCart?: (product: Product) => void;
}

export function ProductCard({ product, onAddToCart }: ProductCardProps) {
  const minPrice = product.min_price != null ? Number(product.min_price) : null;
  const maxPrice = product.max_price != null ? Number(product.max_price) : null;
  const priceLabel =
    minPrice != null && maxPrice != null
      ? minPrice === maxPrice
        ? `£${minPrice.toFixed(2)}`
        : `£${minPrice.toFixed(2)} - £${maxPrice.toFixed(2)}`
      : 'Varies';

  return (
    <Card hover className="flex flex-col">
      <Link to={`/product/${product.id}`} className="flex flex-col flex-1">
        {/* Image placeholder */}
        <div
          className="h-32 flex items-center justify-center text-3xl bg-[var(--color-surface-alt)] rounded-t-xl"
          style={{ backgroundColor: 'var(--color-primary)' + '15' }}
        >
          {product.image_url ? (
            <img src={product.image_url} alt={product.name} className="w-full h-full object-cover rounded-t-xl" />
          ) : (
            <span>{product.name.charAt(0)}</span>
          )}
        </div>
        <div className="p-3 flex-1 flex flex-col gap-1">
          <h4 className="font-medium text-[var(--color-text-primary)] text-sm line-clamp-1">{product.name}</h4>
          {product.description && (
            <p className="text-xs text-[var(--color-text-secondary)] line-clamp-2">{product.description}</p>
          )}
          <div className="mt-auto pt-2 flex items-center justify-between">
            <span className="font-semibold text-sm text-[var(--color-primary)]">{priceLabel}</span>
            {!product.is_available && (
              <Badge variant="danger" dot>Unavailable</Badge>
            )}
          </div>
        </div>
      </Link>
      {product.is_available && onAddToCart && (
        <div className="px-3 pb-3">
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => onAddToCart(product)}
          >
            + Add
          </Button>
        </div>
      )}
    </Card>
  );
}