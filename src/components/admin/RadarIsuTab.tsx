'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Archive,
  ArrowUpRight,
  BookmarkCheck,
  FileSpreadsheet,
  FileText,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import type {
  IssueRadarCommittee,
  IssueRadarItem,
  IssueRadarRegency,
  IssueRadarSourceType,
  IssueRadarStatus,
  IssueRadarUrgency,
} from '@/types/portal';
import {
  COMMITTEE_TO_SENATOR,
  RADAR_COMMITTEES,
  RADAR_REGENCIES,
  RADAR_URGENCIES,
} from '@/lib/radar/classifier';
import { RADAR_FETCH_PRESETS, type RadarFetchPreset } from '@/lib/radar/fetcher';
import { exportRadarExcel } from '@/lib/excel/radar-excel';
import { exportRadarPdf } from '@/lib/pdf/radar-pdf';
import { formatIndonesianDate } from '@/lib/utils';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

const STATUS_META: Record<
  IssueRadarStatus,
  { label: string; badgeClass: string }
> = {
  baru: {
    label: 'Perlu Ditinjau',
    badgeClass: 'bg-sky-50 text-navy border border-sky-200',
  },
  aspirasi: {
    label: 'Bahan Aspirasi',
    badgeClass: 'bg-gold-light text-gold-dark border border-gold/40',
  },
  ditindaklanjuti: {
    label: 'Diteruskan ke Senator',
    badgeClass: 'bg-emerald-50 text-status-green border border-emerald-200',
  },
  diabaikan: {
    label: 'Diabaikan',
    badgeClass: 'bg-surface-muted text-ink-muted border border-surface-border',
  },
};

const URGENCY_META: Record<IssueRadarUrgency, string> = {
  Tinggi: 'bg-red-50 text-status-red border border-red-200',
  Sedang: 'bg-amber-50 text-status-amber border border-amber-200',
  Rendah: 'bg-surface-muted text-ink-secondary border border-surface-border',
};

const SOURCE_LABELS: Record<IssueRadarSourceType, string> = {
  berita_rss: 'Berita RSS',
  sosmed_clip: 'Klip Sosmed',
  youtube: 'YouTube',
  laporan_staf: 'Catatan Staf',
};

