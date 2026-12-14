'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  Pencil,
  Trash2,
  FileSpreadsheet,
  FileText,
  ExternalLink,
  CheckSquare,
  Search,
  AlertTriangle,
  X,
  Copy,
  Check,
  Eye,
  Loader2,
} from 'lucide-react';
import type {
  CleaningCheckEntry,
  CleaningCheckReport,
  CleaningFrequency,
  CleaningShift,
  CleaningStatus,
  CleaningTask,
} from '@/types/portal';
import {
  CLEANING_AREAS,
  CLEANING_FREQUENCIES,
  CLEANING_SHIFTS,
  CLEANING_STATUSES,
} from '@/lib/constants';
import { formatIndonesianDate } from '@/lib/utils';
import {
  exportCleaningReportToPdf,
  exportMonthlyCleaningReportsToPdf,
} from '@/lib/pdf/cleaning-pdf';
import {
  exportCleaningReportToExcel,
  exportMonthlyCleaningReportsToExcel,
} from '@/lib/excel/cleaning-excel';
import { formatMonthKeyLabel } from '@/lib/excel/inventory-excel';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

const SETUP_SQL_SNIPPET = `CREATE TABLE IF NOT EXISTS public.cleaning_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_no INT NOT NULL DEFAULT 1,
  area TEXT NOT NULL,
  task_name TEXT NOT NULL,
  frequency TEXT NOT NULL DEFAULT 'HARIAN' CHECK (
    frequency IN ('HARIAN', 'MINGGUAN', 'KONDISIONAL')
  ),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.cleaning_check_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  check_date TEXT NOT NULL,
  shift TEXT NOT NULL DEFAULT 'Pagi',
  officer_name TEXT NOT NULL,
  total_tasks INT NOT NULL DEFAULT 0,
  completed_count INT NOT NULL DEFAULT 0,
  issue_count INT NOT NULL DEFAULT 0,
  general_notes TEXT NOT NULL DEFAULT '',
  entries JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.cleaning_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cleaning_check_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Publik dapat membaca tugas kebersihan"
  ON public.cleaning_tasks FOR SELECT
  USING (true);

CREATE POLICY "Admin dapat mengelola tugas kebersihan"
  ON public.cleaning_tasks FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Publik dapat mengirim laporan kebersihan"
  ON public.cleaning_check_reports FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admin dapat mengelola laporan kebersihan"
  ON public.cleaning_check_reports FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);`;

function getFrequencyBadgeClass(freq: CleaningFrequency): string {
  switch (freq) {
    case 'HARIAN':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'MINGGUAN':
      return 'bg-navy-subtle text-navy border-navy/20';
    default:
      return 'bg-amber-50 text-amber-800 border-amber-200';
  }
}

