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
  CalendarCheck,
  Search,
  AlertTriangle,
  X,
  CheckCircle2,
  Copy,
  Check,
  Eye,
  Loader2,
} from 'lucide-react';
import type {
  InventoryCheckEntry,
  InventoryCheckReport,
  InventoryCondition,
  InventoryItem,
} from '@/types/portal';
import { INVENTORY_CONDITIONS, INVENTORY_LOCATIONS, INVENTORY_UNITS } from '@/lib/constants';
import { formatIndonesianDate } from '@/lib/utils';
import {
  exportInventoryItemsToPdf,
  exportMonthlyReportsToPdf,
  exportWeeklyReportToPdf,
} from '@/lib/pdf/inventory-pdf';
import {
  exportInventoryItemsToExcel,
  exportMonthlyReportsToExcel,
  exportWeeklyReportToExcel,
  formatMonthKeyLabel,
} from '@/lib/excel/inventory-excel';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

const SETUP_SQL_SNIPPET = `CREATE TABLE IF NOT EXISTS public.inventory_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_no INT NOT NULL DEFAULT 1,
  name TEXT NOT NULL,
  specification TEXT NOT NULL DEFAULT '',
  quantity INT NOT NULL DEFAULT 1,
  unit TEXT NOT NULL DEFAULT 'UNIT',
  item_code TEXT NOT NULL DEFAULT 'Belum ada',
  condition TEXT NOT NULL DEFAULT 'BAIK' CHECK (
    condition IN ('BAIK', 'RUSAK RINGAN', 'RUSAK BERAT', 'PERLU SERVIS', 'BELUM ADA')
  ),
  location TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  is_checked BOOLEAN NOT NULL DEFAULT false,
  checked_at TIMESTAMPTZ,
  checked_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin dapat mengelola data inventaris"
  ON public.inventory_items FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);`;

function getConditionBadgeClass(condition: InventoryCondition): string {
  switch (condition) {
    case 'BAIK':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'RUSAK RINGAN':
    case 'PERLU SERVIS':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'RUSAK BERAT':
      return 'bg-red-50 text-red-700 border-red-200';
    case 'BELUM ADA':
    default:
      return 'bg-stone-100 text-stone-600 border-stone-200';
  }
}

