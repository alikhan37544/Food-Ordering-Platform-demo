import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldX } from 'lucide-react';
import { Button } from '../../components/ui/Button';

export function ForbiddenPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--color-surface)]">
      <div className="text-center">
        <ShieldX className="w-16 h-16 mx-auto mb-4 text-[var(--color-error)]" strokeWidth={1.5} />
        <h1 className="text-3xl font-bold text-[var(--color-text-primary)] mb-2">403</h1>
        <p className="text-[var(--color-text-secondary)] mb-6">Access Denied — You don't have permission to view this page.</p>
        <Link to="/">
          <Button variant="primary">Go Home</Button>
        </Link>
      </div>
    </div>
  );
}