export function RadarIsuTab({
  items,
  setItems,
  needsTableSetup,
  onNotify,
}: {
  items: IssueRadarItem[];
  setItems: React.Dispatch<React.SetStateAction<IssueRadarItem[]>>;
  needsTableSetup: boolean;
  onNotify: (msg: string) => void;
}) {
  // Fetch RSS state
  const [preset, setPreset] = useState<RadarFetchPreset>('semua');
  const [customQuery, setCustomQuery] = useState('');
  const [fetchingRss, setFetchingRss] = useState(false);

  // Filter & search state
  const [statusFilter, setStatusFilter] = useState<IssueRadarStatus | 'semua'>('semua');
  const [regencyFilter, setRegencyFilter] = useState<string>('Semua');
  const [committeeFilter, setCommitteeFilter] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  // Quick Clipper modal state
  const [showClipModal, setShowClipModal] = useState(false);
  const [clipTitle, setClipTitle] = useState('');
  const [clipSummary, setClipSummary] = useState('');
  const [clipSourceName, setClipSourceName] = useState('Instagram');
  const [clipSourceUrl, setClipSourceUrl] = useState('');
  const [clipSourceType, setClipSourceType] = useState<IssueRadarSourceType>('sosmed_clip');
  const [clipRegency, setClipRegency] = useState<string>('');
  const [clipCommittee, setClipCommittee] = useState<string>('');
  const [clipUrgency, setClipUrgency] = useState<string>('');
  const [clipNotes, setClipNotes] = useState('');
  const [clipError, setClipError] = useState<string | null>(null);
  const [savingClip, setSavingClip] = useState(false);

  // Inline note editing & delete confirmation
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [savingNoteId, setSavingNoteId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<IssueRadarItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!showClipModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowClipModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showClipModal]);

  const counts = useMemo(() => {
    const baru = items.filter((i) => i.status === 'baru').length;
    const aspirasi = items.filter((i) => i.status === 'aspirasi').length;
    const ditindaklanjuti = items.filter((i) => i.status === 'ditindaklanjuti').length;
    const tinggi = items.filter((i) => i.urgency === 'Tinggi' && i.status !== 'diabaikan').length;
    return { baru, aspirasi, ditindaklanjuti, tinggi };
  }, [items]);

  const committeeBreakdown = useMemo(() => {
    const activeItems = items.filter((i) => i.status !== 'diabaikan');
    const total = Math.max(1, activeItems.length);
    return RADAR_COMMITTEES.map((kom) => {
      const count = activeItems.filter((i) => i.committee === kom).length;
      return {
        committee: kom,
        senator: COMMITTEE_TO_SENATOR[kom],
        count,
        pct: Math.round((count / total) * 100),
      };
    });
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (statusFilter !== 'semua' && item.status !== statusFilter) return false;
      if (regencyFilter !== 'Semua' && item.regency !== regencyFilter) return false;
      if (committeeFilter !== 'Semua' && item.committee !== committeeFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.summary} ${item.sourceName} ${item.topicTag} ${item.regency} ${item.senatorName} ${item.staffNotes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, statusFilter, regencyFilter, committeeFilter, searchQuery]);

  async function handleFetchRss() {
    setFetchingRss(true);
    try {
      const res = await fetch('/api/radar/fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          preset,
          customQuery: customQuery.trim() || undefined,
          limit: 18,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        onNotify(`Gagal: ${json.error ?? 'Tidak dapat menarik berita RSS.'}`);
        return;
      }
      const newlyInserted = (json.data ?? []) as IssueRadarItem[];
      if (newlyInserted.length > 0) {
        setItems((prev) => [...newlyInserted, ...prev]);
      }
      onNotify(json.message ?? 'Penarikan berita selesai.');
    } catch {
      onNotify('Gagal menghubungi server penarik berita.');
    } finally {
      setFetchingRss(false);
    }
  }

  async function handleSaveClip(e: React.FormEvent) {
    e.preventDefault();
    setClipError(null);
    setSavingClip(true);
    try {
      const res = await fetch('/api/radar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: clipTitle,
          summary: clipSummary,
          sourceName: clipSourceName,
          sourceUrl: clipSourceUrl,
          sourceType: clipSourceType,
          regency: clipRegency || undefined,
          committee: clipCommittee || undefined,
          urgency: clipUrgency || undefined,
          status: 'aspirasi',
          staffNotes: clipNotes,
          autoClassify: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setClipError(json.error ?? 'Gagal menyimpan kliping isu.');
        return;
      }
      if (json.data) {
        setItems((prev) => [json.data as IssueRadarItem, ...prev]);
        setShowClipModal(false);
        setClipTitle('');
        setClipSummary('');
        setClipSourceUrl('');
        setClipRegency('');
        setClipCommittee('');
        setClipUrgency('');
        setClipNotes('');
        onNotify('Kliping isu berhasil disimpan dan diklasifikasikan sebagai Bahan Aspirasi.');
      }
    } catch {
      setClipError('Gagal menghubungi server.');
    } finally {
      setSavingClip(false);
    }
  }

  async function handleUpdateStatus(item: IssueRadarItem, status: IssueRadarStatus) {
    setUpdatingId(item.id);
    try {
      const res = await fetch(`/api/radar/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        setItems((prev) => prev.map((x) => (x.id === item.id ? (json.data as IssueRadarItem) : x)));
        onNotify(`Status isu diperbarui menjadi ${STATUS_META[status].label}.`);
      } else {
        onNotify('Gagal memperbarui status isu.');
      }
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleUpdateCommittee(item: IssueRadarItem, committee: IssueRadarCommittee) {
    setUpdatingId(item.id);
    try {
      const res = await fetch(`/api/radar/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ committee }),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        setItems((prev) => prev.map((x) => (x.id === item.id ? (json.data as IssueRadarItem) : x)));
        onNotify(`Pemetaan komite diubah ke ${committee} (${COMMITTEE_TO_SENATOR[committee]}).`);
      }
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleSaveNote(item: IssueRadarItem) {
    setSavingNoteId(item.id);
    try {
      const res = await fetch(`/api/radar/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ staffNotes: noteDraft }),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        setItems((prev) => prev.map((x) => (x.id === item.id ? (json.data as IssueRadarItem) : x)));
        setEditingNoteId(null);
        onNotify('Catatan kurasi staf berhasil disimpan.');
      }
    } finally {
      setSavingNoteId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!confirmDeleteItem) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/radar/${confirmDeleteItem.id}`, { method: 'DELETE' });
      if (res.ok) {
        setItems((prev) => prev.filter((x) => x.id !== confirmDeleteItem.id));
        onNotify('Item radar isu berhasil dihapus.');
      } else {
        onNotify('Gagal menghapus item radar isu.');
      }
    } finally {
      setDeleting(false);
      setConfirmDeleteItem(null);
    }
  }

  const exportFilterLabel = [
    statusFilter === 'semua' ? 'Semua Status' : STATUS_META[statusFilter].label,
    regencyFilter !== 'Semua' ? regencyFilter : null,
    committeeFilter !== 'Semua' ? committeeFilter : null,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="space-y-6">
      {needsTableSetup && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs text-status-amber"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-bold">Tabel issue_radar_items belum tersedia di Supabase.</div>
            <p className="mt-0.5 text-ink-secondary">
              Jalankan skrip migrasi bagian 10 di file supabase/schema.sql melalui SQL Editor Supabase.
            </p>
          </div>
        </div>
      )}

      {/* Acquisition & Export Control Bar */}
      <section className="bg-white border border-surface-border rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-lg font-semibold text-navy">
              Penarikan Berita Daerah &amp; Kliping Aspirasi
            </h2>
            <p className="text-xs text-ink-secondary mt-0.5">
              Tarik berita publik Papua Barat Daya secara legal lewat Google News RSS, atau tempel
              tautan media sosial (IG, Facebook, TikTok, YouTube) untuk diklasifikasi ke Komite I s.d. IV.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowClipModal(true)}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-navy/30 bg-white hover:bg-navy-subtle text-navy text-xs font-semibold transition-colors"
            >
              <Plus className="w-4 h-4 text-gold-dark" strokeWidth={1.75} aria-hidden="true" />
              <span>Klip Sosmed / Manual</span>
            </button>
            <button
              type="button"
              disabled={filteredItems.length === 0}
              onClick={() => exportRadarExcel(filteredItems, exportFilterLabel)}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-surface-border bg-white hover:bg-surface-muted disabled:opacity-45 text-ink text-xs font-semibold transition-colors"
            >
              <FileSpreadsheet className="w-4 h-4 text-status-green" strokeWidth={1.75} aria-hidden="true" />
              <span>Ekspor Excel</span>
            </button>
            <button
              type="button"
              disabled={filteredItems.length === 0}
              onClick={() => exportRadarPdf(filteredItems, exportFilterLabel)}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-surface-border bg-white hover:bg-surface-muted disabled:opacity-45 text-ink text-xs font-semibold transition-colors"
            >
              <FileText className="w-4 h-4 text-status-red" strokeWidth={1.75} aria-hidden="true" />
              <span>Ekspor PDF</span>
            </button>
          </div>
        </div>

        {/* Live Google News RSS Pull Form */}
        <div className="pt-4 border-t border-surface-border grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4 space-y-1">
            <label htmlFor="radar-preset" className="block text-xs font-semibold text-navy">
              Fokus Penarikan Berita RSS
            </label>
            <select
              id="radar-preset"
              value={preset}
              onChange={(e) => setPreset(e.target.value as RadarFetchPreset)}
              className="w-full min-h-[42px] px-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink focus:border-navy"
            >
              {RADAR_FETCH_PRESETS.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-5 space-y-1">
            <label htmlFor="radar-custom-query" className="block text-xs font-semibold text-navy">
              Kata Kunci Khusus (Opsional)
            </label>
            <input
              id="radar-custom-query"
              type="text"
              value={customQuery}
              onChange={(e) => setCustomQuery(e.target.value)}
              placeholder="Contoh: jalan trans papua, dana otsus, banjir sorong..."
              className="w-full min-h-[42px] px-3.5 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink placeholder:text-ink-muted focus:border-navy"
            />
          </div>

          <div className="md:col-span-3">
            <button
              type="button"
              disabled={fetchingRss}
              onClick={handleFetchRss}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-navy hover:bg-navy-light disabled:opacity-60 text-white text-xs font-semibold transition-colors"
            >
              {fetchingRss ? (
                <Loader2 className="w-4 h-4 animate-spin text-gold-warm" aria-hidden="true" />
              ) : (
                <RefreshCw className="w-4 h-4 text-gold-warm" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span>{fetchingRss ? 'Menarik Berita...' : 'Tarik Berita PBD'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Operational Status Strip (Clickable Triage Counters) */}
      <div className="bg-white border border-surface-border rounded-xl overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-surface-border">
          <button
            type="button"
            onClick={() => setStatusFilter('baru')}
            className="p-4 sm:p-5 text-left hover:bg-surface-muted/60 transition-colors"
          >
            <div className="text-xs font-semibold text-ink-muted">Perlu Ditinjau</div>
            <div className="mt-1 font-serif text-2xl font-semibold text-navy tabular-nums">
              {counts.baru}
            </div>
            <div className="mt-0.5 text-[11px] text-ink-secondary">Isu baru menunggu kurasi</div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('aspirasi')}
            className="p-4 sm:p-5 text-left hover:bg-surface-muted/60 transition-colors"
          >
            <div className="text-xs font-semibold text-ink-muted">Bahan Aspirasi</div>
            <div className="mt-1 font-serif text-2xl font-semibold text-gold-dark tabular-nums">
              {counts.aspirasi}
            </div>
            <div className="mt-0.5 text-[11px] text-ink-secondary">Terpilih untuk bahan reses</div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('ditindaklanjuti')}
            className="p-4 sm:p-5 text-left hover:bg-surface-muted/60 transition-colors"
          >
            <div className="text-xs font-semibold text-ink-muted">Diteruskan ke Senator</div>
            <div className="mt-1 font-serif text-2xl font-semibold text-status-green tabular-nums">
              {counts.ditindaklanjuti}
            </div>
            <div className="mt-0.5 text-[11px] text-ink-secondary">Masuk agenda komite</div>
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter('semua')}
            className="p-4 sm:p-5 text-left hover:bg-surface-muted/60 transition-colors"
          >
            <div className="text-xs font-semibold text-ink-muted">Urgensi Tinggi (Aktif)</div>
            <div className="mt-1 font-serif text-2xl font-semibold text-status-red tabular-nums">
              {counts.tinggi}
            </div>
            <div className="mt-0.5 text-[11px] text-ink-secondary">
              Total tersimpan: {items.length} isu
            </div>
          </button>
        </div>
      </div>

      {/* Committee Mapping Breakdown (Interactive Filter) */}
      {items.length > 0 && (
        <section className="bg-white border border-surface-border rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold text-navy">
              Sebaran Isu Aktif per Komite &amp; Senator PBD
            </h3>
            {committeeFilter !== 'Semua' && (
              <button
                type="button"
                onClick={() => setCommitteeFilter('Semua')}
                className="text-xs font-semibold text-gold-dark hover:text-navy underline underline-offset-4"
              >
                Tampilkan Semua Komite
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {committeeBreakdown.map((row) => {
              const active = committeeFilter === row.committee;
              return (
                <button
                  key={row.committee}
                  type="button"
                  onClick={() =>
                    setCommitteeFilter((prev) => (prev === row.committee ? 'Semua' : row.committee))
                  }
                  className={`p-3.5 rounded-lg border text-left transition-colors ${
                    active
                      ? 'border-navy bg-navy-subtle'
                      : 'border-surface-border bg-surface-muted/40 hover:border-navy/35'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-bold text-navy">{row.committee}</span>
                    <span className="font-serif text-lg font-semibold text-navy tabular-nums">
                      {row.count}
                    </span>
                  </div>
                  <div className="text-[11px] text-ink-secondary truncate mt-0.5">{row.senator}</div>
                  <div className="mt-2 h-1.5 w-full bg-surface-border rounded-full overflow-hidden">
                    <div
                      className="h-full bg-navy"
                      style={{ width: `${Math.max(row.count > 0 ? 8 : 0, row.pct)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Triage Filters & Issue Queue */}
      <section className="bg-white border border-surface-border rounded-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-surface-border space-y-3">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter status isu">
            {(
              [
                { key: 'semua', label: `Semua (${items.length})` },
                { key: 'baru', label: `Perlu Ditinjau (${counts.baru})` },
                { key: 'aspirasi', label: `Bahan Aspirasi (${counts.aspirasi})` },
                { key: 'ditindaklanjuti', label: `Diteruskan (${counts.ditindaklanjuti})` },
                { key: 'diabaikan', label: 'Diabaikan' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                aria-pressed={statusFilter === tab.key}
                onClick={() => setStatusFilter(tab.key)}
                className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  statusFilter === tab.key
                    ? 'bg-navy text-white'
                    : 'bg-surface-muted text-ink-secondary hover:text-navy'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-6 relative">
              <label htmlFor="radar-search" className="sr-only">
                Cari judul, topik, media, atau catatan staf
              </label>
              <Search
                className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                id="radar-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul isu, topik, media, atau catatan..."
                className="w-full min-h-[40px] pl-9 pr-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink placeholder:text-ink-muted focus:border-navy"
              />
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="radar-regency-filter" className="sr-only">
                Filter wilayah
              </label>
              <select
                id="radar-regency-filter"
                value={regencyFilter}
                onChange={(e) => setRegencyFilter(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink focus:border-navy"
              >
                <option value="Semua">Semua Wilayah PBD</option>
                {RADAR_REGENCIES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="radar-committee-filter" className="sr-only">
                Filter komite
              </label>
              <select
                id="radar-committee-filter"
                value={committeeFilter}
                onChange={(e) => setCommitteeFilter(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink focus:border-navy"
              >
                <option value="Semua">Semua Komite</option>
                {RADAR_COMMITTEES.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Queue Body */}
        {items.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <h3 className="font-serif text-lg font-semibold text-navy">
              Belum Ada Data Radar Isu Daerah
            </h3>
            <p className="text-xs text-ink-secondary max-w-md mx-auto leading-relaxed">
              Klik tombol di bawah untuk menarik berita terbaru Papua Barat Daya secara otomatis dari
              Google News RSS, atau tambahkan kliping media sosial secara manual.
            </p>
            <div className="pt-1 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                disabled={fetchingRss}
                onClick={handleFetchRss}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-navy hover:bg-navy-light text-white text-xs font-semibold transition-colors"
              >
                {fetchingRss ? (
                  <Loader2 className="w-4 h-4 animate-spin text-gold-warm" aria-hidden="true" />
                ) : (
                  <RefreshCw className="w-4 h-4 text-gold-warm" strokeWidth={1.75} aria-hidden="true" />
                )}
                <span>{fetchingRss ? 'Menarik Berita...' : 'Tarik Berita PBD Sekarang'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowClipModal(true)}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-surface-border hover:bg-surface-muted text-navy text-xs font-semibold transition-colors"
              >
                <Plus className="w-4 h-4 text-gold-dark" aria-hidden="true" />
                <span>Tambah Klip Sosmed</span>
              </button>
            </div>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm font-semibold text-ink">
              Tidak ada isu yang cocok dengan filter saat ini.
            </p>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('semua');
                setRegencyFilter('Semua');
                setCommitteeFilter('Semua');
                setSearchQuery('');
              }}
              className="min-h-[42px] px-4 py-2 rounded-lg bg-navy hover:bg-navy-light text-white text-xs font-semibold transition-colors"
            >
              Reset Semua Filter
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-surface-border">
            {filteredItems.map((item) => {
              const isBusy = updatingId === item.id;
              const isEditingNote = editingNoteId === item.id;
              return (
                <li key={item.id} className="p-5 space-y-3 hover:bg-surface-muted/30 transition-colors">
                  {/* Top Metadata Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span
                        className={`px-2 py-0.5 rounded font-semibold ${STATUS_META[item.status].badgeClass}`}
                      >
                        {STATUS_META[item.status].label}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded font-semibold ${URGENCY_META[item.urgency]}`}
                      >
                        Urgensi: {item.urgency}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-navy-subtle text-navy font-semibold">
                        {SOURCE_LABELS[item.sourceType]}
                      </span>
                      <span className="font-semibold text-ink-secondary">{item.sourceName}</span>
                      <span className="text-ink-muted">
                        &middot; {formatIndonesianDate(item.publishedAt)}
                      </span>
                    </div>

                    {item.sourceUrl && (
                      <a
                        href={item.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:text-gold-dark underline-offset-4 hover:underline"
                      >
                        <span>Buka Sumber Asli</span>
                        <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                      </a>
                    )}
                  </div>

                  {/* Title & Summary */}
                  <div className="space-y-1">
                    <h3 className="font-serif text-base sm:text-lg font-semibold text-navy leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                      {item.summary}
                    </p>
                  </div>

                  {/* Routing Info (Regency + Committee + Senator + Topic) */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-secondary pt-0.5">
                    <span>
                      <strong className="text-navy">Wilayah:</strong> {item.regency}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <strong className="text-navy">Komite:</strong>
                      <select
                        aria-label={`Ubah komite untuk ${item.title}`}
                        value={item.committee}
                        disabled={isBusy}
                        onChange={(e) =>
                          handleUpdateCommittee(item, e.target.value as IssueRadarCommittee)
                        }
                        className="px-2 py-0.5 text-xs font-semibold bg-white border border-surface-border rounded text-navy"
                      >
                        {RADAR_COMMITTEES.map((k) => (
                          <option key={k} value={k}>
                            {k}
                          </option>
                        ))}
                      </select>
                    </span>
                    <span>
                      <strong className="text-navy">Senator:</strong> {item.senatorName}
                    </span>
                    <span className="text-gold-dark font-semibold">#{item.topicTag}</span>
                  </div>

                  {/* Existing Staff Note */}
                  {item.staffNotes && !isEditingNote && (
                    <div className="px-3.5 py-2 rounded-lg bg-gold-light border border-gold/30 text-xs text-ink">
                      <strong className="text-gold-dark">Catatan Staf:</strong> {item.staffNotes}
                    </div>
                  )}

                  {/* Inline Note Editor */}
                  {isEditingNote && (
                    <div className="p-3 rounded-lg bg-surface-muted border border-surface-border space-y-2">
                      <label
                        htmlFor={`note-${item.id}`}
                        className="block text-xs font-semibold text-navy"
                      >
                        Catatan Kurasi / Disposisi untuk Tenaga Ahli &amp; Senator
                      </label>
                      <textarea
                        id={`note-${item.id}`}
                        rows={2}
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        placeholder="Tulis tindak lanjut, lokasi detail, atau arahan untuk masa reses..."
                        className="w-full px-3 py-2 text-xs bg-white border border-surface-border rounded-lg"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={savingNoteId === item.id}
                          onClick={() => handleSaveNote(item)}
                          className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-navy hover:bg-navy-light text-white text-xs font-semibold"
                        >
                          {savingNoteId === item.id ? 'Menyimpan...' : 'Simpan Catatan'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingNoteId(null)}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg border border-surface-border bg-white text-xs font-semibold text-ink-secondary"
                        >
                          Batal
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Direct 1-Click Triage Controls */}
                  <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-surface-border/70">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.status !== 'aspirasi' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleUpdateStatus(item, 'aspirasi')}
                          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-warm hover:bg-gold text-navy-dark text-xs font-bold transition-colors"
                        >
                          <BookmarkCheck className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                          <span>Jadikan Aspirasi</span>
                        </button>
                      )}
                      {item.status !== 'ditindaklanjuti' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleUpdateStatus(item, 'ditindaklanjuti')}
                          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy hover:bg-navy-light text-white text-xs font-semibold transition-colors"
                        >
                          <Send className="w-3.5 h-3.5 text-gold-warm" strokeWidth={1.75} aria-hidden="true" />
                          <span>Teruskan ke Senator</span>
                        </button>
                      )}
                      {item.status !== 'diabaikan' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleUpdateStatus(item, 'diabaikan')}
                          className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-surface-border bg-white hover:bg-surface-muted text-ink-secondary text-xs font-semibold transition-colors"
                        >
                          <Archive className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                          <span>Abaikan</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteId(item.id);
                          setNoteDraft(item.staffNotes);
                        }}
                        className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-surface-border bg-white hover:bg-surface-muted text-navy text-xs font-semibold transition-colors"
                      >
                        <MessageSquare className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                        <span>Catatan</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setConfirmDeleteItem(item)}
                      aria-label={`Hapus isu ${item.title}`}
                      className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-lg border border-red-200 text-status-red hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Quick Clipper Sosmed / Manual Modal */}
      {showClipModal && (
        <div
          onClick={() => setShowClipModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="clip-modal-title"
          className="fixed inset-0 z-50 bg-navy-dark/75 flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-white rounded-xl shadow-elevated overflow-hidden my-6"
          >
            <div className="bg-navy-dark text-white px-6 py-4 flex items-start justify-between gap-4 border-b-2 border-gold">
              <div>
                <div className="text-xs font-semibold text-gold-warm">Quick Clipper Sosmed &amp; Media</div>
                <h3 id="clip-modal-title" className="mt-0.5 font-serif text-lg font-semibold text-white">
                  Simpan Kliping Aspirasi dari Sosmed / Berita
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowClipModal(false)}
                aria-label="Tutup form kliping"
                className="min-w-[40px] min-h-[40px] rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveClip} className="p-6 space-y-4">
              {clipError && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-status-red"
                >
                  {clipError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <label htmlFor="clip-source-type" className="block text-xs font-semibold text-navy">
                    Jenis Sumber
                  </label>
                  <select
                    id="clip-source-type"
                    value={clipSourceType}
                    onChange={(e) => setClipSourceType(e.target.value as IssueRadarSourceType)}
                    className="w-full min-h-[40px] px-3 py-2 text-xs bg-white border border-surface-border rounded-lg"
                  >
                    <option value="sosmed_clip">Klip Media Sosial (IG/FB/TikTok)</option>
                    <option value="youtube">Video YouTube / Berita TV</option>
                    <option value="berita_rss">Tautan Portal Berita</option>
                    <option value="laporan_staf">Catatan Lapangan Staf</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="clip-source-name" className="block text-xs font-semibold text-navy">
                    Nama Platform / Akun / Media
                  </label>
                  <input
                    id="clip-source-name"
                    type="text"
                    required
                    value={clipSourceName}
                    onChange={(e) => setClipSourceName(e.target.value)}
                    placeholder="Contoh: Instagram @info_sorong / Facebook Grup Warga"
                    className="w-full min-h-[40px] px-3 py-2 text-xs bg-white border border-surface-border rounded-lg"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="clip-url" className="block text-xs font-semibold text-navy">
                  Tautan Postingan / Berita (Opsional)
                </label>
                <input
                  id="clip-url"
                  type="url"
                  value={clipSourceUrl}
                  onChange={(e) => setClipSourceUrl(e.target.value)}
                  placeholder="https://instagram.com/p/..."
                  className="w-full min-h-[40px] px-3 py-2 text-xs bg-white border border-surface-border rounded-lg"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="clip-title" className="block text-xs font-semibold text-navy">
                  Judul Singkat Isu / Keluhan Publik
                </label>
                <input
                  id="clip-title"
                  type="text"
                  required
                  value={clipTitle}
                  onChange={(e) => setClipTitle(e.target.value)}
                  placeholder="Contoh: Warga Keluhkan Banjir dan Drainase Tersumbat di Distrik Sorong Timur"
                  className="w-full min-h-[40px] px-3 py-2 text-xs bg-white border border-surface-border rounded-lg"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="clip-summary" className="block text-xs font-semibold text-navy">
                  Caption / Ringkasan Isi Postingan
                </label>
                <textarea
                  id="clip-summary"
                  rows={3}
                  value={clipSummary}
                  onChange={(e) => setClipSummary(e.target.value)}
                  placeholder="Tempel ringkasan keluhan atau caption postingan di sini. Sistem otomatis mendeteksi wilayah, komite, dan urgensi."
                  className="w-full px-3 py-2 text-xs bg-white border border-surface-border rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label htmlFor="clip-regency" className="block text-xs font-semibold text-navy">
                    Wilayah (Auto jika kosong)
                  </label>
                  <select
                    id="clip-regency"
                    value={clipRegency}
                    onChange={(e) => setClipRegency(e.target.value)}
                    className="w-full min-h-[40px] px-2.5 py-2 text-xs bg-white border border-surface-border rounded-lg"
                  >
                    <option value="">Deteksi Otomatis</option>
                    {RADAR_REGENCIES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="clip-committee" className="block text-xs font-semibold text-navy">
                    Komite (Auto jika kosong)
                  </label>
                  <select
                    id="clip-committee"
                    value={clipCommittee}
                    onChange={(e) => setClipCommittee(e.target.value)}
                    className="w-full min-h-[40px] px-2.5 py-2 text-xs bg-white border border-surface-border rounded-lg"
                  >
                    <option value="">Deteksi Otomatis</option>
                    {RADAR_COMMITTEES.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="clip-urgency" className="block text-xs font-semibold text-navy">
                    Urgensi (Auto jika kosong)
                  </label>
                  <select
                    id="clip-urgency"
                    value={clipUrgency}
                    onChange={(e) => setClipUrgency(e.target.value)}
                    className="w-full min-h-[40px] px-2.5 py-2 text-xs bg-white border border-surface-border rounded-lg"
                  >
                    <option value="">Deteksi Otomatis</option>
                    {RADAR_URGENCIES.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="clip-notes" className="block text-xs font-semibold text-navy">
                  Catatan Awal Staf (Opsional)
                </label>
                <input
                  id="clip-notes"
                  type="text"
                  value={clipNotes}
                  onChange={(e) => setClipNotes(e.target.value)}
                  placeholder="Contoh: Perlu diverifikasi saat reses di Kota Sorong"
                  className="w-full min-h-[40px] px-3 py-2 text-xs bg-white border border-surface-border rounded-lg"
                />
              </div>

              <div className="pt-3 border-t border-surface-border flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowClipModal(false)}
                  className="min-h-[42px] px-4 py-2 rounded-lg border border-surface-border text-xs font-semibold text-ink-secondary hover:bg-surface-muted"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingClip}
                  className="min-h-[42px] px-5 py-2 rounded-lg bg-navy hover:bg-navy-light disabled:opacity-60 text-white text-xs font-semibold"
                >
                  {savingClip ? 'Mengklasifikasi & Menyimpan...' : 'Simpan sebagai Bahan Aspirasi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDeleteItem)}
        title="Hapus Item Radar Isu?"
        description={
          confirmDeleteItem
            ? `Isu "${confirmDeleteItem.title}" akan dihapus permanen dari database Radar Isu PBD.`
            : ''
        }
        confirmLabel="Hapus Permanen"
        loading={deleting}
        onCancel={() => setConfirmDeleteItem(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