export function InventoryTab({
  items,
  setItems,
  checkReports,
  setCheckReports,
  needsTableSetup,
  onNotify,
}: {
  items: InventoryItem[];
  setItems: React.Dispatch<React.SetStateAction<InventoryItem[]>>;
  checkReports: InventoryCheckReport[];
  setCheckReports: React.Dispatch<React.SetStateAction<InventoryCheckReport[]>>;
  needsTableSetup: boolean;
  onNotify: (msg: string) => void;
}) {
  const [subTab, setSubTab] = useState<'master' | 'riwayat'>('master');
  const [copiedFormLink, setCopiedFormLink] = useState(false);
  const [search, setSearch] = useState('');
  const [filterLocation, setFilterLocation] = useState<string>('Semua');
  const [filterCondition, setFilterCondition] = useState<string>('Semua');
  const [copiedSql, setCopiedSql] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<
    | { type: 'item'; item: InventoryItem }
    | { type: 'report'; report: InventoryCheckReport }
    | null
  >(null);
  const [deletingTarget, setDeletingTarget] = useState(false);

  // View / Edit Check Report modal state
  const [viewingReport, setViewingReport] = useState<InventoryCheckReport | null>(null);
  const [reportDate, setReportDate] = useState('');
  const [reportInspector, setReportInspector] = useState('');
  const [reportNotes, setReportNotes] = useState('');
  const [reportEntries, setReportEntries] = useState<InventoryCheckEntry[]>([]);
  const [reportSearch, setReportSearch] = useState('');
  const [reportStatusFilter, setReportStatusFilter] = useState<'Semua' | 'Bagus' | 'Bermasalah'>('Semua');
  const [savingReport, setSavingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formSpec, setFormSpec] = useState('');
  const [formQty, setFormQty] = useState(1);
  const [formUnit, setFormUnit] = useState('UNIT');
  const [formCode, setFormCode] = useState('Belum ada');
  const [formCondition, setFormCondition] = useState<InventoryCondition>('BAIK');
  const [formLocation, setFormLocation] = useState('RUANG KERJA');
  const [formNotes, setFormNotes] = useState('');
  const [savingForm, setSavingForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>('');
  const [exportingKey, setExportingKey] = useState<string | null>(null);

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

  const locationOptions = useMemo(() => {
    const set = new Set<string>(INVENTORY_LOCATIONS);
    for (const item of items) {
      if (item.location && item.location.trim() && item.location.trim() !== '-') {
        set.add(item.location.trim());
      }
    }
    return Array.from(set);
  }, [items]);

  const stats = useMemo(() => {
    const total = items.length;
    const totalUnits = items.reduce((sum, i) => sum + (i.quantity || 1), 0);
    const goodCount = items.filter((i) => i.condition === 'BAIK').length;
    const issueCount = total - goodCount;
    const incompleteCount = items.filter(
      (i) =>
        i.itemCode.toLowerCase() === 'belum ada' ||
        !i.location.trim() ||
        i.location.trim() === '-'
    ).length;
    return { total, totalUnits, goodCount, issueCount, incompleteCount };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (filterLocation !== 'Semua') {
        const loc = item.location.trim() || '-';
        if (filterLocation === 'Belum Diisi') {
          if (loc !== '-') return false;
        } else if (loc !== filterLocation) {
          return false;
        }
      }
      if (filterCondition !== 'Semua' && item.condition !== filterCondition) {
        return false;
      }

      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.specification.toLowerCase().includes(q) ||
        item.itemCode.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.notes.toLowerCase().includes(q)
      );
    });
  }, [items, search, filterLocation, filterCondition]);

  function openReportModal(report: InventoryCheckReport) {
    setViewingReport(report);
    setReportDate(report.checkDate);
    setReportInspector(report.inspectorName);
    setReportNotes(report.generalNotes || '');
    setReportEntries(report.entries.map((e) => ({ ...e })));
    setReportSearch('');
    setReportStatusFilter('Semua');
    setReportError(null);
  }

  function updateReportEntry(itemId: string, patch: Partial<InventoryCheckEntry>) {
    setReportEntries((prev) =>
      prev.map((e) => (e.itemId === itemId ? { ...e, ...patch } : e))
    );
  }

  async function handleSaveReport(e: React.FormEvent) {
    e.preventDefault();
    if (!viewingReport) return;
    setReportError(null);
    setSavingReport(true);
    try {
      const res = await fetch(`/api/inventory/check-reports/${viewingReport.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          checkDate: reportDate,
          inspectorName: reportInspector,
          generalNotes: reportNotes,
          entries: reportEntries,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.data) {
        setReportError(json.error ?? 'Gagal menyimpan perubahan laporan.');
        return;
      }
      const updated = json.data as InventoryCheckReport;
      setCheckReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setViewingReport(null);
      onNotify(`Laporan cek tanggal ${formatIndonesianDate(updated.checkDate)} berhasil diperbarui.`);
    } catch {
      setReportError('Gagal menghubungi server.');
    } finally {
      setSavingReport(false);
    }
  }

  const filteredReportEntries = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    return reportEntries.filter((entry) => {
      const isGood = entry.checked && entry.condition === 'BAIK';
      if (reportStatusFilter === 'Bagus' && !isGood) return false;
      if (reportStatusFilter === 'Bermasalah' && isGood) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.specification.toLowerCase().includes(q) ||
        entry.itemCode.toLowerCase().includes(q) ||
        (entry.location || '').toLowerCase().includes(q)
      );
    });
  }, [reportEntries, reportSearch, reportStatusFilter]);

  function openCreateModal() {
    setEditingItem(null);
    setFormName('');
    setFormSpec('');
    setFormQty(1);
    setFormUnit('UNIT');
    setFormCode('Belum ada');
    setFormCondition('BAIK');
    setFormLocation('RUANG KERJA');
    setFormNotes('');
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(item: InventoryItem) {
    setEditingItem(item);
    setFormName(item.name);
    setFormSpec(item.specification);
    setFormQty(item.quantity);
    setFormUnit(item.unit || 'UNIT');
    setFormCode(item.itemCode || 'Belum ada');
    setFormCondition(item.condition);
    setFormLocation(item.location || '');
    setFormNotes(item.notes || '');
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSaveForm(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSavingForm(true);

    const payload = {
      name: formName,
      specification: formSpec,
      quantity: Number(formQty) || 1,
      unit: formUnit,
      itemCode: formCode.trim() || 'Belum ada',
      condition: formCondition,
      location: formLocation.trim(),
      notes: formNotes.trim(),
    };

    try {
      if (editingItem) {
        const res = await fetch(`/api/inventory/${editingItem.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok) {
          setFormError(json.error ?? 'Gagal memperbarui item.');
          return;
        }
        setItems((prev) =>
          prev.map((row) => (row.id === editingItem.id ? (json.data as InventoryItem) : row))
        );
        setModalOpen(false);
        onNotify(`Item "${(json.data as InventoryItem).name}" diperbarui.`);
      } else {
        const res = await fetch('/api/inventory', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok) {
          setFormError(json.error ?? 'Gagal menambah item.');
          return;
        }
        setItems((prev) => [...prev, json.data as InventoryItem]);
        setModalOpen(false);
        onNotify(`Item "${(json.data as InventoryItem).name}" ditambahkan ke inventaris.`);
      }
    } catch {
      setFormError('Gagal menghubungi server.');
    } finally {
      setSavingForm(false);
    }
  }

  function handleDelete(item: InventoryItem) {
    setConfirmDelete({ type: 'item', item });
  }

  async function handleExportExcel() {
    setExportingKey('master');
    try {
      await exportInventoryItemsToExcel(filteredItems);
      onNotify(`Daftar inventaris (${filteredItems.length} item) berhasil di-export ke Excel (.xlsx).`);
    } catch {
      onNotify('Gagal membuat file Excel inventaris.');
    } finally {
      setExportingKey(null);
    }
  }

  async function handleExportWeeklyExcel(report: InventoryCheckReport) {
    setExportingKey(`weekly-${report.id}`);
    try {
      await exportWeeklyReportToExcel(report);
      onNotify(
        `Laporan cek tanggal ${formatIndonesianDate(report.checkDate)} berhasil di-export ke Excel (.xlsx).`
      );
    } catch {
      onNotify('Gagal membuat file Excel mingguan.');
    } finally {
      setExportingKey(null);
    }
  }

  async function handleExportMonthlyExcel() {
    if (!activeMonthKey || monthlyReports.length === 0) return;
    setExportingKey('monthly');
    try {
      await exportMonthlyReportsToExcel(monthlyReports, activeMonthKey);
      onNotify(
        `Rekap Excel bulan ${formatMonthKeyLabel(activeMonthKey)} (${monthlyReports.length} tab form + 1 tab rekap) berhasil diunduh.`
      );
    } catch {
      onNotify('Gagal membuat file Excel bulanan.');
    } finally {
      setExportingKey(null);
    }
  }

  function handleExportMonthlyPdf() {
    if (!activeMonthKey || monthlyReports.length === 0) return;
    exportMonthlyReportsToPdf(monthlyReports, activeMonthKey);
    onNotify(
      `Rekap PDF bulan ${formatMonthKeyLabel(activeMonthKey)} (${monthlyReports.length} laporan mingguan) berhasil diunduh.`
    );
  }

  async function handleCopySql() {
    await navigator.clipboard.writeText(SETUP_SQL_SNIPPET);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 2500);
  }

  async function handleCopyFormLink() {
    const url = `${window.location.origin}/cek-inventaris`;
    await navigator.clipboard.writeText(url);
    setCopiedFormLink(true);
    onNotify('Link Form Cek Mingguan (/cek-inventaris) disalin ke clipboard.');
    setTimeout(() => setCopiedFormLink(false), 2500);
  }

  function handleDeleteReport(report: InventoryCheckReport) {
    setConfirmDelete({ type: 'report', report });
  }

  async function executeConfirmedDelete() {
    if (!confirmDelete) return;
    setDeletingTarget(true);
    try {
      if (confirmDelete.type === 'item') {
        const { item } = confirmDelete;
        const res = await fetch(`/api/inventory/${item.id}`, { method: 'DELETE' });
        if (res.ok) {
          setItems((prev) => prev.filter((row) => row.id !== item.id));
          onNotify(`Item "${item.name}" dihapus.`);
        } else {
          onNotify('Gagal menghapus item.');
        }
      } else {
        const { report } = confirmDelete;
        const dateLabel = formatIndonesianDate(report.checkDate);
        const res = await fetch(`/api/inventory/check-reports/${report.id}`, {
          method: 'DELETE',
        });
        if (res.ok) {
          setCheckReports((prev) => prev.filter((r) => r.id !== report.id));
          onNotify(`Riwayat cek tanggal ${dateLabel} dihapus.`);
        } else {
          onNotify('Gagal menghapus riwayat cek.');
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
      {/* Quick Link Banner to Google-Form-Style Weekly Check */}
      <div className="bg-white border border-surface-border rounded-2xl p-4 sm:p-5 shadow-card flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-navy text-gold flex items-center justify-center shrink-0">
            <CalendarCheck className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <div>
            <div className="text-sm font-extrabold text-navy">
              Formulir Cek Inventaris Mingguan (Gaya Google Form)
            </div>
            <p className="text-xs text-ink-secondary mt-0.5">
              Bagikan link <code className="font-mono bg-surface-muted px-1.5 py-0.5 rounded">/cek-inventaris</code> ke petugas untuk cek fisik barang per minggu dari HP atau laptop.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyFormLink}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-surface-border hover:bg-surface-muted text-navy text-xs font-semibold rounded-xl transition-colors"
          >
            {copiedFormLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedFormLink ? 'Link Tersalin' : 'Salin Link Form'}</span>
          </button>
          <Link
            href="/cek-inventaris"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-navy hover:bg-navy-light text-white text-xs font-bold rounded-xl shadow-sm transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-gold" />
            <span>Buka Form Cek</span>
          </Link>
        </div>
      </div>

      {/* Sub-Tabs: Manajemen Barang vs Riwayat Cek Mingguan */}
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
          Manajemen Barang ({items.length})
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
          Riwayat Cek Mingguan ({checkReports.length})
        </button>
      </div>
      {needsTableSetup && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" strokeWidth={1.75} />
              <div>
                <div className="text-sm font-bold">
                  Tabel <code className="font-mono">inventory_items</code> belum dibuat di Supabase
                </div>
                <p className="text-xs text-amber-800 mt-0.5">
                  Saat ini menampilkan pratinjau 63 data dari spreadsheet. Jalankan SQL berikut sekali di{' '}
                  <strong>Supabase Dashboard → SQL Editor</strong> agar centang &amp; edit tersimpan permanen.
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
                  Export Rekap Bulanan (Multi Tab Sheet)
                </div>
                <p className="text-xs text-ink-secondary mt-0.5">
                  Gabungkan semua pengecekan mingguan dalam 1 bulan ke 1 file Excel (.xlsx) —{' '}
                  <strong className="text-navy">1 form = 1 tab sheet terpisah</strong> ditambah 1 tab{' '}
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
              <CalendarCheck className="w-10 h-10 text-ink-muted mx-auto" strokeWidth={1.5} />
              <div className="text-sm font-bold text-navy">
                Belum Ada Laporan Pengecekan Mingguan
              </div>
              <p className="text-xs text-ink-secondary max-w-md mx-auto">
                Saat petugas mengisi formulir di <code className="font-mono">/cek-inventaris</code> dan mengirim laporan, riwayatnya akan muncul di sini dan siap di-export ke PDF.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-muted/70 border-b border-surface-border text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    <th className="py-3.5 px-4">Tanggal Cek</th>
                    <th className="py-3.5 px-4">Petugas Pemeriksa</th>
                    <th className="py-3.5 px-4">Ruangan</th>
                    <th className="py-3.5 px-4">Hasil Cek</th>
                    <th className="py-3.5 px-4">Catatan Umum</th>
                    <th className="py-3.5 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border text-xs">
                  {checkReports.map((report) => {
                    const goodCount = report.entries.filter(
                      (e) => e.checked && e.condition === 'BAIK'
                    ).length;
                    const problemCount = report.entries.length - goodCount;
                    return (
                    <tr key={report.id} className="hover:bg-surface-muted/40">
                      <td className="py-3.5 px-4 whitespace-nowrap font-bold text-navy">
                        {formatIndonesianDate(report.checkDate)}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-ink">
                        {report.inspectorName}
                      </td>
                      <td className="py-3.5 px-4 text-ink-secondary">{report.locationFilter}</td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10.5px] font-bold">
                            {goodCount} Ada &amp; Baik
                          </span>
                          {problemCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-700 text-[10.5px] font-bold">
                              {problemCount} Bermasalah / Tidak Ada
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
                            onClick={() => exportWeeklyReportToPdf(report)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold rounded-lg transition-colors"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>PDF</span>
                          </button>
                          <button
                            type="button"
                            disabled={exportingKey === `weekly-${report.id}`}
                            onClick={() => handleExportWeeklyExcel(report)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-[11px] font-bold rounded-lg transition-colors"
                          >
                            {exportingKey === `weekly-${report.id}` ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <FileSpreadsheet className="w-3.5 h-3.5" />
                            )}
                            <span>Excel</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteReport(report)}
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
            Total Baris / Unit
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-navy tabular-nums">
            {stats.total} <span className="text-sm font-semibold text-ink-muted">/ {stats.totalUnits} unit</span>
          </div>
        </div>
        <div className="bg-white border border-surface-border rounded-2xl p-4 shadow-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            Kondisi Baik
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-emerald-700 tabular-nums">
            {stats.goodCount}
          </div>
        </div>
        <div className="bg-white border border-surface-border rounded-2xl p-4 shadow-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            Bermasalah / Belum Ada
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-red-600 tabular-nums">
            {stats.issueCount}
          </div>
        </div>
        <div className="bg-white border border-surface-border rounded-2xl p-4 shadow-card">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            Data Belum Lengkap
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-amber-700 tabular-nums">
            {stats.incompleteCount}
          </div>
        </div>
      </div>

      {/* Toolbar Filter & Actions */}
      <div className="bg-white border border-surface-border rounded-2xl p-4 sm:p-5 shadow-card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama barang, merk, NUP/kode, ruangan..."
              className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:ring-2 focus:ring-navy/15 focus:border-navy"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-navy hover:bg-navy-light text-white text-xs font-bold rounded-xl shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4 text-gold" strokeWidth={2} />
              <span>Tambah Barang</span>
            </button>
            <button
              type="button"
              onClick={() => exportInventoryItemsToPdf(filteredItems)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl shadow-sm transition-colors"
            >
              <FileText className="w-4 h-4" strokeWidth={1.75} />
              <span>Export PDF</span>
            </button>
            <button
              type="button"
              disabled={exportingKey === 'master'}
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold rounded-xl shadow-sm transition-colors"
            >
              {exportingKey === 'master' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-4 h-4" strokeWidth={1.75} />
              )}
              <span>Export Excel</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <select
            value={filterLocation}
            onChange={(e) => setFilterLocation(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-surface-muted/50 border border-surface-border rounded-xl focus:outline-none focus:border-navy"
          >
            <option value="Semua">Semua Penempatan</option>
            <option value="Belum Diisi">Penempatan Belum Diisi</option>
            {locationOptions.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <select
            value={filterCondition}
            onChange={(e) => setFilterCondition(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-surface-muted/50 border border-surface-border rounded-xl focus:outline-none focus:border-navy"
          >
            <option value="Semua">Semua Kondisi</option>
            {INVENTORY_CONDITIONS.map((cond) => (
              <option key={cond} value={cond}>
                {cond}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Master Inventory Table */}
      <div className="bg-white border border-surface-border rounded-2xl shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-muted/70 border-b border-surface-border text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                <th className="py-3.5 px-3 w-12">No</th>
                <th className="py-3.5 px-3 min-w-[240px]">Nama Barang &amp; Spesifikasi</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Jumlah</th>
                <th className="py-3.5 px-3 min-w-[200px]">Kode Barang / NUP</th>
                <th className="py-3.5 px-3 whitespace-nowrap">Kondisi</th>
                <th className="py-3.5 px-3 min-w-[150px]">Penempatan</th>
                <th className="py-3.5 px-3 min-w-[140px]">Keterangan</th>
                <th className="py-3.5 px-3 text-right whitespace-nowrap">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border text-xs">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-ink-muted">
                    Tidak ada data inventaris yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const hasCode =
                    item.itemCode && item.itemCode.toLowerCase() !== 'belum ada';
                  return (
                    <tr key={item.id} className="hover:bg-surface-muted/40 transition-colors">
                      <td className="py-3 px-3 font-mono text-ink-muted tabular-nums">
                        {item.itemNo}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-navy">{item.name}</div>
                        {item.specification && (
                          <div className="text-[11px] text-ink-secondary mt-0.5 line-clamp-2">
                            {item.specification}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap font-semibold text-ink tabular-nums">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="py-3 px-3">
                        {hasCode ? (
                          <span className="font-mono text-[11px] text-ink bg-surface-muted px-2 py-1 rounded-md inline-block">
                            {item.itemCode}
                          </span>
                        ) : (
                          <span className="text-[11px] italic text-stone-400">Belum ada</span>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10.5px] font-bold ${getConditionBadgeClass(
                            item.condition
                          )}`}
                        >
                          {item.condition}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-ink-secondary font-medium">
                        {item.location && item.location !== '-' ? (
                          item.location
                        ) : (
                          <span className="text-stone-400 italic">-</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-ink-secondary">
                        {item.notes || <span className="text-stone-400">-</span>}
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            title="Edit barang"
                            className="p-1.5 rounded-lg text-ink-secondary hover:text-navy hover:bg-surface-muted transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            title="Hapus barang"
                            className="p-1.5 rounded-lg text-ink-secondary hover:text-status-red hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}

      {/* Modal Tambah / Edit Barang */}
      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-white rounded-2xl shadow-elevated overflow-hidden"
          >
            <div className="bg-navy text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold">
                {editingItem ? 'Edit Data Barang Inventaris' : 'Tambah Barang Inventaris Baru'}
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
                  Nama Barang *
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Contoh: PC Unit, Printer, Meja Kantor"
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                  Merk / Type / Spesifikasi
                </label>
                <textarea
                  rows={2}
                  value={formSpec}
                  onChange={(e) => setFormSpec(e.target.value)}
                  placeholder="Contoh: ADVAN DESKBOOK AIO CORE 15 855"
                  className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                    Jumlah *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={formQty}
                    onChange={(e) => setFormQty(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                    Satuan *
                  </label>
                  <select
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                  >
                    {INVENTORY_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                    Kondisi *
                  </label>
                  <select
                    value={formCondition}
                    onChange={(e) => setFormCondition(e.target.value as InventoryCondition)}
                    className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                  >
                    {INVENTORY_CONDITIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                    Kode Barang / NUP
                  </label>
                  <input
                    type="text"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    placeholder="095010199465224000KP.2026 / ... / NUP ..."
                    className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                    Penempatan (Ruangan)
                  </label>
                  <input
                    type="text"
                    list="inventory-location-list"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                    placeholder="RUANG KERJA, RUANG AULA, ..."
                    className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                  />
                  <datalist id="inventory-location-list">
                    {locationOptions.map((loc) => (
                      <option key={loc} value={loc} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                  Keterangan
                </label>
                <input
                  type="text"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Contoh: Sedang dalam pengiriman, Perlu servis, dll."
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
                  {savingForm ? 'Menyimpan...' : 'Simpan Barang'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal View & Edit Laporan Cek (Riwayat) */}
      {viewingReport && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <form
            onSubmit={handleSaveReport}
            className="bg-white border border-surface-border rounded-2xl shadow-elevated max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-surface-border flex items-center justify-between gap-3 shrink-0">
              <div>
                <h3 className="text-base font-extrabold text-navy">
                  Detail &amp; Edit Laporan Cek Inventaris
                </h3>
                <p className="text-xs text-ink-muted">
                  Status <span className="font-bold text-emerald-700">Hijau</span> = Ada &amp; Baik &bull; Status{' '}
                  <span className="font-bold text-red-600">Merah</span> = Tidak Ada atau Bermasalah
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingReport(null)}
                className="p-1.5 rounded-lg text-ink-muted hover:text-navy hover:bg-surface-muted"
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

              {/* Metadata & Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                    Tanggal Cek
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
                    Petugas Pemeriksa
                  </label>
                  <input
                    type="text"
                    required
                    value={reportInspector}
                    onChange={(e) => setReportInspector(e.target.value)}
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
                    placeholder="Catatan umum pemeriksaan..."
                    className="w-full px-3 py-2 text-xs bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                  />
                </div>
              </div>

              {/* Filter & Status Counts */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  {(['Semua', 'Bagus', 'Bermasalah'] as const).map((f) => {
                    const active = reportStatusFilter === f;
                    const goodTotal = reportEntries.filter(
                      (e) => e.checked && e.condition === 'BAIK'
                    ).length;
                    const badTotal = reportEntries.length - goodTotal;
                    const label =
                      f === 'Semua'
                        ? `Semua (${reportEntries.length})`
                        : f === 'Bagus'
                        ? `Ada & Bagus (${goodTotal})`
                        : `Bermasalah / Tidak Ada (${badTotal})`;
                    return (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setReportStatusFilter(f)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                          active
                            ? f === 'Bagus'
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
                    placeholder="Cari barang di laporan..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-surface-muted/50 focus:bg-white border border-surface-border rounded-lg focus:outline-none focus:border-navy"
                  />
                </div>
              </div>

              {/* Entries List with Green / Red Indicators */}
              <div className="space-y-2">
                {filteredReportEntries.map((entry) => {
                  const isGood = entry.checked && entry.condition === 'BAIK';
                  return (
                    <div
                      key={entry.itemId}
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
                                isGood
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-red-600 text-white'
                              }`}
                            >
                              {isGood
                                ? 'ADA • BAIK'
                                : !entry.checked
                                ? 'TIDAK ADA'
                                : `BERMASALAH • ${entry.condition}`}
                            </span>
                            <span className="text-xs font-bold text-navy">{entry.name}</span>
                            {entry.itemCode && entry.itemCode.toLowerCase() !== 'belum ada' && (
                              <span className="font-mono text-[10.5px] text-ink-muted bg-white/80 px-1.5 py-0.5 rounded border border-surface-border">
                                {entry.itemCode}
                              </span>
                            )}
                          </div>
                          {entry.specification && (
                            <p className="text-[11px] text-ink-secondary mt-1">
                              {entry.specification}
                            </p>
                          )}
                        </div>

                        <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer select-none px-2.5 py-1 rounded-lg bg-white border border-surface-border">
                          <input
                            type="checkbox"
                            checked={entry.checked}
                            onChange={(e) =>
                              updateReportEntry(entry.itemId, { checked: e.target.checked })
                            }
                            className="w-4 h-4 accent-emerald-600 rounded"
                          />
                          <span className={entry.checked ? 'text-emerald-700' : 'text-red-600'}>
                            {entry.checked ? 'Ada' : 'Tidak Ada'}
                          </span>
                        </label>
                      </div>

                      <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <select
                          value={entry.condition}
                          onChange={(e) =>
                            updateReportEntry(entry.itemId, {
                              condition: e.target.value as InventoryCondition,
                            })
                          }
                          className="px-2.5 py-1.5 text-xs font-semibold bg-white border border-surface-border rounded-lg"
                        >
                          {INVENTORY_CONDITIONS.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={entry.location}
                          onChange={(e) =>
                            updateReportEntry(entry.itemId, { location: e.target.value })
                          }
                          placeholder="Penempatan / Ruangan"
                          className="px-2.5 py-1.5 text-xs bg-white border border-surface-border rounded-lg"
                        />
                        <input
                          type="text"
                          value={entry.notes}
                          onChange={(e) =>
                            updateReportEntry(entry.itemId, { notes: e.target.value })
                          }
                          placeholder="Keterangan / catatan..."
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
      {/* Confirm Delete Dialog (Themed) */}
      <ConfirmDialog
        open={confirmDelete !== null}
        title={
          confirmDelete?.type === 'item'
            ? 'Hapus Barang Inventaris?'
            : 'Hapus Riwayat Cek Mingguan?'
        }
        description={
          confirmDelete?.type === 'item'
            ? 'Data barang ini akan dihapus dari daftar inventaris kantor.'
            : 'Laporan hasil pengecekan fisik inventaris ini akan dihapus dari riwayat.'
        }
        detail={
          confirmDelete?.type === 'item'
            ? `${confirmDelete.item.name} (${confirmDelete.item.itemCode})`
            : confirmDelete?.type === 'report'
              ? `Tanggal ${formatIndonesianDate(confirmDelete.report.checkDate)} • Petugas: ${confirmDelete.report.inspectorName}`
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
