import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Business } from '../../types';
import * as businessesApi from '../../api/businesses';
import { BusinessCard } from '../../components/customer/BusinessCard';
import { Spinner } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { Button } from '../../components/ui/Button';
import { useBusiness } from '../../hooks/useBusiness';

export function HomePage() {
  const { business, isLoading: businessLoading } = useBusiness();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [loading, setLoading] = useState(true);

  // Load all businesses if no business slug
  useEffect(() => {
    if (business) {
      setLoading(false);
      return;
    }
    businessesApi
      .list()
      .then((res) => {
        if (res.success && res.data) setBusinesses(res.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [business]);

  // Business landing page
  if (business) {
    return (
      <div className="space-y-8">
        {/* Hero */}
        <div className="rounded-2xl p-8 text-white" style={{ backgroundColor: business.primary_color }}>
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="flex-shrink-0 w-24 h-24 bg-white/20 rounded-full flex items-center justify-center text-4xl">
              {business.logo_url ? (
                <img src={business.logo_url} alt={business.name} className="w-full h-full rounded-full object-cover" />
              ) : (
                '🍽️'
              )}
            </div>
            <div className="text-center md:text-left">
              <h1 className="text-3xl font-bold">{business.name}</h1>
              {business.address && (
                <p className="text-white/80 mt-1">{business.address}</p>
              )}
              <div className="flex flex-wrap gap-3 mt-3 text-sm text-white/90">
                <span>🚚 {business.delivery_radius_km}km delivery</span>
                <span>💰 ${business.delivery_fee.toFixed(2)} fee</span>
                {business.free_delivery_threshold > 0 && (
                  <span>🎉 Free over ${business.free_delivery_threshold.toFixed(2)}</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="text-center">
          <Link to={`/${business.slug}/menu`}>
            <Button variant="primary" size="lg">
              View Full Menu 🍽️
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // Business selection page
  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  if (businesses.length === 0) {
    return <EmptyState icon="🍽️" title="No Restaurants Available" description="Check back soon for new restaurants in your area." />;
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Choose a Restaurant</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {businesses.map((b) => (
          <BusinessCard key={b.id} business={b} />
        ))}
      </div>
    </div>
  );
}
