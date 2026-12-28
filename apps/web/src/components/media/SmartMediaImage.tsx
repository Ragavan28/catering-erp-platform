import React, { useState } from 'react';
import { UtensilsCrossed, Package, Building2, Flame, Droplets, Carrot, Wheat } from 'lucide-react';
import { cn } from '@/lib/utils';

const CATEGORY_META: Record<string, { bg: string; icon: React.ComponentType<{ className?: string }> }> = {
  TIFFIN: { bg: 'from-amber-100 to-orange-50 text-amber-700', icon: UtensilsCrossed },
  BIRYANI: { bg: 'from-orange-100 to-rose-50 text-orange-700', icon: Flame },
  COMBO_MEAL: { bg: 'from-emerald-100 to-teal-50 text-emerald-700', icon: UtensilsCrossed },
  CURRY: { bg: 'from-red-100 to-amber-50 text-red-700', icon: Flame },
  BREAD: { bg: 'from-yellow-100 to-amber-50 text-amber-700', icon: Wheat },
  GRAINS: { bg: 'from-amber-100 to-yellow-50 text-amber-700', icon: Wheat },
  VEGETABLES: { bg: 'from-emerald-100 to-green-50 text-emerald-700', icon: Carrot },
  OILS: { bg: 'from-yellow-100 to-amber-50 text-yellow-700', icon: Droplets },
  FUEL_LPG: { bg: 'from-slate-200 to-slate-100 text-slate-700', icon: Flame },
  COMPANY: { bg: 'from-navy-100 to-sky-50 text-navy', icon: Building2 },
};

/**
 * Performance & Accessibility Image Component (Section 21J):
 * Lazy-loaded, smooth shimmer placeholder, accessible alt text, and
 * clean category-based fallback instead of ever showing a broken image icon.
 */
export function SmartMediaImage({
  src,
  alt,
  category = 'TIFFIN',
  className,
  fit = 'cover',
}: {
  src?: string | null;
  alt: string;
  category?: string;
  className?: string;
  fit?: 'cover' | 'contain';
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const meta = CATEGORY_META[category] ?? { bg: 'from-slate-100 to-slate-50 text-slate-500', icon: Package };
  const Icon = meta.icon;

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          'flex flex-col items-center justify-center bg-gradient-to-br p-4 text-center',
          meta.bg,
          className,
        )}
      >
        <Icon className="h-7 w-7 opacity-80" />
        <span className="mt-1.5 line-clamp-1 text-[11px] font-medium opacity-80">{alt}</span>
      </div>
    );
  }

  return (
    <div className={cn('relative overflow-hidden bg-slate-100 dark:bg-slate-800', className)}>
      {!loaded && <div className="absolute inset-0 animate-pulse bg-slate-200/70 dark:bg-slate-700/50" />}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={cn(
          'h-full w-full transition-all duration-300',
          fit === 'contain' ? 'object-contain' : 'object-cover',
          loaded ? 'opacity-100' : 'opacity-0',
        )}
      />
    </div>
  );
}