export function CleaningTab({
  tasks,
  setTasks,
  checkReports,
  setCheckReports,
  needsTableSetup,
  onNotify,
}: {
  tasks: CleaningTask[];
  setTasks: React.Dispatch<React.SetStateAction<CleaningTask[]>>;
  checkReports: CleaningCheckReport[];
  setCheckReports: React.Dispatch<React.SetStateAction<CleaningCheckReport[]>>;
  needsTableSetup: boolean;
  onNotify: (msg: string) => void;
}) {
  const [subTab, setSubTab] = useState<'master' | 'riwayat'>('master');
  const [copiedFormLink, setCopiedFormLink] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const [search, setSearch] = useState('');
  const [filterArea, setFilterArea] = useState<string>('Semua');
  const [filterFreq, setFilterFreq] = useState<string>('Semua');

  const [confirmDelete, setConfirmDelete] = useState<
    | { type: 'task'; task: CleaningTask }
    | { type: 'report'; report: CleaningCheckReport }
    | null
  >(null);
  const [deletingTarget, setDeletingTarget] = useState(false);

  // Task Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<CleaningTask | null>(null);
  const [formArea, setFormArea] = useState('RUANG KERJA');
  const [formTaskName, setFormTaskName] = useState('');
  const [formFreq, setFormFreq] = useState<CleaningFrequency>('HARIAN');
  const [formNotes, setFormNotes] = useState('');
  const [savingForm, setSavingForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // View/Edit Report Modal
  const [viewingReport, setViewingReport] = useState<CleaningCheckReport | null>(null);
  const [reportDate, setReportDate] = useState('');
  const [reportShift, setReportShift] = useState<CleaningShift>('Pagi');
  const [reportOfficer, setReportOfficer] = useState('');
  const [reportNotes, setReportNotes] = useState('');
  const [reportEntries, setReportEntries] = useState<CleaningCheckEntry[]>([]);
  const [reportSearch, setReportSearch] = useState('');
  const [reportStatusFilter, setReportStatusFilter] = useState<'Semua' | 'Bersih' | 'Bermasalah'>(
    'Semua'
  );
  const [savingReport, setSavingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  // Monthly Export
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  const [exportingKey, setExportingKey] = useState<string | null>(null);

  const areaOptions = useMemo(() => {
    const set = new Set<string>(CLEANING_AREAS);
    for (const t of tasks) {
      if (t.area && t.area.trim()) {
        set.add(t.area.trim());
      }
    }
    return Array.from(set);
  }, [tasks]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const areaCount = new Set(tasks.map((t) => t.area.trim().toLowerCase())).size;
    const dailyCount = tasks.filter((t) => t.frequency === 'HARIAN').length;
    const weeklyCount = tasks.filter((t) => t.frequency === 'MINGGUAN').length;
    return { total, areaCount, dailyCount, weeklyCount };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (filterArea !== 'Semua' && t.area !== filterArea) return false;
      if (filterFreq !== 'Semua' && t.frequency !== filterFreq) return false;
      if (!q) return true;
      return (
        t.area.toLowerCase().includes(q) ||
        t.taskName.toLowerCase().includes(q) ||
        t.notes.toLowerCase().includes(q)
      );
    });
  }, [tasks, search, filterArea, filterFreq]);

  const availableMonths = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of checkReports) {
      const key = (r.checkDate || '').slice(0, 7);
      if (/^\d{4}-\d{2}$/.test(key)) {
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([key, count]) => ({
        key,
        label: formatMonthKeyLabel(key),
        count,
      }));
  }, [checkReports]);

  const activeMonthKey = useMemo(() => {
    if (selectedMonth && availableMonths.some((m) => m.key === selectedMonth)) {
      return selectedMonth;
    }
    return availableMonths[0]?.key ?? '';
  }, [selectedMonth, availableMonths]);

  const monthlyReports = useMemo(() => {
    if (!activeMonthKey) return [];
    return checkReports.filter((r) => (r.checkDate || '').startsWith(activeMonthKey));
  }, [checkReports, activeMonthKey]);

  const filteredReportEntries = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    return reportEntries.filter((entry) => {
      const isGood = entry.checked && entry.status === 'BERSIH';
      if (reportStatusFilter === 'Bersih' && !isGood) return false;
      if (reportStatusFilter === 'Bermasalah' && isGood) return false;
      if (!q) return true;
      return (
        entry.area.toLowerCase().includes(q) ||
        entry.taskName.toLowerCase().includes(q) ||
        (entry.notes || '').toLowerCase().includes(q)
      );
    });
  }, [reportEntries, reportSearch, reportStatusFilter]);

  function openCreateModal() {
    setEditingTask(null);
    setFormArea('RUANG KERJA');
    setFormTaskName('');
    setFormFreq('HARIAN');
    setFormNotes('');
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(task: CleaningTask) {
    setEditingTask(task);
    setFormArea(task.area);
    setFormTaskName(task.taskName);
    setFormFreq(task.frequency);
    setFormNotes(task.notes || '');
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSaveForm(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSavingForm(true);

    const payload = {
      area: formArea.trim(),
      taskName: formTaskName.trim(),
      frequency: formFreq,
      notes: formNotes.trim(),
    };

    try {
      if (editingTask) {
        const res = await fetch(`/api/cleaning/${editingTask.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok) {
          setFormError(json.error ?? 'Gagal memperbarui tugas kebersihan.');
          return;
        }
        setTasks((prev) =>
          prev.map((row) => (row.id === editingTask.id ? (json.data as CleaningTask) : row))
        );
        setModalOpen(false);
        onNotify(`Tugas "${(json.data as CleaningTask).taskName}" diperbarui.`);
      } else {
        const res = await fetch('/api/cleaning', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok) {
          setFormError(json.error ?? 'Gagal menambah tugas kebersihan.');
          return;
        }
        setTasks((prev) => [...prev, json.data as CleaningTask]);
        setModalOpen(false);
        onNotify(`Tugas "${(json.data as CleaningTask).taskName}" ditambahkan.`);
      }
    } catch {
      setFormError('Gagal menghubungi server.');
    } finally {
      setSavingForm(false);
    }
  }

  function openReportModal(report: CleaningCheckReport) {
    setViewingReport(report);
    setReportDate(report.checkDate);
    setReportShift(report.shift);
    setReportOfficer(report.officerName);
    setReportNotes(report.generalNotes || '');
    setReportEntries(report.entries.map((e) => ({ ...e })));
    setReportSearch('');
    setReportStatusFilter('Semua');
    setReportError(null);
  }

  function updateReportEntry(taskId: string, patch: Partial<CleaningCheckEntry>) {
    setReportEntries((prev) =>
      prev.map((e) => (e.taskId === taskId ? { ...e, ...patch } : e))
    );
  }

  async function handleSaveReport(e: React.FormEvent) {
    e.preventDefault();
    if (!viewingReport) return;
    setReportError(null);
    setSavingReport(true);
    try {
      const res = await fetch(`/api/cleaning/check-reports/${viewingReport.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          checkDate: reportDate,
          shift: reportShift,
          officerName: reportOfficer,
          generalNotes: reportNotes,
          entries: reportEntries,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.data) {
        setReportError(json.error ?? 'Gagal menyimpan perubahan laporan.');
        return;
      }
      const updated = json.data as CleaningCheckReport;
      setCheckReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setViewingReport(null);
      onNotify(`Laporan piket tanggal ${formatIndonesianDate(updated.checkDate)} diperbarui.`);
    } catch {
      setReportError('Gagal menghubungi server.');
    } finally {
      setSavingReport(false);
    }
  }

  async function handleExportSingleExcel(report: CleaningCheckReport) {
    setExportingKey(`single-${report.id}`);
    try {
      await exportCleaningReportToExcel(report);
      onNotify(
        `Laporan piket tanggal ${formatIndonesianDate(report.checkDate)} berhasil di-export ke Excel (.xlsx).`
      );
    } catch {
      onNotify('Gagal membuat file Excel kebersihan.');
    } finally {
      setExportingKey(null);
    }
  }

  async function handleExportMonthlyExcel() {
    if (!activeMonthKey || monthlyReports.length === 0) return;
    setExportingKey('monthly');
    try {
      await exportMonthlyCleaningReportsToExcel(monthlyReports, activeMonthKey);
      onNotify(
        `Rekap Excel kebersihan ${formatMonthKeyLabel(activeMonthKey)} (${monthlyReports.length} tab form + 1 tab rekap) berhasil diunduh.`
      );
    } catch {
      onNotify('Gagal membuat file Excel bulanan kebersihan.');
    } finally {
      setExportingKey(null);
    }
  }

  function handleExportMonthlyPdf() {
    if (!activeMonthKey || monthlyReports.length === 0) return;
    exportMonthlyCleaningReportsToPdf(monthlyReports, activeMonthKey);
    onNotify(
      `Rekap PDF kebersihan ${formatMonthKeyLabel(activeMonthKey)} (${monthlyReports.length} laporan) berhasil diunduh.`
    );
  }

  async function handleCopySql() {
    await navigator.clipboard.writeText(SETUP_SQL_SNIPPET);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  }

  async function handleCopyFormLink() {
    const url = `${window.location.origin}/cek-kebersihan`;
    await navigator.clipboard.writeText(url);
    setCopiedFormLink(true);
    onNotify('Link Form Cek Kebersihan (/cek-kebersihan) disalin ke clipboard.');
    setTimeout(() => setCopiedFormLink(false), 2500);
  }

  async function executeConfirmedDelete() {
    if (!confirmDelete) return;
    setDeletingTarget(true);
    try {
      if (confirmDelete.type === 'task') {
        const { task } = confirmDelete;
        const res = await fetch(`/api/cleaning/${task.id}`, { method: 'DELETE' });
        if (res.ok) {
          setTasks((prev) => prev.filter((row) => row.id !== task.id));
          onNotify(`Tugas "${task.taskName}" dihapus.`);
        } else {
          onNotify('Gagal menghapus tugas kebersihan.');
        }
      } else {
        const { report } = confirmDelete;
        const dateLabel = formatIndonesianDate(report.checkDate);
        const res = await fetch(`/api/cleaning/check-reports/${report.id}`, {
          method: 'DELETE',
        });
        if (res.ok) {
          setCheckReports((prev) => prev.filter((r) => r.id !== report.id));
          onNotify(`Riwayat piket tanggal ${dateLabel} dihapus.`);
        } else {
          onNotify('Gagal menghapus riwayat piket.');
        }
      }
      setConfirmDelete(null);
    } catch {
      onNotify('Gagal menghubungi server.');
    } finally {
      setDeletingTarget(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Quick Link Banner */}
      <div className="bg-white border border-surface-border rounded-2xl p-4 sm:p-5 shadow-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-navy text-gold flex items-center justify-center shrink-0">
            <CheckSquare className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div>
            <div className="text-sm font-extrabold text-navy">
              Formulir Cek Kebersihan &amp; Piket Kantor (Gaya Google Form)
            </div>
            <p className="text-xs text-ink-secondary mt-0.5">
              Bagikan link{' '}
              <code className="font-mono bg-surface-muted px-1.5 py-0.5 rounded">
                /cek-kebersihan
              </code>{' '}
              ke petugas piket untuk ceklis kebersihan ruangan dari HP atau laptop.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyFormLink}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-surface-border hover:bg-surface-muted text-navy text-xs font-semibold rounded-xl transition-colors"
          >
            {copiedFormLink ? (
              <Check className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copiedFormLink ? 'Link Tersalin' : 'Salin Link Form'}</span>
          </button>
          <Link
            href="/cek-kebersihan"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-navy hover:bg-navy-light text-white text-xs font-bold rounded-xl shadow-sm transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-gold" />
            <span>Buka Form Cek</span>
          </Link>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-surface-border pb-3">
        <button
          type="button"
          onClick={() => setSubTab('master')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-colors ${
            subTab === 'master'
              ? 'bg-navy text-white shadow-sm'
              : 'bg-white border border-surface-border text-ink-secondary hover:text-navy'
          }`}
        >
          Manajemen Tugas ({tasks.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('riwayat')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-colors ${
            subTab === 'riwayat'
              ? 'bg-navy text-white shadow-sm'
              : 'bg-white border border-surface-border text-ink-secondary hover:text-navy'
          }`}
        >
          Riwayat Cek Kebersihan ({checkReports.length})
        </button>
      </div>

      {needsTableSetup && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" strokeWidth={1.75} />
              <div>
                <div className="text-sm font-bold">
                  Tabel <code className="font-mono">cleaning_tasks</code> &amp;{' '}
                  <code className="font-mono">cleaning_check_reports</code> belum dibuat di Supabase
                </div>
                <p className="text-xs text-amber-800 mt-0.5">
                  Saat ini menampilkan pratinjau {tasks.length} tugas standar kantor. Jalankan SQL berikut sekali di{' '}
                  <strong>Supabase Dashboard → SQL Editor</strong> agar data piket tersimpan permanen.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopySql}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-amber-900 hover:bg-amber-800 text-white text-xs font-semibold rounded-xl shrink-0 transition-colors"
            >
              {copiedSql ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedSql ? 'SQL Tersalin' : 'Salin SQL'}</span>
            </button>
          </div>
        </div>
      )}

      {subTab === 'riwayat' ? (
        <div className="space-y-4">
          {checkReports.length > 0 && availableMonths.length > 0 && (
            <div className="bg-white border border-surface-border rounded-2xl p-4 sm:p-5 shadow-card flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div>
                <div className="text-sm font-extrabold text-navy">
                  Export Rekap Bulanan Kebersihan (Multi Tab Sheet)
                </div>
                <p className="text-xs text-ink-secondary mt-0.5">
                  Gabungkan semua laporan piket dalam 1 bulan ke 1 file Excel (.xlsx):{' '}
                  <strong className="text-navy">1 form piket = 1 tab sheet terpisah</strong> ditambah 1 tab{' '}
                  <span className="font-semibold">Rekap Bulanan</span>.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  value={activeMonthKey}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="px-3 py-2 text-xs font-bold text-navy bg-surface-muted/60 border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                >
                  {availableMonths.map((m) => (
                    <option key={m.key} value={m.key}>
                      {m.label} ({m.count} laporan)
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={exportingKey === 'monthly' || monthlyReports.length === 0}
                  onClick={handleExportMonthlyExcel}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold rounded-xl shadow-sm transition-colors"
                >
                  {exportingKey === 'monthly' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                  )}
                  <span>Excel Bulanan (.xlsx)</span>
                </button>
                <button
                  type="button"
                  disabled={monthlyReports.length === 0}
                  onClick={handleExportMonthlyPdf}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-bold rounded-xl shadow-sm transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>PDF Bulanan</span>
                </button>
              </div>
            </div>
          )}

          <div className="bg-white border border-surface-border rounded-2xl shadow-card overflow-hidden">
            {checkReports.length === 0 ? (
              <div className="p-10 text-center space-y-3">
                <CheckSquare className="w-10 h-10 text-ink-muted mx-auto" strokeWidth={1.5} aria-hidden="true" />
                <div className="text-sm font-bold text-navy">
                  Belum Ada Laporan Cek Kebersihan
                </div>
                <p className="text-xs text-ink-secondary max-w-md mx-auto">
                  Saat petugas piket mengisi formulir di{' '}
                  <code className="font-mono">/cek-kebersihan</code> dan mengirim laporan, riwayatnya akan muncul di sini dan siap di-export ke Excel &amp; PDF.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-surface-muted/70 border-b border-surface-border text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                      <th className="py-3.5 px-4">Tanggal Piket</th>
                      <th className="py-3.5 px-4">Shift</th>
                      <th className="py-3.5 px-4">Petugas Piket</th>
                      <th className="py-3.5 px-4">Hasil Cek</th>
                      <th className="py-3.5 px-4">Catatan Umum</th>
                      <th className="py-3.5 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-border text-xs">
                    {checkReports.map((report) => {
                      const goodCount = report.entries.filter(
                        (e) => e.checked && e.status === 'BERSIH'
                      ).length;
                      const problemCount = report.entries.length - goodCount;
                      return (
                        <tr key={report.id} className="hover:bg-surface-muted/40">
                          <td className="py-3.5 px-4 whitespace-nowrap font-bold text-navy">
                            {formatIndonesianDate(report.checkDate)}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-full bg-surface-muted border border-surface-border text-navy text-[10.5px] font-bold">
                              {report.shift}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-ink">
                            {report.officerName}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="inline-flex flex-wrap items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10.5px] font-bold">
                                {goodCount} Bersih &amp; Selesai
                              </span>
                              {problemCount > 0 && (
                                <span className="px-2 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-700 text-[10.5px] font-bold">
                                  {problemCount} Belum / Perlu Perhatian
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-ink-secondary max-w-[220px] truncate">
                            {report.generalNotes || '-'}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openReportModal(report)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-navy hover:bg-navy-light text-white text-[11px] font-bold rounded-lg transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5 text-[#E6CAA8]" />
                                <span>Lihat / Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => exportCleaningReportToPdf(report)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold rounded-lg transition-colors"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>PDF</span>
                              </button>
                              <button
                                type="button"
                                disabled={exportingKey === `single-${report.id}`}
                                onClick={() => handleExportSingleExcel(report)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-[11px] font-bold rounded-lg transition-colors"
                              >
                                {exportingKey === `single-${report.id}` ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <FileSpreadsheet className="w-3.5 h-3.5" />
                                )}
                                <span>Excel</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDelete({ type: 'report', report })}
                                title="Hapus laporan"
                                className="p-1.5 rounded-lg text-ink-secondary hover:text-status-red hover:bg-red-50 transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* KPI Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-surface-border rounded-2xl p-4 shadow-card">
              <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Total Tugas Piket
              </div>
              <div className="mt-1.5 text-2xl font-extrabold text-navy tabular-nums">
                {stats.total}
              </div>
            </div>
            <div className="bg-white border border-surface-border rounded-2xl p-4 shadow-card">
              <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Jumlah Area / Ruangan
              </div>
              <div className="mt-1.5 text-2xl font-extrabold text-navy tabular-nums">
                {stats.areaCount}
              </div>
            </div>
            <div className="bg-white border border-surface-border rounded-2xl p-4 shadow-card">
              <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Tugas Harian
              </div>
              <div className="mt-1.5 text-2xl font-extrabold text-emerald-700 tabular-nums">
                {stats.dailyCount}
              </div>
            </div>
            <div className="bg-white border border-surface-border rounded-2xl p-4 shadow-card">
              <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                Tugas Mingguan
              </div>
              <div className="mt-1.5 text-2xl font-extrabold text-amber-700 tabular-nums">
                {stats.weeklyCount}
              </div>
            </div>
          </div>

          {/* Toolbar Filter & Add */}
          <div className="bg-white border border-surface-border rounded-2xl p-4 sm:p-5 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari area, ruangan, atau nama tugas kebersihan..."
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:ring-2 focus:ring-navy/15 focus:border-navy"
                />
              </div>

              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-navy hover:bg-navy-light text-white text-xs font-bold rounded-xl shadow-sm transition-colors"
              >
                <Plus className="w-4 h-4 text-gold" strokeWidth={2} />
                <span>Tambah Tugas</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={filterArea}
                onChange={(e) => setFilterArea(e.target.value)}
                className="px-3 py-2 text-xs font-medium bg-surface-muted/50 border border-surface-border rounded-xl focus:outline-none focus:border-navy"
              >
                <option value="Semua">Semua Area / Ruangan</option>
                {areaOptions.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>

              <select
                value={filterFreq}
                onChange={(e) => setFilterFreq(e.target.value)}
                className="px-3 py-2 text-xs font-medium bg-surface-muted/50 border border-surface-border rounded-xl focus:outline-none focus:border-navy"
              >
                <option value="Semua">Semua Frekuensi</option>
                {CLEANING_FREQUENCIES.map((freq) => (
                  <option key={freq} value={freq}>
                    {freq}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Master Tasks Table */}
          <div className="bg-white border border-surface-border rounded-2xl shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-muted/70 border-b border-surface-border text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    <th className="py-3.5 px-3 w-12">No</th>
                    <th className="py-3.5 px-3 min-w-[180px]">Area / Ruangan</th>
                    <th className="py-3.5 px-3 min-w-[280px]">Tugas Kebersihan</th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Frekuensi</th>
                    <th className="py-3.5 px-3 min-w-[160px]">Keterangan</th>
                    <th className="py-3.5 px-3 text-right whitespace-nowrap">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border text-xs">
                  {filteredTasks.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-ink-muted">
                        Tidak ada tugas kebersihan yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    filteredTasks.map((task) => (
                      <tr key={task.id} className="hover:bg-surface-muted/40 transition-colors">
                        <td className="py-3 px-3 font-mono text-ink-muted tabular-nums">
                          {task.taskNo}
                        </td>
                        <td className="py-3 px-3 font-bold text-navy">{task.area}</td>
                        <td className="py-3 px-3 text-ink font-medium">{task.taskName}</td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full border text-[10.5px] font-bold ${getFrequencyBadgeClass(
                              task.frequency
                            )}`}
                          >
                            {task.frequency}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-ink-secondary">{task.notes || '-'}</td>
                        <td className="py-3 px-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(task)}
                              title="Edit tugas"
                              className="p-1.5 rounded-lg text-ink-secondary hover:text-navy hover:bg-surface-muted transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDelete({ type: 'task', task })}
                              title="Hapus tugas"
                              className="p-1.5 rounded-lg text-ink-secondary hover:text-status-red hover:bg-red-50 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Modal Tambah / Edit Tugas Kebersihan */}
      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 bg-navy-dark/70 flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-2xl shadow-elevated overflow-hidden"
          >
            <div className="bg-navy text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold">
                {editingTask ? 'Edit Tugas Kebersihan' : 'Tambah Tugas Kebersihan Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg bg-navy-dark hover:bg-navy-light text-stone-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-status-red font-medium">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                  Area / Ruangan *
                </label>
                <input
                  type="text"
                  required
                  list="cleaning-area-list"
                  value={formArea}
                  onChange={(e) => setFormArea(e.target.value)}
                  placeholder="Contoh: RUANG KERJA, TOILET, RUANG AULA"
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                />
                <datalist id="cleaning-area-list">
                  {areaOptions.map((area) => (
                    <option key={area} value={area} />
                  ))}
                </datalist>
                <p className="text-[11px] text-ink-muted mt-1">
                  Tugas dengan Area / Ruangan yang sama otomatis digabung ke 1 card di Form Piket.
                </p>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                  Nama Tugas Kebersihan *
                </label>
                <textarea
                  rows={2}
                  required
                  value={formTaskName}
                  onChange={(e) => setFormTaskName(e.target.value)}
                  placeholder="Contoh: Menyapu & mengepel seluruh lantai ruang kerja"
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                  Frekuensi *
                </label>
                <select
                  value={formFreq}
                  onChange={(e) => setFormFreq(e.target.value as CleaningFrequency)}
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                >
                  {CLEANING_FREQUENCIES.map((freq) => (
                    <option key={freq} value={freq}>
                      {freq}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                  Keterangan (Opsional)
                </label>
                <input
                  type="text"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Catatan tambahan..."
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                />
              </div>

              <div className="pt-3 border-t border-surface-border flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 border border-surface-border hover:bg-surface-muted text-ink text-xs font-semibold rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingForm}
                  className="px-5 py-2.5 bg-navy hover:bg-navy-light disabled:opacity-60 text-white text-xs font-bold rounded-xl"
                >
                  {savingForm ? 'Menyimpan...' : 'Simpan Tugas'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal View & Edit Laporan Piket */}
      {viewingReport && (
        <div
          onClick={() => setViewingReport(null)}
          className="fixed inset-0 z-50 bg-navy-dark/70 flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveReport}
            className="w-full max-w-4xl max-h-[90vh] bg-white rounded-2xl shadow-elevated overflow-hidden flex flex-col"
          >
            <div className="bg-navy text-white px-5 py-4 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-base font-extrabold">
                  Detail &amp; Edit Laporan Kebersihan
                </h3>
                <p className="text-xs text-stone-300 mt-0.5">
                  {formatIndonesianDate(viewingReport.checkDate)} • Shift {viewingReport.shift} •{' '}
                  {viewingReport.officerName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingReport(null)}
                className="p-1.5 rounded-lg bg-navy-dark hover:bg-navy-light text-stone-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              {reportError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-status-red font-medium">
                  {reportError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                    Tanggal Piket
                  </label>
                  <input
                    type="date"
                    required
                    value={reportDate}
                    onChange={(e) => setReportDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                    Shift
                  </label>
                  <select
                    value={reportShift}
                    onChange={(e) => setReportShift(e.target.value as CleaningShift)}
                    className="w-full px-3 py-2 text-xs bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                  >
                    {CLEANING_SHIFTS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                    Petugas Piket
                  </label>
                  <input
                    type="text"
                    required
                    value={reportOfficer}
                    onChange={(e) => setReportOfficer(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                    Catatan Umum
                  </label>
                  <input
                    type="text"
                    value={reportNotes}
                    onChange={(e) => setReportNotes(e.target.value)}
                    placeholder="Catatan umum piket..."
                    className="w-full px-3 py-2 text-xs bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  {(['Semua', 'Bersih', 'Bermasalah'] as const).map((f) => {
                    const active = reportStatusFilter === f;
                    const goodTotal = reportEntries.filter(
                      (e) => e.checked && e.status === 'BERSIH'
                    ).length;
                    const badTotal = reportEntries.length - goodTotal;
                    const label =
                      f === 'Semua'
                        ? `Semua (${reportEntries.length})`
                        : f === 'Bersih'
                        ? `Bersih & Selesai (${goodTotal})`
                        : `Belum / Perlu Perhatian (${badTotal})`;
                    return (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setReportStatusFilter(f)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                          active
                            ? f === 'Bersih'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : f === 'Bermasalah'
                              ? 'bg-red-600 text-white border-red-600'
                              : 'bg-navy text-white border-navy'
                            : 'bg-white text-ink-secondary border-surface-border hover:bg-surface-muted'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                <div className="relative min-w-[220px] flex-1 sm:flex-initial">
                  <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={reportSearch}
                    onChange={(e) => setReportSearch(e.target.value)}
                    placeholder="Cari ruangan atau tugas..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-surface-muted/50 focus:bg-white border border-surface-border rounded-lg focus:outline-none focus:border-navy"
                  />
                </div>
              </div>

              <div className="space-y-2">
                {filteredReportEntries.map((entry) => {
                  const isGood = entry.checked && entry.status === 'BERSIH';
                  return (
                    <div
                      key={entry.taskId}
                      className={`p-3 rounded-xl border transition-colors ${
                        isGood
                          ? 'bg-emerald-50/60 border-emerald-200'
                          : 'bg-red-50/70 border-red-200'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-extrabold ${
                                isGood ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
                              }`}
                            >
                              {isGood
                                ? 'SELESAI • BERSIH'
                                : !entry.checked
                                ? 'BELUM DIKERJAKAN'
                                : entry.status}
                            </span>
                            <span className="text-xs font-bold text-navy">{entry.area}</span>
                          </div>
                          <p className="text-xs text-ink mt-1 font-medium">{entry.taskName}</p>
                        </div>

                        <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer select-none px-2.5 py-1 rounded-lg bg-white border border-surface-border">
                          <input
                            type="checkbox"
                            checked={entry.checked}
                            onChange={(e) =>
                              updateReportEntry(entry.taskId, { checked: e.target.checked })
                            }
                            className="w-4 h-4 accent-emerald-600 rounded"
                          />
                          <span className={entry.checked ? 'text-emerald-700' : 'text-red-600'}>
                            {entry.checked ? 'Sudah' : 'Belum'}
                          </span>
                        </label>
                      </div>

                      <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <select
                          value={entry.status}
                          onChange={(e) =>
                            updateReportEntry(entry.taskId, {
                              status: e.target.value as CleaningStatus,
                            })
                          }
                          className="px-2.5 py-1.5 text-xs font-semibold bg-white border border-surface-border rounded-lg"
                        >
                          {CLEANING_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={entry.notes}
                          onChange={(e) =>
                            updateReportEntry(entry.taskId, { notes: e.target.value })
                          }
                          placeholder="Catatan..."
                          className="px-2.5 py-1.5 text-xs bg-white border border-surface-border rounded-lg"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-surface-border bg-surface-muted/40 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setViewingReport(null)}
                className="px-4 py-2 border border-surface-border hover:bg-surface-muted text-ink text-xs font-semibold rounded-xl"
              >
                Tutup
              </button>
              <button
                type="submit"
                disabled={savingReport}
                className="inline-flex items-center gap-1.5 px-5 py-2 bg-navy hover:bg-navy-light disabled:opacity-60 text-white text-xs font-bold rounded-xl"
              >
                {savingReport && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{savingReport ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        open={confirmDelete !== null}
        title={
          confirmDelete?.type === 'task'
            ? 'Hapus Tugas Kebersihan?'
            : 'Hapus Riwayat Cek Kebersihan?'
        }
        description={
          confirmDelete?.type === 'task'
            ? 'Tugas ini akan dihapus dari daftar ceklis kebersihan kantor.'
            : 'Laporan hasil piket kebersihan ini akan dihapus dari riwayat.'
        }
        detail={
          confirmDelete?.type === 'task'
            ? `${confirmDelete.task.area}: ${confirmDelete.task.taskName}`
            : confirmDelete?.type === 'report'
              ? `Tanggal ${formatIndonesianDate(confirmDelete.report.checkDate)} (${confirmDelete.report.shift}) • Petugas: ${confirmDelete.report.officerName}`
              : undefined
        }
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        variant="danger"
        loading={deletingTarget}
        onConfirm={executeConfirmedDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
