'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Archive,
  ArrowUpRight,
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FileSpreadsheet,
  FileText,
  Layers,
  List,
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
  IssueRadarSourceType,
  IssueRadarStatus,
  IssueRadarUrgency,
} from '@/types/portal';
import {
  COMMITTEE_DETAILS,
  COMMITTEE_TO_SENATOR,
  RADAR_COMMITTEES,
  RADAR_REGENCIES,
  RADAR_URGENCIES,
} from '@/lib/radar/classifier';
import {
  RADAR_FETCH_PERIODS,
  RADAR_FETCH_PRESETS,
  type RadarFetchPeriod,
  type RadarFetchPreset,
} from '@/lib/radar/fetcher';
import {
  buildMultiMediaCountMap,
  buildWhatsAppRecapText,
  groupItemsByCommittee,
} from '@/lib/radar/recap';
import { exportRadarExcel } from '@/lib/excel/radar-excel';
import { exportRadarPdf } from '@/lib/pdf/radar-pdf';
import { formatIndonesianDate } from '@/lib/utils';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

type StatusFilterKey = 'aktif' | 'semua' | IssueRadarStatus;
type ViewPeriodKey = 'semua' | '7d' | '30d' | 'bulan_ini' | 'custom';
type ViewModeKey = 'komite' | 'daftar';

interface ScreenedOutSample {
  title: string;
  sourceName: string;
  reason: string;
  sourceUrl: string;
}

interface LastFetchSummary {
  message: string;
  aiEngine?: 'gemini' | 'lokal';
  aiModel?: string;
  fallbackReason?: string;
  fetchedCount: number;
  insertedCount: number;
  skippedDuplicates: number;
  filteredOutCount: number;
  filteredOutSamples: ScreenedOutSample[];
}

