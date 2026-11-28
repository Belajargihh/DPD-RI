'use client';

import dynamic from 'next/dynamic';
import type { Senator } from '@/types/portal';

const DpdRemotionShowcase = dynamic(
  () => import('./DpdRemotionShowcase').then((mod) => mod.DpdRemotionShowcase),
  {
    ssr: false,
    loading: () => (
      <div className="bg-white rounded-3xl border border-surface-border shadow-card overflow-hidden">
        <div className="px-6 py-4 bg-surface-muted border-b border-surface-border h-16" />
        <div className="w-full aspect-[16/9] bg-navy-dark flex items-center justify-center">
          <span className="text-xs font-semibold text-stone-300 tracking-wide">
            Memuat presentasi interaktif...
          </span>
        </div>
      </div>
    ),
  }
);

export function LazyRemotionShowcase({ senators }: { senators: Senator[] }) {
  return <DpdRemotionShowcase senators={senators} />;
}
