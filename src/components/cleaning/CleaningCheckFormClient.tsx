'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  CheckSquare,
  Square,
  MinusSquare,
  CheckCircle2,
  Sparkles,
  Search,
  Send,
  AlertCircle,
  RotateCcw,
  ArrowLeft,
  Loader2,
} from 'lucide-react';
import type {
  CleaningCheckEntry,
  CleaningShift,
  CleaningStatus,
  CleaningTask,
} from '@/types/portal';
import { CLEANING_SHIFTS, CLEANING_STATUSES } from '@/lib/constants';

interface AreaGroup {
  areaKey: string;
  area: string;
  tasks: CleaningTask[];
}

export function CleaningCheckFormClient({ initialTasks }: { initialTasks: CleaningTask[] }) {
  const today = new Date().toISOString().slice(0, 10);

  const [officerName, setOfficerName] = useState('');
  const [checkDate, setCheckDate] = useState(today);
  const [shift, setShift] = useState<CleaningShift>('Pagi');
  const [search, setSearch] = useState('');
  const [generalNotes, setGeneralNotes] = useState('');

  const [entriesMap, setEntriesMap] = useState<Record<string, CleaningCheckEntry>>(() => {
    const map: Record<string, CleaningCheckEntry> = {};
    for (const task of initialTasks) {
      map[task.id] = {
        taskId: task.id,
        taskNo: task.taskNo,
        area: task.area,
        taskName: task.taskName,
        frequency: task.frequency,
        checked: false,
        status: 'BERSIH',
        notes: task.notes || '',
      };
    }
    return map;
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedSummary, setSubmittedSummary] = useState<{
    checkDate: string;
    shift: CleaningShift;
    officerName: string;
    totalTasks: number;
    completedCount: number;
    issueCount: number;
  } | null>(null);

  const groupedAreas = useMemo<AreaGroup[]>(() => {
    const map = new Map<string, AreaGroup>();
    for (const task of initialTasks) {
      const key = task.area.trim().toLowerCase() || 'lainnya';
      const existing = map.get(key);
      if (existing) {
        existing.tasks.push(task);
      } else {
        map.set(key, {
          areaKey: key,
          area: task.area || 'LAINNYA',
          tasks: [task],
        });
      }
    }
    return Array.from(map.values());
  }, [initialTasks]);

  const visibleGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return groupedAreas;
    return groupedAreas
      .map((g) => {
        if (g.area.toLowerCase().includes(q)) return g;
        const matched = g.tasks.filter(
          (t) =>
            t.taskName.toLowerCase().includes(q) ||
            t.frequency.toLowerCase().includes(q) ||
            t.notes.toLowerCase().includes(q)
        );
        return matched.length > 0 ? { ...g, tasks: matched } : null;
      })
      .filter((g): g is AreaGroup => g !== null);
  }, [groupedAreas, search]);

  const totalCheckedRows = useMemo(
    () => initialTasks.filter((t) => entriesMap[t.id]?.checked).length,
    [initialTasks, entriesMap]
  );

  function updateEntry(taskId: string, patch: Partial<CleaningCheckEntry>) {
    setEntriesMap((prev) => ({
      ...prev,
      [taskId]: { ...prev[taskId], ...patch },
    }));
  }

  function toggleAreaAll(group: AreaGroup) {
    const allChecked = group.tasks.every((t) => entriesMap[t.id]?.checked);
    setEntriesMap((prev) => {
      const next = { ...prev };
      for (const task of group.tasks) {
        next[task.id] = {
          ...next[task.id],
          checked: !allChecked,
          status: !allChecked ? 'BERSIH' : next[task.id].status,
        };
      }
      return next;
    });
  }

  function handleCheckAllVisible(checked: boolean) {
    setEntriesMap((prev) => {
      const next = { ...prev };
      for (const g of visibleGroups) {
        for (const task of g.tasks) {
          next[task.id] = {
            ...next[task.id],
            checked,
            status: checked ? 'BERSIH' : next[task.id].status,
          };
        }
      }
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!officerName.trim()) {
      setError('Nama petugas piket wajib diisi.');
      return;
    }

    const entriesToSubmit = initialTasks.map((t) => entriesMap[t.id]).filter(Boolean);

    setSubmitting(true);
    try {
      const res = await fetch('/api/cleaning/check-reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          checkDate,
          shift,
          officerName: officerName.trim(),
          generalNotes: generalNotes.trim(),
          entries: entriesToSubmit,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? 'Gagal mengirim laporan kebersihan.');
        return;
      }

      const completedCount = entriesToSubmit.filter(
        (x) => x.checked && x.status === 'BERSIH'
      ).length;
      const issueCount = entriesToSubmit.length - completedCount;
      setSubmittedSummary({
        checkDate,
        shift,
        officerName: officerName.trim(),
        totalTasks: entriesToSubmit.length,
        completedCount,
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
        next[key] = { ...next[key], checked: false, status: 'BERSIH' };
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
                Laporan Kebersihan &amp; Piket Terkirim
              </h1>
              <p className="text-sm text-ink-secondary mt-1">
                Data ceklis kebersihan telah tersimpan ke sistem dan langsung masuk ke Riwayat Cek Kebersihan pada Dashboard Admin.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-surface-muted border border-surface-border text-xs space-y-1.5">
              <div>
                <span className="text-ink-muted">Petugas Piket:</span>{' '}
                <strong className="text-navy">{submittedSummary.officerName}</strong>
              </div>
              <div>
                <span className="text-ink-muted">Tanggal &amp; Shift:</span>{' '}
                <strong className="text-navy">
                  {submittedSummary.checkDate} ({submittedSummary.shift})
                </strong>
              </div>
              <div>
                <span className="text-ink-muted">Bersih &amp; Selesai:</span>{' '}
                <strong className="text-emerald-700">
                  {submittedSummary.completedCount} / {submittedSummary.totalTasks} tugas
                </strong>
              </div>
              <div>
                <span className="text-ink-muted">Belum / Perlu Perhatian:</span>{' '}
                <strong className="text-amber-700">{submittedSummary.issueCount} tugas</strong>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={handleResetForm}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-navy hover:bg-navy-light text-white text-xs font-bold rounded-xl"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Isi Piket Baru</span>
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
        {/* Header Card */}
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
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Formulir Piket &amp; Kebersihan Kantor</span>
                  </div>
                  <h1 className="text-lg sm:text-xl font-extrabold text-navy leading-tight">
                    Ceklis Kebersihan Kantor DPD RI PBD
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
              Isi nama petugas piket, pilih tanggal &amp; shift, lalu centang setiap tugas kebersihan sesuai area ruangan.
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-status-red font-medium">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Section 1: Officer, Date & Shift */}
        <div className="bg-white border border-surface-border rounded-2xl shadow-card p-5 sm:p-6 space-y-4">
          <div className="text-xs font-extrabold uppercase tracking-wider text-navy">
            1. Informasi Petugas Piket
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">
                Nama Petugas Piket <span className="text-status-red">*</span>
              </label>
              <input
                type="text"
                required
                value={officerName}
                onChange={(e) => setOfficerName(e.target.value)}
                placeholder="Tulis nama Anda..."
                className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">
                Tanggal Piket <span className="text-status-red">*</span>
              </label>
              <input
                type="date"
                required
                value={checkDate}
                onChange={(e) => setCheckDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-ink mb-1.5">
                Shift / Waktu <span className="text-status-red">*</span>
              </label>
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value as CleaningShift)}
                className="w-full px-3.5 py-2.5 text-sm font-semibold bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
              >
                {CLEANING_SHIFTS.map((s) => (
                  <option key={s} value={s}>
                    Shift {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Section 2: Checklist Controls */}
        <div className="bg-white border border-surface-border rounded-2xl shadow-card p-4 sm:p-5 space-y-3 sticky top-2 z-20">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-navy">
              2. Daftar Tugas Kebersihan ({totalCheckedRows} / {initialTasks.length} tugas dicentang)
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
              placeholder="Cari ruangan, area, atau tugas kebersihan..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
            />
          </div>
        </div>

        {/* Section 3: 1 Card per Area / Ruangan */}
        <div className="space-y-3">
          {visibleGroups.map((group) => {
            const checkedInGroup = group.tasks.filter((t) => entriesMap[t.id]?.checked).length;
            const allChecked = checkedInGroup === group.tasks.length && group.tasks.length > 0;
            const partialChecked = checkedInGroup > 0 && checkedInGroup < group.tasks.length;

            return (
              <div
                key={group.areaKey}
                className={`bg-white border rounded-2xl shadow-card overflow-hidden transition-colors ${
                  allChecked
                    ? 'border-emerald-300'
                    : partialChecked
                    ? 'border-amber-300'
                    : 'border-surface-border'
                }`}
              >
                <div className="px-4 py-3 bg-surface-muted/60 border-b border-surface-border flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleAreaAll(group)}
                      className="p-0.5 rounded hover:bg-surface-muted shrink-0"
                      aria-label={`Centang semua area ${group.area}`}
                    >
                      {allChecked ? (
                        <CheckSquare className="w-5 h-5 text-emerald-600" strokeWidth={2} />
                      ) : partialChecked ? (
                        <MinusSquare className="w-5 h-5 text-amber-600" strokeWidth={2} />
                      ) : (
                        <Square className="w-5 h-5 text-stone-400" strokeWidth={1.75} />
                      )}
                    </button>
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="text-sm font-extrabold text-navy">{group.area}</span>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${
                          allChecked
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : partialChecked
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-white text-ink border-surface-border'
                        }`}
                      >
                        {checkedInGroup} / {group.tasks.length} tugas
                      </span>
                    </div>
                  </div>
                </div>

                <div className="divide-y divide-surface-border">
                  {group.tasks.map((task) => {
                    const entry = entriesMap[task.id];
                    if (!entry) return null;

                    return (
                      <div
                        key={entry.taskId}
                        className={`p-4 transition-colors ${
                          entry.checked ? 'bg-emerald-50/35' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() =>
                              updateEntry(entry.taskId, {
                                checked: !entry.checked,
                                status: !entry.checked ? 'BERSIH' : entry.status,
                              })
                            }
                            className="mt-0.5 p-1 rounded-lg hover:bg-surface-muted shrink-0"
                            aria-label={`Centang ${entry.taskName}`}
                          >
                            {entry.checked ? (
                              <CheckSquare className="w-6 h-6 text-emerald-600" strokeWidth={2} />
                            ) : (
                              <Square className="w-6 h-6 text-stone-400" strokeWidth={1.75} />
                            )}
                          </button>

                          <div className="flex-1 min-w-0 space-y-2.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[11px] font-mono text-ink-muted">
                                #{entry.taskNo}
                              </span>
                              <span className="text-sm font-bold text-navy">
                                {entry.taskName}
                              </span>
                              <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-surface-muted text-ink-secondary">
                                {entry.frequency}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
                              <select
                                value={entry.status}
                                onChange={(e) =>
                                  updateEntry(entry.taskId, {
                                    status: e.target.value as CleaningStatus,
                                  })
                                }
                                className="px-3 py-2 text-xs font-semibold bg-surface-muted/60 border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                              >
                                {CLEANING_STATUSES.map((s) => (
                                  <option key={s} value={s}>
                                    Kondisi: {s}
                                  </option>
                                ))}
                              </select>

                              <input
                                type="text"
                                value={entry.notes}
                                onChange={(e) =>
                                  updateEntry(entry.taskId, { notes: e.target.value })
                                }
                                placeholder="Catatan (opsional, misal: sabun/tisu habis)..."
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
              Catatan Umum Piket Hari Ini (Opsional)
            </label>
            <textarea
              rows={2}
              value={generalNotes}
              onChange={(e) => setGeneralNotes(e.target.value)}
              placeholder="Contoh: Semua ruangan sudah bersih, stok tisu & cairan pel perlu dibeli..."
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
              {submitting ? 'Mengirim Laporan...' : 'Kirim Laporan Kebersihan'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
