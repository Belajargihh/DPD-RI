'use client';

import { useEffect } from 'react';
import { AlertTriangle, HelpCircle, Loader2, Trash2, X } from 'lucide-react';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  detail?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'default';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  detail,
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  const isDanger = variant === 'danger';
  const isWarning = variant === 'warning';

  const Icon = isDanger ? Trash2 : isWarning ? AlertTriangle : HelpCircle;
  const iconBadgeClass = isDanger
    ? 'bg-red-50 text-status-red border-red-200'
    : isWarning
      ? 'bg-amber-50 text-status-amber border-amber-200'
      : 'bg-navy-subtle text-navy border-surface-border';

  const confirmBtnClass = isDanger
    ? 'bg-status-red hover:bg-red-800 text-white shadow-sm'
    : isWarning
      ? 'bg-status-amber hover:bg-amber-800 text-white shadow-sm'
      : 'bg-navy hover:bg-navy-light text-white shadow-sm';

  return (
    <div
      onClick={() => {
        if (!loading) onCancel();
      }}
      className="fixed inset-0 z-[70] bg-navy-dark/65 backdrop-blur-sm flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-2xl border border-surface-border shadow-elevated overflow-hidden"
      >
        {/* Top institutional accent bar */}
        <div className="bg-navy text-white px-5 py-3.5 flex items-center justify-between border-b-2 border-gold/70">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-gold" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-gold-light">
              Konfirmasi Tindakan
            </span>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            aria-label="Tutup dialog"
            className="p-1 rounded-lg bg-navy-dark/70 hover:bg-navy-light text-stone-200 disabled:opacity-50 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6">
          <div className="flex items-start gap-4">
            <div
              className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${iconBadgeClass}`}
            >
              <Icon className="w-5 h-5" strokeWidth={1.9} />
            </div>
            <div className="min-w-0 flex-1">
              <h3
                id="confirm-dialog-title"
                className="text-base font-extrabold text-navy leading-snug"
              >
                {title}
              </h3>
              <p
                id="confirm-dialog-desc"
                className="mt-1.5 text-sm text-ink-secondary leading-relaxed"
              >
                {description}
              </p>
              {detail && (
                <div className="mt-3 px-3 py-2 rounded-xl bg-surface-muted border border-surface-border text-xs font-semibold text-navy break-words">
                  {detail}
                </div>
              )}
              {isDanger && (
                <p className="mt-3 text-[11px] font-medium text-ink-muted">
                  Tindakan ini bersifat permanen dan tidak dapat dibatalkan.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 bg-surface-muted/70 border-t border-surface-border flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-surface-border bg-white hover:bg-surface-soft text-ink text-xs font-semibold disabled:opacity-50 transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold disabled:opacity-60 transition-colors ${confirmBtnClass}`}
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{loading ? 'Memproses...' : confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
