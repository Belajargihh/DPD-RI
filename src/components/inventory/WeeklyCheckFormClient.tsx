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
  Minus,
  Plus,
} from 'lucide-react';
import type { InventoryCheckEntry, InventoryCondition, InventoryItem } from '@/types/portal';
import { INVENTORY_CONDITIONS } from '@/lib/constants';

function getDefaultWeekLabel(dateStr: string): string {
  const d = dateStr ? new Date(dateStr + 'T00:00:00') : new Date();
  const weekOfMonth = Math.ceil(d.getDate() / 7);
  const monthName = d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
  return `Minggu ke-${weekOfMonth} ${monthName}`;
}

function extractShortCodeLabel(code: string, index: number): string {
  const trimmed = code.trim();
  if (!trimmed || trimmed.toLowerCase() === 'belum ada') {
    return `Unit ${index + 1}`;
  }
  const nupMatch = trimmed.match(/NUP\s*\d+/i);
  if (nupMatch) return nupMatch[0].toUpperCase();
  return trimmed.length > 18 ? `${trimmed.slice(0, 18)}…` : trimmed;
}

interface GroupedCard {
  groupKey: string;
  name: string;
  specification: string;
  unit: string;
  totalUnits: number;
  locations: string[];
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

  // Track checked unit count for single-row items with quantity > 1 (e.g. Kursi Rapat 24 UNIT)
  const [partialQtyMap, setPartialQtyMap] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const item of initialItems) {
      map[item.id] = 0;
    }
    return map;
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedSummary, setSubmittedSummary] = useState<{
    weekLabel: string;
    inspectorName: string;
    totalUnits: number;
    checkedUnits: number;
    issueCount: number;
  } | null>(null);

  const groupedCards = useMemo<GroupedCard[]>(() => {
    const map = new Map<string, GroupedCard>();
    for (const item of initialItems) {
      const key = `${item.name.trim().toLowerCase()}||${item.specification.trim().toLowerCase()}`;
      const existing = map.get(key);
      const loc = item.location.trim();
      if (existing) {
        existing.items.push(item);
        existing.totalUnits += item.quantity || 1;
        if (loc && loc !== '-' && !existing.locations.includes(loc)) {
          existing.locations.push(loc);
        }
      } else {
        map.set(key, {
          groupKey: key,
          name: item.name,
          specification: item.specification,
          unit: item.unit || 'UNIT',
          totalUnits: item.quantity || 1,
          locations: loc && loc !== '-' ? [loc] : [],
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
        g.locations.some((l) => l.toLowerCase().includes(q)) ||
        g.items.some((i) => i.itemCode.toLowerCase().includes(q))
    );
  }, [groupedCards, search]);

  const totalUnitsAll = useMemo(
    () => initialItems.reduce((sum, i) => sum + (i.quantity || 1), 0),
    [initialItems]
  );

  const checkedUnitsAll = useMemo(() => {
    let sum = 0;
    for (const item of initialItems) {
      const entry = entriesMap[item.id];
      if (!entry?.checked) continue;
      if (item.quantity > 1) {
        sum += partialQtyMap[item.id] ?? item.quantity;
      } else {
        sum += 1;
      }
    }
    return sum;
  }, [initialItems, entriesMap, partialQtyMap]);

  function getGroupCheckedUnits(group: GroupedCard): number {
    if (group.items.length === 1 && group.items[0].quantity > 1) {
      const item = group.items[0];
      return entriesMap[item.id]?.checked ? partialQtyMap[item.id] ?? item.quantity : 0;
    }
    return group.items.reduce(
      (sum, item) => sum + (entriesMap[item.id]?.checked ? item.quantity || 1 : 0),
      0
    );
  }

  function toggleGroupAll(group: GroupedCard) {
    const currentlyCheckedUnits = getGroupCheckedUnits(group);
    const shouldCheckAll = currentlyCheckedUnits < group.totalUnits;

    setEntriesMap((prev) => {
      const next = { ...prev };
      for (const item of group.items) {
        next[item.id] = { ...next[item.id], checked: shouldCheckAll };
      }
      return next;
    });

    if (group.items.length === 1 && group.items[0].quantity > 1) {
      const item = group.items[0];
      setPartialQtyMap((prev) => ({
        ...prev,
        [item.id]: shouldCheckAll ? item.quantity : 0,
      }));
    }
  }

  function toggleSingleItemInGroup(item: InventoryItem) {
    setEntriesMap((prev) => ({
      ...prev,
      [item.id]: { ...prev[item.id], checked: !prev[item.id]?.checked },
    }));
  }

  function setSingleRowCheckedQty(item: InventoryItem, nextQty: number) {
    const clamped = Math.max(0, Math.min(item.quantity, nextQty));
    setPartialQtyMap((prev) => ({ ...prev, [item.id]: clamped }));
    setEntriesMap((prev) => ({
      ...prev,
      [item.id]: {
        ...prev[item.id],
        checked: clamped > 0,
        notes:
          clamped > 0 && clamped < item.quantity
            ? `Dicek ${clamped} dari ${item.quantity} ${item.unit}`
            : prev[item.id]?.notes.startsWith('Dicek ')
            ? ''
            : prev[item.id]?.notes ?? '',
      },
    }));
  }

  function updateGroupCondition(group: GroupedCard, condition: InventoryCondition) {
    setEntriesMap((prev) => {
      const next = { ...prev };
      for (const item of group.items) {
        next[item.id] = { ...next[item.id], condition };
      }
      return next;
    });
  }

  function updateGroupNotes(group: GroupedCard, notes: string) {
    setEntriesMap((prev) => {
      const next = { ...prev };
      for (const item of group.items) {
        next[item.id] = { ...next[item.id], notes };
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
    setPartialQtyMap((prev) => {
      const next = { ...prev };
      for (const g of visibleCards) {
        for (const item of g.items) {
          if (item.quantity > 1) {
            next[item.id] = checked ? item.quantity : 0;
          }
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

      const issueCount = entriesToSubmit.filter((x) => x.condition !== 'BAIK').length;
      setSubmittedSummary({
        weekLabel: computedWeekLabel,
        inspectorName: inspectorName.trim(),
        totalUnits: totalUnitsAll,
        checkedUnits: checkedUnitsAll,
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
    setPartialQtyMap((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(next)) {
        next[key] = 0;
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
                <span className="text-ink-muted">Total Unit Dicek:</span>{' '}
                <strong className="text-emerald-700">
                  {submittedSummary.checkedUnits} / {submittedSummary.totalUnits} unit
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
                <span>Buka Dashboard Admin</span>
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
            <div className="flex items-center justify-between gap-3">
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
                className="text-xs font-semibold text-ink-secondary hover:text-navy underline shrink-0"
              >
                Dashboard
              </Link>
            </div>
            <p className="text-xs text-ink-secondary">
              Isi nama petugas pemeriksa, lalu centang jumlah unit barang yang ada dan sesuai kondisi fisiknya.
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-status-red font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Section 1: Inspector & Date Only */}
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
              2. Daftar Barang ({checkedUnitsAll} / {totalUnitsAll} unit dicentang · {visibleCards.length} jenis barang)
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

        {/* Section 3: Grouped Item Cards */}
        <div className="space-y-3">
          {visibleCards.map((group, idx) => {
            const firstItem = group.items[0];
            const firstEntry = entriesMap[firstItem.id];
            const checkedUnits = getGroupCheckedUnits(group);
            const allChecked = checkedUnits === group.totalUnits && group.totalUnits > 0;
            const partialChecked = checkedUnits > 0 && checkedUnits < group.totalUnits;
            const isMultiRow = group.items.length > 1;
            const isSingleRowMultiQty = group.items.length === 1 && firstItem.quantity > 1;

            return (
              <div
                key={group.groupKey}
                className={`bg-white border rounded-2xl p-4 sm:p-5 shadow-card transition-colors ${
                  allChecked
                    ? 'border-emerald-300 bg-emerald-50/30'
                    : partialChecked
                    ? 'border-amber-300 bg-amber-50/20'
                    : 'border-surface-border'
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggleGroupAll(group)}
                    className="mt-0.5 p-1 rounded-lg hover:bg-surface-muted shrink-0"
                    aria-label={`Centang ${group.name}`}
                  >
                    {allChecked ? (
                      <CheckSquare className="w-6 h-6 text-emerald-600" strokeWidth={2} />
                    ) : partialChecked ? (
                      <MinusSquare className="w-6 h-6 text-amber-600" strokeWidth={2} />
                    ) : (
                      <Square className="w-6 h-6 text-stone-400" strokeWidth={1.75} />
                    )}
                  </button>

                  <div className="flex-1 min-w-0 space-y-2.5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-mono text-ink-muted">
                          #{idx + 1}
                        </span>
                        <span className="text-sm font-extrabold text-navy">
                          {group.name}
                        </span>
                        <span
                          className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                            allChecked
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : partialChecked
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-surface-muted text-ink border-surface-border'
                          }`}
                        >
                          {checkedUnits} / {group.totalUnits} {group.unit} dicek
                        </span>
                      </div>

                      {group.specification && (
                        <p className="text-xs text-ink-secondary mt-0.5">{group.specification}</p>
                      )}

                      <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1 text-[11px] text-ink-muted">
                        <span>
                          Lokasi:{' '}
                          <strong className="text-ink">
                            {group.locations.length > 0 ? group.locations.join(', ') : '-'}
                          </strong>
                        </span>
                        {!isMultiRow && (
                          <span>
                            Kode:{' '}
                            <strong
                              className={
                                firstItem.itemCode &&
                                firstItem.itemCode.toLowerCase() !== 'belum ada'
                                  ? 'font-mono text-ink'
                                  : 'italic font-normal'
                              }
                            >
                              {firstItem.itemCode || 'Belum ada'}
                            </strong>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Multi-row group: clickable unit/NUP chips */}
                    {isMultiRow && (
                      <div className="pt-1 flex flex-wrap gap-1.5">
                        {group.items.map((item, unitIdx) => {
                          const isItemChecked = Boolean(entriesMap[item.id]?.checked);
                          const label = extractShortCodeLabel(item.itemCode, unitIdx);
                          const locHint =
                            item.location && item.location !== '-' && group.locations.length > 1
                              ? ` (${item.location})`
                              : '';
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => toggleSingleItemInGroup(item)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors ${
                                isItemChecked
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-surface-muted/70 text-ink-secondary border-surface-border hover:border-navy/40'
                              }`}
                            >
                              {isItemChecked ? (
                                <CheckSquare className="w-3.5 h-3.5" />
                              ) : (
                                <Square className="w-3.5 h-3.5" />
                              )}
                              <span>
                                {label}
                                {locHint}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Single-row multi-qty item: +/- unit stepper */}
                    {isSingleRowMultiQty && (
                      <div className="pt-1 flex items-center gap-2">
                        <span className="text-[11px] font-semibold text-ink-secondary">
                          Jumlah unit dicek:
                        </span>
                        <div className="inline-flex items-center border border-surface-border rounded-xl bg-surface-muted/50 overflow-hidden">
                          <button
                            type="button"
                            onClick={() =>
                              setSingleRowCheckedQty(
                                firstItem,
                                (partialQtyMap[firstItem.id] ?? 0) - 1
                              )
                            }
                            className="p-1.5 hover:bg-surface-muted text-navy"
                            aria-label="Kurangi unit"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <input
                            type="number"
                            min={0}
                            max={firstItem.quantity}
                            value={partialQtyMap[firstItem.id] ?? 0}
                            onChange={(e) =>
                              setSingleRowCheckedQty(firstItem, Number(e.target.value))
                            }
                            className="w-12 text-center text-xs font-bold text-navy bg-transparent focus:outline-none tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setSingleRowCheckedQty(
                                firstItem,
                                (partialQtyMap[firstItem.id] ?? 0) + 1
                              )
                            }
                            className="p-1.5 hover:bg-surface-muted text-navy"
                            aria-label="Tambah unit"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-[11px] text-ink-muted">
                          dari {firstItem.quantity} {firstItem.unit}
                        </span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      <select
                        value={firstEntry?.condition ?? 'BAIK'}
                        onChange={(e) =>
                          updateGroupCondition(group, e.target.value as InventoryCondition)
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
                        value={firstEntry?.notes ?? ''}
                        onChange={(e) => updateGroupNotes(group, e.target.value)}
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