const STATUS_META: Record<IssueRadarStatus, { label: string; badgeClass: string }> = {
  baru: {
    label: 'Perlu Ditinjau',
    badgeClass: 'bg-navy-subtle text-navy border border-navy/25',
  },
  aspirasi: {
    label: 'Bahan Aspirasi',
    badgeClass: 'bg-gold-light text-gold-dark border border-gold/45',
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

const VIEW_PERIOD_LABELS: Record<ViewPeriodKey, string> = {
  semua: 'Semua Tanggal',
  '7d': '7 Hari Terakhir',
  '30d': '30 Hari Terakhir',
  bulan_ini: 'Bulan Ini',
  custom: 'Rentang Khusus',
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
  // Acquisition / Screening state
  const [preset, setPreset] = useState<RadarFetchPreset>('kendala_pbd');
  const [fetchPeriod, setFetchPeriod] = useState<RadarFetchPeriod>('14d');
  const [onlyIssues, setOnlyIssues] = useState(true);
  const [customQuery, setCustomQuery] = useState('');
  const [fetchingRss, setFetchingRss] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [lastFetchSummary, setLastFetchSummary] = useState<LastFetchSummary | null>(null);
  const [showScreenedOut, setShowScreenedOut] = useState(false);

  // Recap view & filter state
  const [viewMode, setViewMode] = useState<ViewModeKey>('komite');
  const [statusFilter, setStatusFilter] = useState<StatusFilterKey>('aktif');
  const [viewPeriod, setViewPeriod] = useState<ViewPeriodKey>('semua');
  const [customDateFrom, setCustomDateFrom] = useState('');
  const [customDateTo, setCustomDateTo] = useState('');
  const [regencyFilter, setRegencyFilter] = useState<string>('Semua');
  const [committeeFilter, setCommitteeFilter] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedCommittees, setCollapsedCommittees] = useState<Record<string, boolean>>({});
  const [copiedTarget, setCopiedTarget] = useState<string | null>(null);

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
    const aktif = items.filter((i) => i.status !== 'diabaikan').length;
    const baru = items.filter((i) => i.status === 'baru').length;
    const aspirasi = items.filter((i) => i.status === 'aspirasi').length;
    const ditindaklanjuti = items.filter((i) => i.status === 'ditindaklanjuti').length;
    const diabaikan = items.filter((i) => i.status === 'diabaikan').length;
    const tinggi = items.filter((i) => i.urgency === 'Tinggi' && i.status !== 'diabaikan').length;
    return { aktif, baru, aspirasi, ditindaklanjuti, diabaikan, tinggi };
  }, [items]);

  const periodFilteredItems = useMemo(() => {
    if (viewPeriod === 'semua') return items;
    const now = new Date();
    return items.filter((item) => {
      const pub = new Date(item.publishedAt);
      if (Number.isNaN(pub.getTime())) return true;
      if (viewPeriod === '7d') {
        return now.getTime() - pub.getTime() <= 7 * 24 * 60 * 60 * 1000;
      }
      if (viewPeriod === '30d') {
        return now.getTime() - pub.getTime() <= 30 * 24 * 60 * 60 * 1000;
      }
      if (viewPeriod === 'bulan_ini') {
        return pub.getFullYear() === now.getFullYear() && pub.getMonth() === now.getMonth();
      }
      if (viewPeriod === 'custom') {
        const pubDateStr = pub.toISOString().slice(0, 10);
        if (customDateFrom && pubDateStr < customDateFrom) return false;
        if (customDateTo && pubDateStr > customDateTo) return false;
      }
      return true;
    });
  }, [items, viewPeriod, customDateFrom, customDateTo]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return periodFilteredItems.filter((item) => {
      if (statusFilter === 'aktif' && item.status === 'diabaikan') return false;
      if (statusFilter !== 'semua' && statusFilter !== 'aktif' && item.status !== statusFilter) {
        return false;
      }
      if (regencyFilter !== 'Semua' && item.regency !== regencyFilter) return false;
      if (committeeFilter !== 'Semua' && item.committee !== committeeFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.summary} ${item.sourceName} ${item.topicTag} ${item.regency} ${item.senatorName} ${item.staffNotes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [periodFilteredItems, statusFilter, regencyFilter, committeeFilter, searchQuery]);

  const committeeBreakdown = useMemo(() => {
    const activeInPeriod = periodFilteredItems.filter((i) => i.status !== 'diabaikan');
    const total = Math.max(1, activeInPeriod.length);
    return RADAR_COMMITTEES.map((kom) => {
      const matched = activeInPeriod.filter((i) => i.committee === kom);
      const urgent = matched.filter((i) => i.urgency === 'Tinggi').length;
      return {
        committee: kom,
        senator: COMMITTEE_TO_SENATOR[kom],
        scope: COMMITTEE_DETAILS[kom].shortScope,
        count: matched.length,
        urgent,
        pct: Math.round((matched.length / total) * 100),
      };
    });
  }, [periodFilteredItems]);

  const multiMediaMap = useMemo(() => buildMultiMediaCountMap(filteredItems), [filteredItems]);

  const recapSections = useMemo(() => {
    const committeeOnly =
      committeeFilter !== 'Semua' ? (committeeFilter as IssueRadarCommittee) : undefined;
    return groupItemsByCommittee(filteredItems, committeeOnly);
  }, [filteredItems, committeeFilter]);

  const activePeriodLabel = useMemo(() => {
    if (viewPeriod === 'custom') {
      if (customDateFrom && customDateTo) return `${customDateFrom} s.d. ${customDateTo}`;
      if (customDateFrom) return `Mulai ${customDateFrom}`;
      if (customDateTo) return `Sampai ${customDateTo}`;
      return 'Rentang Khusus';
    }
    return VIEW_PERIOD_LABELS[viewPeriod];
  }, [viewPeriod, customDateFrom, customDateTo]);

  const exportFilterLabel = useMemo(() => {
    const statusText =
      statusFilter === 'aktif'
        ? 'Isu Aktif'
        : statusFilter === 'semua'
          ? 'Semua Status'
          : STATUS_META[statusFilter].label;
    return [
      statusText,
      regencyFilter !== 'Semua' ? regencyFilter : null,
      committeeFilter !== 'Semua' ? committeeFilter : null,
    ]
      .filter(Boolean)
      .join(', ');
  }, [statusFilter, regencyFilter, committeeFilter]);

  const selectedPresetMeta = useMemo(
    () => RADAR_FETCH_PRESETS.find((p) => p.key === preset) ?? RADAR_FETCH_PRESETS[0],
    [preset]
  );

  async function handleFetchRss() {
    setFetchingRss(true);
    setFetchError(null);
    setShowScreenedOut(false);
    try {
      const res = await fetch('/api/radar/fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          preset,
          period: fetchPeriod,
          customQuery: customQuery.trim() || undefined,
          limit: 24,
          onlyIssues,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        const errMsg = json.error ?? 'Tidak dapat menarik berita RSS saat ini.';
        setFetchError(errMsg);
        onNotify(`Gagal: ${errMsg}`);
        return;
      }
      const newlyInserted = (json.data ?? []) as IssueRadarItem[];
      if (newlyInserted.length > 0) {
        setItems((prev) => [...newlyInserted, ...prev]);
      }
      setLastFetchSummary({
        message: json.message ?? 'Screening berita selesai.',
        aiEngine: json.aiEngine,
        aiModel: json.aiModel,
        fallbackReason: json.fallbackReason,
        fetchedCount: Number(json.fetchedCount ?? 0),
        insertedCount: Number(json.insertedCount ?? newlyInserted.length),
        skippedDuplicates: Number(json.skippedDuplicates ?? 0),
        filteredOutCount: Number(json.filteredOutCount ?? 0),
        filteredOutSamples: Array.isArray(json.filteredOutSamples) ? json.filteredOutSamples : [],
      });
      onNotify(json.message ?? 'Screening berita selesai.');
    } catch {
      const errMsg = 'Gagal menghubungi server screening berita. Periksa koneksi lalu coba ulang.';
      setFetchError(errMsg);
      onNotify(errMsg);
    } finally {
      setFetchingRss(false);
    }
  }

  async function handleCopyWhatsApp(targetItems: IssueRadarItem[], committeeOnly?: IssueRadarCommittee) {
    const text = buildWhatsAppRecapText(targetItems, {
      filterLabel: exportFilterLabel,
      periodLabel: activePeriodLabel,
      committeeOnly,
    });
    try {
      await navigator.clipboard.writeText(text);
      const key = committeeOnly ?? 'all';
      setCopiedTarget(key);
      onNotify(
        committeeOnly
          ? `Rekap WhatsApp ${committeeOnly} berhasil disalin ke clipboard.`
          : 'Rekap WhatsApp semua Komite berhasil disalin ke clipboard.'
      );
      window.setTimeout(() => {
        setCopiedTarget((prev) => (prev === key ? null : prev));
      }, 2400);
    } catch {
      onNotify('Browser menolak akses clipboard. Silakan unduh PDF atau Excel.');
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
        onNotify('Kliping kendala berhasil disimpan dan dipetakan ke Komite terkait.');
      }
    } catch {
      setClipError('Gagal menghubungi server. Coba beberapa saat lagi.');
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
        onNotify('Catatan tindak lanjut berhasil disimpan.');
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
        onNotify('Item berita berhasil dihapus dari Radar Isu.');
      } else {
        onNotify('Gagal menghapus item radar isu.');
      }
    } finally {
      setDeleting(false);
      setConfirmDeleteItem(null);
    }
  }

  function renderIssueRow(item: IssueRadarItem, showCommitteeInfo: boolean) {
    const isBusy = updatingId === item.id;
    const isEditingNote = editingNoteId === item.id;
    const mediaCount = multiMediaMap.get(item.id) ?? 1;

    return (
      <li
        key={item.id}
        className="p-4 sm:p-5 space-y-3 hover:bg-surface-muted/40 transition-colors"
      >
        {/* Metadata Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span
              className={`px-2 py-0.5 rounded font-semibold ${STATUS_META[item.status].badgeClass}`}
            >
              {STATUS_META[item.status].label}
            </span>
            <span className={`px-2 py-0.5 rounded font-semibold ${URGENCY_META[item.urgency]}`}>
              Urgensi: {item.urgency}
            </span>
            {mediaCount > 1 && (
              <span className="px-2 py-0.5 rounded bg-gold-light text-gold-dark border border-gold/40 font-semibold">
                Sorotan {mediaCount} Media
              </span>
            )}
            <span className="px-2 py-0.5 rounded bg-surface-muted text-ink-secondary font-medium">
              {SOURCE_LABELS[item.sourceType]}
            </span>
            <span className="font-semibold text-ink">{item.sourceName}</span>
            <span className="text-ink-muted">&middot; {formatIndonesianDate(item.publishedAt)}</span>
          </div>

          {item.sourceUrl && (
            <a
              href={item.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-navy hover:bg-navy-subtle hover:text-navy-dark underline underline-offset-4 transition-colors"
            >
              <span>Buka Berita</span>
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            </a>
          )}
        </div>

        {/* Title & Executive Summary */}
        <div className="space-y-1 min-w-0">
          <h4 className="font-serif text-base sm:text-lg font-semibold text-navy leading-snug break-words">
            {item.title}
          </h4>
          <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed break-words">
            {item.summary}
          </p>
        </div>

        {/* Routing Info */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-secondary pt-0.5">
          <span>
            <strong className="text-navy">Wilayah:</strong> {item.regency}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <label htmlFor={`komite-select-${item.id}`} className="font-bold text-navy">
              Komite:
            </label>
            <select
              id={`komite-select-${item.id}`}
              value={item.committee}
              disabled={isBusy}
              onChange={(e) =>
                handleUpdateCommittee(item, e.target.value as IssueRadarCommittee)
              }
              className="min-h-[36px] px-2.5 py-1 text-xs font-semibold bg-white border border-surface-border rounded-lg text-navy"
            >
              {RADAR_COMMITTEES.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </span>
          {showCommitteeInfo && (
            <span>
              <strong className="text-navy">Senator:</strong> {item.senatorName}
            </span>
          )}
          <span className="text-gold-dark font-semibold">Topik: {item.topicTag}</span>
        </div>

        {/* Staff Follow-up Note */}
        {item.staffNotes && !isEditingNote && (
          <div className="px-3.5 py-2 rounded-lg bg-gold-light border border-gold/35 text-xs text-ink">
            <strong className="text-gold-dark">Catatan / Tindak Lanjut:</strong> {item.staffNotes}
          </div>
        )}

        {/* Inline Note Editor */}
        {isEditingNote && (
          <div className="p-3.5 rounded-lg bg-surface-muted border border-surface-border space-y-2.5">
            <label htmlFor={`note-${item.id}`} className="block text-xs font-semibold text-navy">
              Catatan Tindak Lanjut / Disposisi Kepala Kantor &amp; Tenaga Ahli
            </label>
            <textarea
              id={`note-${item.id}`}
              rows={2}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Contoh: Jadwalkan peninjauan lapangan saat reses di Distrik Aimas."
              className="w-full px-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={savingNoteId === item.id}
                onClick={() => handleSaveNote(item)}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-navy hover:bg-navy-light text-white text-xs font-semibold transition-colors"
              >
                {savingNoteId === item.id ? 'Menyimpan...' : 'Simpan Catatan'}
              </button>
              <button
                type="button"
                onClick={() => setEditingNoteId(null)}
                className="min-h-[44px] px-4 py-2 rounded-lg border border-surface-border bg-white hover:bg-surface-muted text-xs font-semibold text-ink-secondary transition-colors"
              >
                Batal
              </button>
            </div>
          </div>
        )}

        {/* Action Row */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-surface-border/70">
          <div className="flex flex-wrap items-center gap-2">
            {item.status !== 'aspirasi' && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleUpdateStatus(item, 'aspirasi')}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gold-warm hover:bg-gold text-navy-dark text-xs font-bold transition-colors"
              >
                <BookmarkCheck className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                <span>Bahan Aspirasi</span>
              </button>
            )}
            {item.status !== 'ditindaklanjuti' && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleUpdateStatus(item, 'ditindaklanjuti')}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-navy hover:bg-navy-light text-white text-xs font-semibold transition-colors"
              >
                <Send className="w-4 h-4 text-gold-warm" strokeWidth={1.75} aria-hidden="true" />
                <span>Teruskan ke Senator</span>
              </button>
            )}
            {item.status !== 'diabaikan' && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleUpdateStatus(item, 'diabaikan')}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-surface-border bg-white hover:bg-surface-muted text-ink-secondary text-xs font-semibold transition-colors"
              >
                <Archive className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Abaikan</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setEditingNoteId(item.id);
                setNoteDraft(item.staffNotes);
              }}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-surface-border bg-white hover:bg-surface-muted text-navy text-xs font-semibold transition-colors"
            >
              <MessageSquare className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Catatan</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setConfirmDeleteItem(item)}
            aria-label={`Hapus berita ${item.title}`}
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg border border-red-200 text-status-red hover:bg-red-50 transition-colors"
          >
            <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </li>
    );
  }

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
              Jalankan skrip migrasi bagian 10 di file supabase/schema.sql melalui SQL Editor
              Supabase.
            </p>
          </div>
        </div>
      )}

      {/* 1. Screening Control & Export Bar */}
      <section className="bg-white border border-surface-border border-t-2 border-t-gold rounded-xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <h2 className="font-serif text-lg sm:text-xl font-semibold text-navy">
              Screening Berita Kendala Daerah &amp; Rekap per Komite
            </h2>
            <p className="text-xs text-ink-secondary leading-relaxed max-w-2xl">
              Saring berita permasalahan dan aspirasi di 6 Kabupaten/Kota Papua Barat Daya,
              kelompokkan otomatis ke Komite I s.d. IV, lalu unduh rekap PDF atau Excel lengkap
              dengan tautan sumber berita.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowClipModal(true)}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-navy/30 bg-white hover:bg-navy-subtle text-navy text-xs font-semibold transition-colors"
            >
              <Plus className="w-4 h-4 text-gold-dark" strokeWidth={1.75} aria-hidden="true" />
              <span>Klip Manual</span>
            </button>
            <button
              type="button"
              disabled={filteredItems.length === 0}
              onClick={() =>
                handleCopyWhatsApp(
                  filteredItems,
                  committeeFilter !== 'Semua' ? (committeeFilter as IssueRadarCommittee) : undefined
                )
              }
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-surface-border bg-white hover:bg-surface-muted disabled:opacity-45 text-ink text-xs font-semibold transition-colors"
            >
              {copiedTarget === (committeeFilter !== 'Semua' ? committeeFilter : 'all') ? (
                <Check className="w-4 h-4 text-status-green" strokeWidth={2} aria-hidden="true" />
              ) : (
                <Copy className="w-4 h-4 text-navy" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span>
                {copiedTarget === (committeeFilter !== 'Semua' ? committeeFilter : 'all')
                  ? 'Tersalin'
                  : 'Salin Rekap WA'}
              </span>
            </button>
            <button
              type="button"
              disabled={filteredItems.length === 0}
              onClick={() =>
                exportRadarExcel(filteredItems, {
                  filterLabel: exportFilterLabel,
                  periodLabel: activePeriodLabel,
                  committeeOnly:
                    committeeFilter !== 'Semua'
                      ? (committeeFilter as IssueRadarCommittee)
                      : undefined,
                })
              }
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-surface-border bg-white hover:bg-surface-muted disabled:opacity-45 text-ink text-xs font-semibold transition-colors"
            >
              <FileSpreadsheet
                className="w-4 h-4 text-status-green"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Unduh Excel</span>
            </button>
            <button
              type="button"
              disabled={filteredItems.length === 0}
              onClick={() =>
                exportRadarPdf(filteredItems, {
                  filterLabel: exportFilterLabel,
                  periodLabel: activePeriodLabel,
                  committeeOnly:
                    committeeFilter !== 'Semua'
                      ? (committeeFilter as IssueRadarCommittee)
                      : undefined,
                })
              }
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-navy hover:bg-navy-light disabled:opacity-45 text-white text-xs font-semibold transition-colors"
            >
              <FileText className="w-4 h-4 text-gold-warm" strokeWidth={1.75} aria-hidden="true" />
              <span>Unduh PDF Rekap</span>
            </button>
          </div>
        </div>

        {/* Live Screening Form */}
        <div className="pt-4 border-t border-surface-border space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-4 space-y-1">
              <label htmlFor="radar-preset" className="block text-xs font-semibold text-navy">
                Fokus Screening Berita
              </label>
              <select
                id="radar-preset"
                value={preset}
                onChange={(e) => setPreset(e.target.value as RadarFetchPreset)}
                className="w-full min-h-[44px] px-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink focus:border-navy"
              >
                {RADAR_FETCH_PRESETS.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2 space-y-1">
              <label htmlFor="radar-fetch-period" className="block text-xs font-semibold text-navy">
                Rentang Berita
              </label>
              <select
                id="radar-fetch-period"
                value={fetchPeriod}
                onChange={(e) => setFetchPeriod(e.target.value as RadarFetchPeriod)}
                className="w-full min-h-[44px] px-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink focus:border-navy"
              >
                {RADAR_FETCH_PERIODS.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-4 space-y-1">
              <label htmlFor="radar-custom-query" className="block text-xs font-semibold text-navy">
                Kata Kunci Tambahan (Opsional)
              </label>
              <input
                id="radar-custom-query"
                type="text"
                value={customQuery}
                onChange={(e) => setCustomQuery(e.target.value)}
                placeholder="Contoh: jalan rusak, banjir sorong, dana otsus..."
                className="w-full min-h-[44px] px-3.5 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink placeholder:text-ink-muted focus:border-navy"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="button"
                disabled={fetchingRss}
                onClick={handleFetchRss}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-navy hover:bg-navy-light disabled:opacity-60 text-white text-xs font-semibold transition-colors"
              >
                {fetchingRss ? (
                  <Loader2
                    className="w-4 h-4 animate-spin text-gold-warm"
                    aria-hidden="true"
                  />
                ) : (
                  <RefreshCw
                    className="w-4 h-4 text-gold-warm"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                )}
                <span>{fetchingRss ? 'Menyaring...' : 'Screening Berita'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <label
              htmlFor="radar-only-issues"
              className="inline-flex items-center gap-2.5 min-h-[36px] text-ink font-medium select-none"
            >
              <input
                id="radar-only-issues"
                type="checkbox"
                checked={onlyIssues}
                onChange={(e) => setOnlyIssues(e.target.checked)}
                className="w-4 h-4 rounded border-surface-border accent-navy"
              />
              <span>
                Hanya simpan berita kendala &amp; masalah publik PBD (otomatis saring berita
                seremonial)
              </span>
            </label>
            <span className="text-ink-muted">{selectedPresetMeta.description}</span>
          </div>

          {/* Loading State Announcement */}
          {fetchingRss && (
            <div
              role="status"
              aria-live="polite"
              className="p-3.5 rounded-lg bg-navy-subtle border border-navy/20 flex items-center gap-2.5 text-xs text-navy font-medium"
            >
              <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              <span>
                Menarik berita PBD dan menyaring kendala daerah per Komite I s.d. IV...
              </span>
            </div>
          )}

          {/* Error State */}
          {fetchError && !fetchingRss && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start justify-between gap-3 text-xs text-status-red"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <div className="font-bold">Screening berita gagal dijalankan</div>
                  <p className="mt-0.5 text-ink-secondary">{fetchError}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFetchError(null)}
                aria-label="Tutup pesan gagal"
                className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded hover:bg-red-100"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Last Screening Result Audit Strip */}
          {lastFetchSummary && !fetchingRss && (
            <div className="p-3.5 rounded-lg bg-surface-muted border border-surface-border space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-ink font-medium">{lastFetchSummary.message}</div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-ink-secondary">
                  {lastFetchSummary.aiModel && (
                    <span className="px-2 py-0.5 rounded bg-white border border-surface-border font-semibold text-navy">
                      Mesin: {lastFetchSummary.aiEngine === 'gemini' ? `Gemini (${lastFetchSummary.aiModel})` : lastFetchSummary.aiModel}
                    </span>
                  )}
                  {lastFetchSummary.filteredOutSamples.length > 0 && (
                    <button
                      type="button"
                      aria-expanded={showScreenedOut}
                      onClick={() => setShowScreenedOut((prev) => !prev)}
                      className="min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-surface-border text-navy font-semibold hover:bg-navy-subtle transition-colors"
                    >
                      <span>
                        {showScreenedOut
                          ? 'Sembunyikan Berita Disaring'
                          : `Lihat ${lastFetchSummary.filteredOutCount} Berita Disaring`}
                      </span>
                      {showScreenedOut ? (
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              {lastFetchSummary.fallbackReason && (
                <p className="text-[11px] text-status-amber">
                  Catatan mesin AI: {lastFetchSummary.fallbackReason}
                </p>
              )}

              {showScreenedOut && lastFetchSummary.filteredOutSamples.length > 0 && (
                <ul className="pt-2 border-t border-surface-border space-y-1.5 text-[11px] text-ink-secondary">
                  {lastFetchSummary.filteredOutSamples.map((s, idx) => (
                    <li key={`${s.title}-${idx}`} className="flex flex-wrap items-baseline gap-1.5">
                      <span className="font-semibold text-ink">{s.title}</span>
                      <span className="text-ink-muted">({s.sourceName})</span>
                      <span className="text-gold-dark">Alasan: {s.reason}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 2. Committee Summary Strip (Clickable Filter) */}
      <section aria-label="Ringkasan kendala per Komite" className="bg-white border border-surface-border rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-navy">
              Sebaran Kendala Aktif per Komite &amp; Senator PBD ({activePeriodLabel})
            </h3>
            <p className="text-[11px] text-ink-muted mt-0.5">
              Klik salah satu Komite untuk memfokuskan rekap dan ekspor khusus Komite tersebut.
            </p>
          </div>
          {committeeFilter !== 'Semua' && (
            <button
              type="button"
              onClick={() => setCommitteeFilter('Semua')}
              className="min-h-[36px] px-3 py-1 rounded-lg bg-navy-subtle text-xs font-semibold text-navy hover:bg-navy hover:text-white transition-colors"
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
                aria-pressed={active}
                onClick={() =>
                  setCommitteeFilter((prev) => (prev === row.committee ? 'Semua' : row.committee))
                }
                className={`p-3.5 rounded-lg border text-left transition-colors ${
                  active
                    ? 'border-navy bg-navy-subtle'
                    : 'border-surface-border bg-surface-muted/40 hover:border-navy/40'
                }`}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-bold text-navy">{row.committee}</span>
                  <span className="font-serif text-xl font-semibold text-navy tabular-nums">
                    {row.count}
                  </span>
                </div>
                <div className="text-[11px] font-medium text-ink truncate mt-0.5">
                  {row.senator}
                </div>
                <div className="text-[11px] text-ink-muted truncate">{row.scope}</div>
                <div className="mt-2 flex items-center justify-between text-[11px]">
                  <span className={row.urgent > 0 ? 'font-semibold text-status-red' : 'text-ink-muted'}>
                    {row.urgent > 0 ? `${row.urgent} urgensi tinggi` : '0 urgensi tinggi'}
                  </span>
                  <span className="text-ink-muted tabular-nums">{row.pct}%</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full bg-surface-border rounded-full overflow-hidden">
                  <div
                    className="h-full bg-navy"
                    style={{ width: `${row.count > 0 ? Math.max(8, row.pct) : 0}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Filter, Periode Laporan & Mode Rekap Bar */}
      <section className="bg-white border border-surface-border rounded-xl p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Status Filter Chips */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter status isu">
            {(
              [
                { key: 'aktif', label: `Aktif (${counts.aktif})` },
                { key: 'baru', label: `Perlu Ditinjau (${counts.baru})` },
                { key: 'aspirasi', label: `Bahan Aspirasi (${counts.aspirasi})` },
                { key: 'ditindaklanjuti', label: `Diteruskan (${counts.ditindaklanjuti})` },
                { key: 'diabaikan', label: `Diabaikan (${counts.diabaikan})` },
                { key: 'semua', label: `Semua (${items.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                aria-pressed={statusFilter === tab.key}
                onClick={() => setStatusFilter(tab.key)}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  statusFilter === tab.key
                    ? 'bg-navy text-white'
                    : 'bg-surface-muted text-ink-secondary hover:text-navy'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* View Mode Toggle: Rekap per Komite vs Daftar Kronologis */}
          <div
            className="inline-flex items-center p-1 rounded-lg bg-surface-muted border border-surface-border self-start lg:self-auto"
            role="group"
            aria-label="Mode tampilan rekap"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'komite'}
              onClick={() => setViewMode('komite')}
              className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                viewMode === 'komite'
                  ? 'bg-white text-navy shadow-card'
                  : 'text-ink-secondary hover:text-navy'
              }`}
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Rekap per Komite</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'daftar'}
              onClick={() => setViewMode('daftar')}
              className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                viewMode === 'daftar'
                  ? 'bg-white text-navy shadow-card'
                  : 'text-ink-secondary hover:text-navy'
              }`}
            >
              <List className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Daftar Kronologis</span>
            </button>
          </div>
        </div>

        {/* Search + Period + Regency + Committee Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
          <div className="sm:col-span-2 lg:col-span-4 relative">
            <label htmlFor="radar-search" className="sr-only">
              Cari judul, topik, media, atau catatan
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
              placeholder="Cari kendala, lokasi, media, atau catatan..."
              className="w-full min-h-[44px] pl-9 pr-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink placeholder:text-ink-muted focus:border-navy"
            />
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="radar-period-filter" className="sr-only">
              Filter periode laporan
            </label>
            <select
              id="radar-period-filter"
              value={viewPeriod}
              onChange={(e) => setViewPeriod(e.target.value as ViewPeriodKey)}
              className="w-full min-h-[44px] px-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink focus:border-navy"
            >
              <option value="semua">Periode: Semua Tanggal</option>
              <option value="7d">Periode: 7 Hari Terakhir</option>
              <option value="30d">Periode: 30 Hari Terakhir</option>
              <option value="bulan_ini">Periode: Bulan Ini</option>
              <option value="custom">Periode: Pilih Tanggal</option>
            </select>
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="radar-regency-filter" className="sr-only">
              Filter wilayah PBD
            </label>
            <select
              id="radar-regency-filter"
              value={regencyFilter}
              onChange={(e) => setRegencyFilter(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink focus:border-navy"
            >
              <option value="Semua">Semua Wilayah PBD</option>
              {RADAR_REGENCIES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="radar-committee-filter" className="sr-only">
              Filter Komite DPD RI
            </label>
            <select
              id="radar-committee-filter"
              value={committeeFilter}
              onChange={(e) => setCommitteeFilter(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink focus:border-navy"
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

        {/* Custom Date Range Inputs */}
        {viewPeriod === 'custom' && (
          <div className="pt-2 border-t border-surface-border grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg">
            <div className="space-y-1">
              <label htmlFor="radar-date-from" className="block text-xs font-semibold text-navy">
                Dari Tanggal
              </label>
              <input
                id="radar-date-from"
                type="date"
                value={customDateFrom}
                onChange={(e) => setCustomDateFrom(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="radar-date-to" className="block text-xs font-semibold text-navy">
                Sampai Tanggal
              </label>
              <input
                id="radar-date-to"
                type="date"
                value={customDateTo}
                onChange={(e) => setCustomDateTo(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink"
              />
            </div>
          </div>
        )}
      </section>

      {/* 4. Main Recap Output Area */}
      {items.length === 0 ? (
        <section className="bg-white border border-surface-border rounded-xl p-8 sm:p-10 text-center space-y-3">
          <h3 className="font-serif text-lg font-semibold text-navy">
            Belum Ada Hasil Screening Berita Kendala PBD
          </h3>
          <p className="text-xs text-ink-secondary max-w-md mx-auto leading-relaxed">
            Klik tombol Screening Berita untuk menarik berita kendala terbaru dari 6 Kabupaten/Kota
            Papua Barat Daya dan mengelompokkannya otomatis ke Komite I s.d. IV.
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
              <span>{fetchingRss ? 'Menyaring Berita...' : 'Mulai Screening Berita PBD'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowClipModal(true)}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-surface-border hover:bg-surface-muted text-navy text-xs font-semibold transition-colors"
            >
              <Plus className="w-4 h-4 text-gold-dark" aria-hidden="true" />
              <span>Tambah Klip Manual</span>
            </button>
          </div>
        </section>
      ) : filteredItems.length === 0 ? (
        <section className="bg-white border border-surface-border rounded-xl p-8 sm:p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-ink">
            Tidak ada berita kendala yang cocok dengan kombinasi filter saat ini.
          </p>
          <p className="text-xs text-ink-secondary">
            Ubah periode tanggal, status, atau kata kunci pencarian untuk melihat data lainnya.
          </p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('aktif');
              setViewPeriod('semua');
              setCustomDateFrom('');
              setCustomDateTo('');
              setRegencyFilter('Semua');
              setCommitteeFilter('Semua');
              setSearchQuery('');
            }}
            className="min-h-[44px] px-4 py-2 rounded-lg bg-navy hover:bg-navy-light text-white text-xs font-semibold transition-colors"
          >
            Reset Semua Filter
          </button>
        </section>
      ) : viewMode === 'komite' ? (
        /* Mode Rekap per Komite I - IV */
        <div className="space-y-5">
          {recapSections.map((sec) => {
            const isCollapsed = Boolean(collapsedCommittees[sec.committee]);
            return (
              <section
                key={sec.committee}
                className="bg-white border border-surface-border border-t-2 border-t-navy rounded-xl overflow-hidden"
              >
                {/* Committee Header Banner */}
                <div className="p-4 sm:p-5 bg-surface-muted/70 border-b border-surface-border flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-navy text-white text-xs font-bold">
                        {sec.committee}
                      </span>
                      <span className="text-xs font-semibold text-gold-dark">{sec.memberCode}</span>
                      <h3 className="font-serif text-base sm:text-lg font-semibold text-navy">
                        {sec.senatorName}
                      </h3>
                      <span className="px-2 py-0.5 rounded bg-white border border-surface-border text-xs font-bold text-navy tabular-nums">
                        {sec.items.length} temuan
                      </span>
                      {sec.highUrgencyCount > 0 && (
                        <span className="px-2 py-0.5 rounded bg-red-50 border border-red-200 text-xs font-semibold text-status-red tabular-nums">
                          {sec.highUrgencyCount} urgensi tinggi
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-ink-secondary">{sec.executiveBrief}</p>
                    <p className="text-[11px] text-ink-muted">Bidang: {sec.shortScope}</p>
                  </div>

                  {/* Per-Committee Quick Export & Collapse */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={sec.items.length === 0}
                      onClick={() => handleCopyWhatsApp(sec.items, sec.committee)}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-surface-border bg-white hover:bg-navy-subtle disabled:opacity-45 text-navy text-xs font-semibold transition-colors"
                    >
                      {copiedTarget === sec.committee ? (
                        <Check className="w-3.5 h-3.5 text-status-green" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{copiedTarget === sec.committee ? 'Tersalin' : 'WA'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={sec.items.length === 0}
                      onClick={() =>
                        exportRadarExcel(sec.items, {
                          filterLabel: exportFilterLabel,
                          periodLabel: activePeriodLabel,
                          committeeOnly: sec.committee,
                        })
                      }
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-surface-border bg-white hover:bg-navy-subtle disabled:opacity-45 text-ink text-xs font-semibold transition-colors"
                    >
                      <FileSpreadsheet
                        className="w-3.5 h-3.5 text-status-green"
                        aria-hidden="true"
                      />
                      <span>Excel</span>
                    </button>
                    <button
                      type="button"
                      disabled={sec.items.length === 0}
                      onClick={() =>
                        exportRadarPdf(sec.items, {
                          filterLabel: exportFilterLabel,
                          periodLabel: activePeriodLabel,
                          committeeOnly: sec.committee,
                        })
                      }
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-surface-border bg-white hover:bg-navy-subtle disabled:opacity-45 text-ink text-xs font-semibold transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5 text-status-red" aria-hidden="true" />
                      <span>PDF</span>
                    </button>
                    <button
                      type="button"
                      aria-expanded={!isCollapsed}
                      aria-label={`${isCollapsed ? 'Tampilkan' : 'Sembunyikan'} daftar ${sec.committee}`}
                      onClick={() =>
                        setCollapsedCommittees((prev) => ({
                          ...prev,
                          [sec.committee]: !prev[sec.committee],
                        }))
                      }
                      className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg border border-surface-border bg-white hover:bg-surface-muted text-navy transition-colors"
                    >
                      {isCollapsed ? (
                        <ChevronDown className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <ChevronUp className="w-4 h-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {!isCollapsed &&
                  (sec.items.length === 0 ? (
                    <div className="p-5 text-xs text-ink-muted">
                      Belum ada temuan berita kendala pada {sec.committee} untuk periode dan filter
                      terpilih.
                    </div>
                  ) : (
                    <ul className="divide-y divide-surface-border">
                      {sec.items.map((item) => renderIssueRow(item, false))}
                    </ul>
                  ))}
              </section>
            );
          })}
        </div>
      ) : (
        /* Mode Daftar Kronologis */
        <section className="bg-white border border-surface-border rounded-xl overflow-hidden">
          <ul className="divide-y divide-surface-border">
            {filteredItems.map((item) => renderIssueRow(item, true))}
          </ul>
        </section>
      )}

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
                <div className="text-xs font-semibold text-gold-warm">
                  Input Manual Kliping Kendala
                </div>
                <h3 id="clip-modal-title" className="mt-0.5 font-serif text-lg font-semibold text-white">
                  Simpan Temuan dari Sosmed / Portal Berita
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowClipModal(false)}
                aria-label="Tutup form kliping"
                className="min-w-[44px] min-h-[44px] rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center"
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
                    className="w-full min-h-[44px] px-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink"
                  >
                    <option value="sosmed_clip">Klip Media Sosial (IG/FB/TikTok)</option>
                    <option value="youtube">Video YouTube / Berita TV</option>
                    <option value="berita_rss">Tautan Portal Berita</option>
                    <option value="laporan_staf">Catatan Lapangan Staf</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="clip-source-name" className="block text-xs font-semibold text-navy">
                    Nama Platform / Media
                  </label>
                  <input
                    id="clip-source-name"
                    type="text"
                    required
                    value={clipSourceName}
                    onChange={(e) => setClipSourceName(e.target.value)}
                    placeholder="Contoh: Instagram @info_sorong / Radar Sorong"
                    className="w-full min-h-[44px] px-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="clip-url" className="block text-xs font-semibold text-navy">
                  Link Berita / Postingan (Akan Tampil di PDF &amp; Excel)
                </label>
                <input
                  id="clip-url"
                  type="url"
                  value={clipSourceUrl}
                  onChange={(e) => setClipSourceUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full min-h-[44px] px-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="clip-title" className="block text-xs font-semibold text-navy">
                  Judul Singkat Kendala / Keluhan Publik
                </label>
                <input
                  id="clip-title"
                  type="text"
                  required
                  value={clipTitle}
                  onChange={(e) => setClipTitle(e.target.value)}
                  placeholder="Contoh: Jalan Penghubung Distrik Rusak Parah, Warga Minta Perbaikan"
                  className="w-full min-h-[44px] px-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="clip-summary" className="block text-xs font-semibold text-navy">
                  Ringkasan Inti Permasalahan
                </label>
                <textarea
                  id="clip-summary"
                  rows={3}
                  value={clipSummary}
                  onChange={(e) => setClipSummary(e.target.value)}
                  placeholder="Tempel ringkasan keluhan atau isi berita. Sistem otomatis memetakan wilayah, Komite I-IV, dan urgensi."
                  className="w-full px-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink"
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
                    className="w-full min-h-[44px] px-2.5 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink"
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
                    className="w-full min-h-[44px] px-2.5 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink"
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
                    className="w-full min-h-[44px] px-2.5 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink"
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
                  Catatan Tindak Lanjut (Opsional)
                </label>
                <input
                  id="clip-notes"
                  type="text"
                  value={clipNotes}
                  onChange={(e) => setClipNotes(e.target.value)}
                  placeholder="Contoh: Perlu diverifikasi saat reses di Kota Sorong"
                  className="w-full min-h-[44px] px-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink"
                />
              </div>

              <div className="pt-3 border-t border-surface-border flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowClipModal(false)}
                  className="min-h-[44px] px-4 py-2 rounded-lg border border-surface-border text-xs font-semibold text-ink-secondary hover:bg-surface-muted"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingClip}
                  className="min-h-[44px] px-5 py-2 rounded-lg bg-navy hover:bg-navy-light disabled:opacity-60 text-white text-xs font-semibold"
                >
                  {savingClip ? 'Mengklasifikasi & Menyimpan...' : 'Simpan ke Rekap Komite'}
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
            ? `Berita "${confirmDeleteItem.title}" akan dihapus permanen dari database Radar Isu PBD.`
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
