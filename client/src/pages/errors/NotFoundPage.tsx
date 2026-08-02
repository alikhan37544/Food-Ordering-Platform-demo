import React from 'react';
import { Link } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import { Button } from '../../components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-surface)]">
      <div className="text-center">
        <SearchX className="w-16 h-16 mx-auto mb-4 text-[var(--color-text-muted)]" strokeWidth={1.5} />
        <h1 className="text-3xl font-bold text-[var(--color-text-primary)] mb-2">404</h1>
        <p className="text-[var(--color-text-secondary)] mb-6">Page Not Found — The page you're looking for doesn't exist.</p>
        <Link to="/">
          <Button variant="primary">Go Home</Button>
        </Link>
      </div>
    </div>
  );
}