'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Clock, AlertCircle, MapPin, Tag, Calendar } from 'lucide-react';
import { ASPIRATION_STATUS_STEPS } from '@/lib/constants';
import { formatIndonesianDateTime } from '@/lib/utils';
import type { PublicTicketView } from '@/types/portal';
import { TicketLookupBar } from '@/components/ui/TicketLookupBar';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { EASE_EXECUTIVE } from '@/components/motion/MotionPrimitives';

export function TicketTracker() {
  const searchParams = useSearchParams();
  const codeParam = searchParams.get('code') ?? '';

  const [ticket, setTicket] = useState<PublicTicketView | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!codeParam.trim()) {
      setTicket(null);
      setError(null);
      return;
    }

    let cancelled = false;
    async function fetchTicket() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/tickets?code=${encodeURIComponent(codeParam.trim())}`);
        const json = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setTicket(null);
          setError(json.error ?? 'Tiket tidak ditemukan.');
        } else {
          setTicket(json.data as PublicTicketView);
        }
      } catch {
        if (!cancelled) setError('Gagal menghubungi server pelacakan.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchTicket();
    return () => {
      cancelled = true;
    };
  }, [codeParam]);

  const activeStepIndex = ticket ? ASPIRATION_STATUS_STEPS.indexOf(ticket.status) : -1;

  return (
    <div className="space-y-8">
      <div className="p-6 sm:p-7 bg-white border border-surface-border rounded-2xl shadow-card space-y-4">
        <div className="space-y-1">
          <h2 className="text-base font-extrabold text-navy">Cari Nomor Tiket Aspirasi</h2>
          <p className="text-xs text-ink-secondary">
            Masukkan kode tiket unik yang Anda peroleh setelah mengirimkan formulir aspirasi.
          </p>
        </div>
        <TicketLookupBar initialCode={codeParam} />
        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted pt-1">
          <span>Contoh kode tiket terdaftar:</span>
          {['ASP-PBD-2026-0001', 'ASP-PBD-2026-0002', 'ASP-PBD-2026-0003'].map((sample) => (
            <Link
              key={sample}
              href={`/lacak?code=${sample}`}
              className="px-2.5 py-1 rounded-lg bg-surface-muted hover:bg-navy-subtle border border-surface-border font-mono text-[11px] font-semibold text-navy transition-colors"
            >
              {sample}
            </Link>
          ))}
        </div>
      </div>

      {loading && (
        <div className="p-10 bg-white border border-surface-border rounded-2xl shadow-card text-center text-sm text-ink-secondary">
          Memeriksa status tiket <span className="font-mono font-bold text-navy">{codeParam}</span>...
        </div>
      )}

      {error && !loading && (
        <div className="p-5 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3 text-sm text-status-red">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" strokeWidth={1.5} />
          <span>{error}</span>
        </div>
      )}

      <AnimatePresence mode="wait">
        {ticket && !loading && (
          <motion.div
            key={ticket.ticketCode}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.45, ease: EASE_EXECUTIVE }}
            className="bg-white border border-surface-border rounded-2xl shadow-elevated overflow-hidden"
          >
            {/* Header Tiket */}
            <div className="p-6 sm:p-8 border-b border-surface-border flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center px-2.5 py-1 rounded-lg bg-navy-subtle text-xs font-mono font-bold text-navy">
                  {ticket.ticketCode}
                </div>
                <h2 className="mt-3 text-xl sm:text-2xl font-extrabold text-navy tracking-tight">
                  {ticket.subject}
                </h2>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-secondary">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-gold-dark" strokeWidth={1.5} />
                    {ticket.regency}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5 text-gold-dark" strokeWidth={1.5} />
                    {ticket.category}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-gold-dark" strokeWidth={1.5} />
                    Masuk: {formatIndonesianDateTime(ticket.createdAt)}
                  </span>
                </div>
              </div>
              <div className="shrink-0">
                <StatusBadge status={ticket.status} />
              </div>
            </div>

            {/* Stepper Progres Modern */}
            <div className="p-6 sm:p-8 bg-surface-muted border-b border-surface-border">
              <h3 className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-navy mb-5">
                Tahapan Penanganan
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                {ASPIRATION_STATUS_STEPS.map((step, idx) => {
                  const done = idx <= activeStepIndex;
                  const current = idx === activeStepIndex;
                  return (
                    <motion.div
                      key={step}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.38, delay: idx * 0.06, ease: EASE_EXECUTIVE }}
                      className={`p-4 rounded-xl border text-xs transition-all ${
                        current
                          ? 'bg-navy text-white border-navy shadow-card'
                          : done
                          ? 'bg-white border-navy/30 text-navy font-semibold'
                          : 'bg-white/60 border-surface-border text-ink-muted'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider ${
                            current ? 'text-gold' : 'text-ink-muted'
                          }`}
                        >
                          Tahap 0{idx + 1}
                        </span>
                        {done ? (
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 ${
                              current ? 'text-gold' : 'text-status-green'
                            }`}
                            strokeWidth={1.75}
                          />
                        ) : (
                          <Clock className="w-4 h-4 text-stone-300 shrink-0" strokeWidth={1.5} />
                        )}
                      </div>
                      <div className="font-bold leading-snug">{step}</div>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* Timeline Catatan Publik */}
            <div className="p-6 sm:p-8">
              <h3 className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-navy mb-6">
                Riwayat &amp; Catatan Resmi Tindak Lanjut
              </h3>
              <ol className="relative border-l-2 border-surface-border ml-3 space-y-6">
                {ticket.logs.map((log, i) => {
                  const isLatest = i === ticket.logs.length - 1;
                  return (
                    <motion.li
                      key={log.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.4, delay: i * 0.07, ease: EASE_EXECUTIVE }}
                      className="pl-6 relative"
                    >
                      <span
                        className={`absolute -left-[7px] top-1.5 w-3 h-3 rounded-full border-2 border-white ${
                          isLatest ? 'bg-gold ring-4 ring-gold/20' : 'bg-navy'
                        }`}
                      />
                      <div className="p-4 rounded-xl bg-surface-muted/80 border border-surface-border">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                          <span className="text-xs font-extrabold text-navy">{log.status}</span>
                          <span className="text-[11px] font-medium text-ink-muted">
                            {formatIndonesianDateTime(log.createdAt)}
                          </span>
                        </div>
                        <p className="text-sm text-ink-secondary leading-relaxed">
                          {log.publicNote}
                        </p>
                      </div>
                    </motion.li>
                  );
                })}
              </ol>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
