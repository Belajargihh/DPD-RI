'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, ArrowRight } from 'lucide-react';

export function TicketLookupBar({
  initialCode = '',
  compact = false,
  variant = 'light',
  onLookup,
}: {
  initialCode?: string;
  compact?: boolean;
  variant?: 'light' | 'dark';
  onLookup?: (code: string) => void;
}) {
  const router = useRouter();
  const [code, setCode] = useState(initialCode);

  useEffect(() => {
    setCode(initialCode);
  }, [initialCode]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;
    if (onLookup) {
      onLookup(cleaned);
      return;
    }
    router.push(`/lacak?code=${encodeURIComponent(cleaned)}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-1.5 rounded-xl border transition-all ${
        variant === 'dark'
          ? 'bg-white border-surface-border shadow-elevated'
          : 'bg-white border-surface-border shadow-card focus-within:border-navy/40'
      } ${compact ? '' : 'max-w-2xl'}`}
    >
      <div className="relative flex-1 flex items-center">
        <Search
          className="w-4 h-4 text-ink-muted absolute left-3.5 pointer-events-none"
          strokeWidth={1.5}
        />
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Masukkan Kode Tiket (cth: ASP-PBD-2026-0001)"
          aria-label="Kode Tiket Aspirasi"
          className="w-full pl-10 pr-4 py-2.5 text-sm bg-transparent text-ink placeholder:text-ink-muted focus:outline-none uppercase font-medium tracking-wide"
        />
      </div>
      <button
        type="submit"
        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-navy hover:bg-navy-light text-white text-sm font-semibold rounded-xl transition-colors shrink-0 group"
      >
        <span>Lacak Tiket</span>
        <ArrowRight
          className="w-4 h-4 text-gold group-hover:translate-x-0.5 transition-transform"
          strokeWidth={1.75}
        />
      </button>
    </form>
  );
}
