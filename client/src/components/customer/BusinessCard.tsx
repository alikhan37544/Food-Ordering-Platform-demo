import React from 'react';
import { Link } from 'react-router-dom';
import type { Business } from '../../types';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';

interface BusinessCardProps {
  business: Business;
}

export function BusinessCard({ business }: BusinessCardProps) {
  const deliveryInfo = business.free_delivery_threshold > 0
    ? `Free delivery over $${business.free_delivery_threshold.toFixed(2)}`
    : `$${business.delivery_fee.toFixed(2)} delivery fee`;

  return (
    <Link to={`/${business.slug}`}>
      <Card hover className="h-full flex flex-col overflow-hidden">
        {/* Image placeholder */}
        <div
          className="h-40 flex items-center justify-center text-5xl"
          style={{ backgroundColor: business.primary_color + '20' }}
        >
          {business.logo_url ? (
            <img
              src={business.logo_url}
              alt={business.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <span>🍽️</span>
          )}
        </div>
        <div className="p-4 flex-1 flex flex-col gap-2">
          <div className="flex items-start justify-between">
            <h3 className="font-semibold text-gray-900 line-clamp-1">{business.name}</h3>
            {business.is_active ? (
              <Badge variant="success" dot>Open</Badge>
            ) : (
              <Badge variant="danger" dot>Closed</Badge>
            )}
          </div>
          <p className="text-xs text-gray-500">
            📍 {business.delivery_radius_km}km radius · {deliveryInfo}
          </p>
          {business.address && (
            <p className="text-xs text-gray-400 truncate">{business.address}</p>
          )}
        </div>
      </Card>
    </Link>
  );
}
