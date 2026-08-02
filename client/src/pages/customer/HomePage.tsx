import React from 'react';
import { Link } from 'react-router-dom';
import { UtensilsCrossed, Truck, Wallet, PartyPopper } from 'lucide-react';
import { useBusiness } from '../../hooks/useBusiness';
import { Spinner } from '../../components/ui/Spinner';
import { Button } from '../../components/ui/Button';

export function HomePage() {
  const { business, isLoading } = useBusiness();

  if (isLoading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!business) {
    return (
      <div className="text-center py-20 text-[var(--color-text-secondary)]">
        Unable to load restaurant. Please try again later.
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div
        className="rounded-[var(--radius-lg)] p-8 text-white shadow-[var(--shadow-lg)]"
        style={{ backgroundColor: business.primary_color }}
      >
        <div className="flex flex-col md:flex-row items-center gap-6">
          <div className="flex-shrink-0 w-24 h-24 bg-white/20 rounded-full flex items-center justify-center text-4xl overflow-hidden">
            {business.logo_url ? (
              <img src={business.logo_url} alt={business.name} className="w-full h-full rounded-full object-cover" />
            ) : (
              '🍔'
            )}
          </div>
          <div className="text-center md:text-left">
            <h1 className="text-3xl font-bold">{business.name}</h1>
            {business.address && (
              <p className="text-white/80 mt-1">{business.address}</p>
            )}
            <div className="flex flex-wrap gap-3 mt-3 text-sm text-white/90">
              <span className="flex items-center gap-1">
                <Truck className="w-4 h-4" /> {business.delivery_radius_km}km delivery
              </span>
              <span className="flex items-center gap-1">
                <Wallet className="w-4 h-4" /> £{business.delivery_fee.toFixed(2)} fee
              </span>
              {business.free_delivery_threshold > 0 && (
                <span className="flex items-center gap-1">
                  <PartyPopper className="w-4 h-4" /> Free over £{business.free_delivery_threshold.toFixed(2)}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* CTA */}
      <div className="text-center">
        <Link to="/menu">
          <Button variant="primary" size="lg">
            <UtensilsCrossed className="w-5 h-5 mr-2" />
            View Full Menu
          </Button>
        </Link>
      </div>
    </div>
  );
}