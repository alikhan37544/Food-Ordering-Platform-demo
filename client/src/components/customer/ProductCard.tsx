import React from 'react';
import { Link } from 'react-router-dom';
import type { Product } from '../../types';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface ProductCardProps {
  product: Product;
  businessSlug: string;
  onAddToCart?: (product: Product) => void;
}

export function ProductCard({ product, businessSlug, onAddToCart }: ProductCardProps) {
  const priceLabel =
    product.min_price != null && product.max_price != null
      ? product.min_price === product.max_price
        ? `$${product.min_price.toFixed(2)}`
        : `$${product.min_price.toFixed(2)} - $${product.max_price.toFixed(2)}`
      : 'Price varies';

  return (
    <Card hover className="flex flex-col">
      <Link to={`/${businessSlug}/product/${product.id}`} className="flex flex-col flex-1">
        {/* Image placeholder */}
        <div
          className="h-32 flex items-center justify-center text-3xl bg-gray-100 rounded-t-xl"
          style={{ backgroundColor: 'var(--color-primary)' + '15' }}
        >
          {product.image_url ? (
            <img src={product.image_url} alt={product.name} className="w-full h-full object-cover rounded-t-xl" />
          ) : (
            <span>{product.name.charAt(0)}</span>
          )}
        </div>
        <div className="p-3 flex-1 flex flex-col gap-1">
          <h4 className="font-medium text-gray-900 text-sm line-clamp-1">{product.name}</h4>
          {product.description && (
            <p className="text-xs text-gray-500 line-clamp-2">{product.description}</p>
          )}
          <div className="mt-auto pt-2 flex items-center justify-between">
            <span className="font-semibold text-sm text-[--color-primary]">{priceLabel}</span>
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
