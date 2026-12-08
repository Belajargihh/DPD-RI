'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  CheckSquare,
  Square,
  MinusSquare,
  CheckCircle2,
  ClipboardCheck,
  Search,
  Send,
  AlertCircle,
  RotateCcw,
  ArrowLeft,
  Loader2,
} from 'lucide-react';
import type { InventoryCheckEntry, InventoryCondition, InventoryItem } from '@/types/portal';
import { INVENTORY_CONDITIONS } from '@/lib/constants';

function getDefaultWeekLabel(dateStr: string): string {
  const d = dateStr ? new Date(dateStr + 'T00:00:00') : new Date();
  const weekOfMonth = Math.ceil(d.getDate() / 7);
  const monthName = d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  return `Minggu ke-${weekOfMonth} ${monthName}`;
}

interface GroupedCard {
  groupKey: string;
  name: string;
  specification: string;
  unit: string;
  totalUnits: number;
  items: InventoryItem[];
}

export function WeeklyCheckFormClient({ initialItems }: { initialItems: InventoryItem[] }) {
  const today = new Date().toISOString().slice(0, 10);

  const [inspectorName, setInspectorName] = useState('');
  const [checkDate, setCheckDate] = useState(today);
  const [search, setSearch] = useState('');
  const [generalNotes, setGeneralNotes] = useState('');

  const [entriesMap, setEntriesMap] = useState<Record<string, InventoryCheckEntry>>(() => {
    const map: Record<string, InventoryCheckEntry> = {};
    for (const item of initialItems) {
      map[item.id] = {
        itemId: item.id,
        itemNo: item.itemNo,
        name: item.name,
        specification: item.specification,
        quantity: item.quantity,
        unit: item.unit,
        itemCode: item.itemCode,
        location: item.location,
        checked: false,
        condition: item.condition,
        notes: item.notes || '',
      };
    }
    return map;
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedSummary, setSubmittedSummary] = useState<{
    weekLabel: string;
    inspectorName: string;
    totalItems: number;
    checkedCount: number;
    issueCount: number;
  } | null>(null);

  const groupedCards = useMemo<GroupedCard[]>(() => {
    const map = new Map<string, GroupedCard>();
    for (const item of initialItems) {
      const key = `${item.name.trim().toLowerCase()}||${item.specification.trim().toLowerCase()}`;
      const existing = map.get(key);
      if (existing) {
        existing.items.push(item);
        existing.totalUnits += item.quantity || 1;
      } else {
        map.set(key, {
          groupKey: key,
          name: item.name,
          specification: item.specification,
          unit: item.unit || 'UNIT',
          totalUnits: item.quantity || 1,
          items: [item],
        });
      }
    }
    return Array.from(map.values());
  }, [initialItems]);

  const visibleCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return groupedCards;
    return groupedCards.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.specification.toLowerCase().includes(q) ||
        g.items.some(
          (i) =>
            i.itemCode.toLowerCase().includes(q) ||
            i.location.toLowerCase().includes(q)
        )
    );
  }, [groupedCards, search]);

  const totalCheckedRows = useMemo(
    () => initialItems.filter((i) => entriesMap[i.id]?.checked).length,
    [initialItems, entriesMap]
  );

  function updateEntry(itemId: string, patch: Partial<InventoryCheckEntry>) {
    setEntriesMap((prev) => ({
      ...prev,
      [itemId]: { ...prev[itemId], ...patch },
    }));
  }

  function toggleGroupAll(group: GroupedCard) {
    const allChecked = group.items.every((item) => entriesMap[item.id]?.checked);
    setEntriesMap((prev) => {
      const next = { ...prev };
      for (const item of group.items) {
        next[item.id] = { ...next[item.id], checked: !allChecked };
      }
      return next;
    });
  }

  function handleCheckAllVisible(checked: boolean) {
    setEntriesMap((prev) => {
      const next = { ...prev };
      for (const g of visibleCards) {
        for (const item of g.items) {
          next[item.id] = { ...next[item.id], checked };
        }
      }
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!inspectorName.trim()) {
      setError('Nama petugas pemeriksa wajib diisi.');
      return;
    }

    const entriesToSubmit = initialItems.map((i) => entriesMap[i.id]).filter(Boolean);
    const computedWeekLabel = getDefaultWeekLabel(checkDate);

    setSubmitting(true);
    try {
      const res = await fetch('/api/inventory/check-reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weekLabel: computedWeekLabel,
          checkDate,
          inspectorName: inspectorName.trim(),
          locationFilter: 'Semua Ruangan',
          generalNotes: generalNotes.trim(),
          entries: entriesToSubmit,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? 'Gagal mengirim laporan pengecekan.');
        return;
      }

      const checkedCount = entriesToSubmit.filter((x) => x.checked).length;
      const issueCount = entriesToSubmit.filter((x) => x.condition !== 'BAIK').length;
      setSubmittedSummary({
        weekLabel: computedWeekLabel,
        inspectorName: inspectorName.trim(),
        totalItems: entriesToSubmit.length,
        checkedCount,
        issueCount,
      });
    } catch {
      setError('Gagal menghubungi server. Periksa koneksi internet Anda.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleResetForm() {
    setSubmittedSummary(null);
    setGeneralNotes('');
    setEntriesMap((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(next)) {
        next[key] = { ...next[key], checked: false };
      }
      return next;
    });
  }

  if (submittedSummary) {
    return (
      <div className="min-h-screen bg-surface-muted py-10 px-4">
        <div className="max-w-2xl mx-auto bg-white border border-surface-border rounded-2xl shadow-elevated overflow-hidden">
          <div className="h-2.5 bg-navy" />
          <div className="p-7 sm:p-9 space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
              <CheckCircle2 className="w-6 h-6" strokeWidth={2} />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-navy">
                Laporan Pengecekan Mingguan Terkirim
              </h1>
              <p className="text-sm text-ink-secondary mt-1">
                Data ceklis inventaris telah tersimpan ke sistem dan otomatis memperbarui status pada Dashboard Admin.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-surface-muted border border-surface-border text-xs space-y-1.5">
              <div>
                <span className="text-ink-muted">Petugas:</span>{' '}
                <strong className="text-navy">{submittedSummary.inspectorName}</strong>
              </div>
              <div>
                <span className="text-ink-muted">Periode:</span>{' '}
                <strong className="text-navy">{submittedSummary.weekLabel}</strong>
              </div>
              <div>
                <span className="text-ink-muted">Total Item Dicek:</span>{' '}
                <strong className="text-emerald-700">
                  {submittedSummary.checkedCount} / {submittedSummary.totalItems} item
                </strong>
              </div>
              <div>
                <span className="text-ink-muted">Kondisi Selain BAIK:</span>{' '}
                <strong className="text-amber-700">{submittedSummary.issueCount} item</strong>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={handleResetForm}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-navy hover:bg-navy-light text-white text-xs font-bold rounded-xl"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Isi Pengecekan Baru</span>
              </button>
              <Link
                href="/admin"
                className="inline-flex items-center gap-2 px-4 py-2.5 border border-surface-border hover:bg-surface-muted text-navy text-xs font-semibold rounded-xl"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Dashboard</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-muted py-6 sm:py-10 px-3 sm:px-4">
      <form onSubmit={handleSubmit} className="max-w-3xl mx-auto space-y-4">
        {/* Google Form Style Header Card */}
        <div className="bg-white border border-surface-border rounded-2xl shadow-card overflow-hidden">
          <div className="h-2.5 bg-gradient-to-r from-navy via-navy-light to-gold" />
          <div className="p-5 sm:p-7 space-y-3">
            <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-surface-muted border border-surface-border p-1.5 flex items-center justify-center shrink-0">
                  <Image
                    src="/images/logo-dpd.png"
                    alt="Logo DPD RI"
                    width={32}
                    height={32}
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-gold-dark">
                    <ClipboardCheck className="w-3.5 h-3.5" />
                    <span>Formulir Cek Mingguan BMN</span>
                  </div>
                  <h1 className="text-lg sm:text-xl font-extrabold text-navy leading-tight">
                    Ceklis Inventaris Kantor DPD RI PBD
                  </h1>
                </div>
              </div>
              <Link
                href="/admin"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-surface-border bg-surface-muted hover:bg-navy hover:text-white hover:border-navy text-xs font-bold text-navy transition-colors shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" strokeWidth={2} />
                <span>Back to Dashboard</span>
              </Link>
            </div>
            <p className="text-xs text-ink-secondary">
              Isi nama petugas pemeriksa, lalu centang setiap barang sesuai kondisi dan lokasi ruangannya.
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-status-red font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Section 1: Inspector & Date */}
        <div className="bg-white border border-surface-border rounded-2xl shadow-card p-5 sm:p-6 space-y-4">
          <div className="text-xs font-extrabold uppercase tracking-wider text-navy">
            1. Informasi Pemeriksa
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">
                Nama Petugas Pemeriksa <span className="text-status-red">*</span>
              </label>
              <input
                type="text"
                required
                value={inspectorName}
                onChange={(e) => setInspectorName(e.target.value)}
                placeholder="Tulis nama Anda..."
                className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">
                Tanggal Pengecekan <span className="text-status-red">*</span>
              </label>
              <input
                type="date"
                required
                value={checkDate}
                onChange={(e) => setCheckDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Checklist Controls */}
        <div className="bg-white border border-surface-border rounded-2xl shadow-card p-4 sm:p-5 space-y-3 sticky top-2 z-20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-navy">
              2. Daftar Barang ({totalCheckedRows} / {initialItems.length} item dicentang)
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCheckAllVisible(true)}
                className="px-2.5 py-1.5 text-[11px] font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg transition-colors"
              >
                Centang Semua
              </button>
              <button
                type="button"
                onClick={() => handleCheckAllVisible(false)}
                className="px-2.5 py-1.5 text-[11px] font-semibold bg-surface-muted hover:bg-stone-200 text-ink-secondary rounded-lg transition-colors"
              >
                Kosongkan
              </button>
            </div>
          </div>
          <div className="relative">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama barang, merk, NUP, atau ruangan..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
            />
          </div>
        </div>

        {/* Section 3: 1 Outer Card per Group, Individual Unit Rows Inside */}
        <div className="space-y-3">
          {visibleCards.map((group) => {
            const checkedInGroup = group.items.filter((i) => entriesMap[i.id]?.checked).length;
            const allChecked = checkedInGroup === group.items.length && group.items.length > 0;
            const partialChecked = checkedInGroup > 0 && checkedInGroup < group.items.length;
            const isMulti = group.items.length > 1;

            return (
              <div
                key={group.groupKey}
                className={`bg-white border rounded-2xl shadow-card overflow-hidden transition-colors ${
                  allChecked
                    ? 'border-emerald-300'
                    : partialChecked
                    ? 'border-amber-300'
                    : 'border-surface-border'
                }`}
              >
                {/* Group Header (shown when group has > 1 row so user sees 1 unified card) */}
                {isMulti && (
                  <div className="px-4 py-3 bg-surface-muted/60 border-b border-surface-border flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleGroupAll(group)}
                        className="p-0.5 rounded hover:bg-surface-muted shrink-0"
                        aria-label={`Centang semua ${group.name}`}
                      >
                        {allChecked ? (
                          <CheckSquare className="w-5 h-5 text-emerald-600" strokeWidth={2} />
                        ) : partialChecked ? (
                          <MinusSquare className="w-5 h-5 text-amber-600" strokeWidth={2} />
                        ) : (
                          <Square className="w-5 h-5 text-stone-400" strokeWidth={1.75} />
                        )}
                      </button>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-extrabold text-navy">{group.name}</span>
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                              allChecked
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : partialChecked
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-white text-ink border-surface-border'
                            }`}
                          >
                            {checkedInGroup} / {group.items.length} item ({group.totalUnits} {group.unit})
                          </span>
                        </div>
                        {group.specification && (
                          <p className="text-[11px] text-ink-secondary truncate">
                            {group.specification}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Individual Unit Rows Inside the Single Outer Card */}
                <div className="divide-y divide-surface-border">
                  {group.items.map((item) => {
                    const entry = entriesMap[item.id];
                    if (!entry) return null;
                    const hasCode =
                      entry.itemCode && entry.itemCode.toLowerCase() !== 'belum ada';

                    return (
                      <div
                        key={entry.itemId}
                        className={`p-4 transition-colors ${
                          entry.checked ? 'bg-emerald-50/35' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => updateEntry(entry.itemId, { checked: !entry.checked })}
                            className="mt-0.5 p-1 rounded-lg hover:bg-surface-muted shrink-0"
                            aria-label={`Centang ${entry.name}`}
                          >
                            {entry.checked ? (
                              <CheckSquare className="w-6 h-6 text-emerald-600" strokeWidth={2} />
                            ) : (
                              <Square className="w-6 h-6 text-stone-400" strokeWidth={1.75} />
                            )}
                          </button>

                          <div className="flex-1 min-w-0 space-y-2.5">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] font-mono text-ink-muted">
                                  #{entry.itemNo}
                                </span>
                                <span className="text-sm font-extrabold text-navy">
                                  {entry.name}
                                </span>
                                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-surface-muted text-ink">
                                  {entry.quantity} {entry.unit}
                                </span>
                              </div>
                              {!isMulti && entry.specification && (
                                <p className="text-xs text-ink-secondary mt-0.5">
                                  {entry.specification}
                                </p>
                              )}
                              <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1 text-[11px] text-ink-muted">
                                <span>
                                  Kode:{' '}
                                  <strong
                                    className={
                                      hasCode ? 'font-mono text-ink' : 'italic font-normal'
                                    }
                                  >
                                    {entry.itemCode || 'Belum ada'}
                                  </strong>
                                </span>
                                <span>
                                  Lokasi:{' '}
                                  <strong className="text-ink">{entry.location || '-'}</strong>
                                </span>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                              <select
                                value={entry.condition}
                                onChange={(e) =>
                                  updateEntry(entry.itemId, {
                                    condition: e.target.value as InventoryCondition,
                                  })
                                }
                                className="px-3 py-2 text-xs font-semibold bg-surface-muted/60 border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                              >
                                {INVENTORY_CONDITIONS.map((c) => (
                                  <option key={c} value={c}>
                                    Kondisi: {c}
                                  </option>
                                ))}
                              </select>

                              <input
                                type="text"
                                value={entry.notes}
                                onChange={(e) =>
                                  updateEntry(entry.itemId, { notes: e.target.value })
                                }
                                placeholder="Catatan temuan (opsional)..."
                                className="px-3 py-2 text-xs bg-surface-muted/60 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Section 4: General Notes & Submit */}
        <div className="bg-white border border-surface-border rounded-2xl shadow-card p-5 sm:p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-navy mb-1.5">
              Catatan Umum Pengecekan Minggu Ini (Opsional)
            </label>
            <textarea
              rows={2}
              value={generalNotes}
              onChange={(e) => setGeneralNotes(e.target.value)}
              placeholder="Contoh: Semua barang di Ruang Kerja lengkap, 1 printer perlu isi ulang tinta..."
              className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 bg-navy hover:bg-navy-light disabled:opacity-60 text-white text-sm font-bold rounded-xl shadow-card transition-colors"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4 text-gold" />
            )}
            <span>
              {submitting
                ? 'Mengirim Laporan...'
                : 'Kirim Laporan Pengecekan Mingguan'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
