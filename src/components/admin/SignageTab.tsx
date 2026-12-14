'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Tv,
  Plus,
  Pencil,
  Trash2,
  ExternalLink,
  Copy,
  Check,
  ArrowUp,
  ArrowDown,
  Film,
  Image as ImageIcon,
  Globe,
  Upload,
  X,
  Save,
  Loader2,
  Info,
  Play,
  SkipForward,
  RefreshCw,
  Megaphone,
  Newspaper,
  Radio,
} from 'lucide-react';
import type {
  SignageItem,
  SignageMediaType,
  SignageRemoteAction,
  SignageSettings,
} from '@/types/portal';
import { createSupabaseBrowserClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB

function getTypeMeta(type: SignageMediaType): { label: string; badgeClass: string } {
  switch (type) {
    case 'video':
      return {
        label: 'VIDEO',
        badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
      };
    case 'image':
      return {
        label: 'GAMBAR',
        badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
      };
    case 'banner':
      return {
        label: 'BANNER VIP',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-300',
      };
    case 'news':
      return {
        label: 'BERITA AUTO',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    default:
      return {
        label: 'EXPLAINER',
        badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      };
  }
}

export function SignageTab({
  items,
  setItems,
  settings,
  setSettings,
  onNotify,
}: {
  items: SignageItem[];
  setItems: React.Dispatch<React.SetStateAction<SignageItem[]>>;
  settings: SignageSettings;
  setSettings: React.Dispatch<React.SetStateAction<SignageSettings>>;
  onNotify: (msg: string) => void;
}) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const [previewScale, setPreviewScale] = useState(0.42);

  // Settings form state
  const [runningText, setRunningText] = useState(settings.runningText);
  const [showPiketWidget, setShowPiketWidget] = useState(settings.showPiketWidget);
  const [showHeaderBar, setShowHeaderBar] = useState(settings.showHeaderBar ?? true);
  const [showNewsSidebar, setShowNewsSidebar] = useState(settings.showNewsSidebar ?? true);
  const [savingSettings, setSavingSettings] = useState(false);

  // Remote command state
  const [sendingCmd, setSendingCmd] = useState<string | null>(null);
  const [addingNewsQuick, setAddingNewsQuick] = useState(false);

  // Add / Edit Item Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<SignageItem | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formSubtitle, setFormSubtitle] = useState('');
  const [formBadgeText, setFormBadgeText] = useState('SELAMAT DATANG');
  const [formType, setFormType] = useState<SignageMediaType>('image');
  const [formUrl, setFormUrl] = useState('');
  const [formDuration, setFormDuration] = useState(12);
  const [formActive, setFormActive] = useState(true);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [savingItem, setSavingItem] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Row states
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<SignageItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const activeCount = items.filter((i) => i.isActive).length;

  // Keep mini 1280x720 TV preview iframe perfectly scaled to its container
  useEffect(() => {
    const el = previewContainerRef.current;
    if (!el) return;
    const updateScale = () => {
      const w = el.clientWidth;
      if (w > 0) setPreviewScale(w / 1280);
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  async function handleCopyTvLink() {
    const url = `${window.location.origin}/tv`;
    await navigator.clipboard.writeText(url);
    setCopiedLink(true);
    onNotify('Link Layar TV (/tv) disalin ke clipboard.');
    setTimeout(() => setCopiedLink(false), 2500);
  }

  async function sendRemoteCommand(
    action: Exclude<SignageRemoteAction, 'none'>,
    activeItemId?: string | null,
    successMsg?: string
  ) {
    const key = activeItemId ? `${action}-${activeItemId}` : action;
    setSendingCmd(key);
    try {
      const res = await fetch('/api/signage/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, activeItemId: activeItemId ?? null }),
      });
      const json = await res.json();
      if (!res.ok || !json.data) {
        onNotify(json.error ?? 'Gagal mengirim perintah ke layar TV.');
        return;
      }
      setSettings(json.data as SignageSettings);
      if (action === 'reload') {
        setPreviewKey((k) => k + 1);
      }
      if (successMsg) onNotify(successMsg);
    } catch {
      onNotify('Gagal menghubungi server.');
    } finally {
      setSendingCmd(null);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch('/api/signage/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          runningText: runningText.trim(),
          showPiketWidget,
          showHeaderBar,
          showNewsSidebar,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.data) {
        onNotify(json.error ?? 'Gagal menyimpan pengaturan Display TV.');
        return;
      }
      setSettings(json.data as SignageSettings);
      onNotify('Pengaturan tersimpan. Layar TV langsung sinkron secara real-time.');
    } catch {
      onNotify('Gagal menghubungi server.');
    } finally {
      setSavingSettings(false);
    }
  }

  function openCreateModal(presetType: SignageMediaType = 'image') {
    setEditingItem(null);
    setFormType(presetType);
    setFormTitle(
      presetType === 'news' ? 'Headline Berita & Kegiatan Terbaru' : ''
    );
    setFormSubtitle('');
    setFormBadgeText('SELAMAT DATANG');
    setFormUrl('');
    setFormDuration(presetType === 'banner' || presetType === 'news' ? 15 : 12);
    setFormActive(true);
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(item: SignageItem) {
    setEditingItem(item);
    setFormTitle(item.title);
    setFormSubtitle(item.subtitle || '');
    setFormBadgeText(item.badgeText || 'PENGUMUMAN RESMI');
    setFormType(item.type);
    setFormUrl(item.mediaUrl);
    setFormDuration(item.durationSeconds || 12);
    setFormActive(item.isActive);
    setFormError(null);
    setModalOpen(true);
  }

  async function handleQuickAddNewsSlide() {
    const existing = items.find((i) => i.type === 'news');
    if (existing) {
      if (!existing.isActive) {
        await handleToggleActive(existing);
      } else {
        onNotify('Slide Berita Terbaru Otomatis sudah ada di playlist TV.');
      }
      return;
    }

    setAddingNewsQuick(true);
    try {
      const res = await fetch('/api/signage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Headline Berita & Kegiatan Terbaru',
          subtitle: '',
          badgeText: 'KABAR TERBARU',
          type: 'news',
          mediaUrl: '',
          durationSeconds: 15,
          isActive: true,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.data) {
        onNotify(json.error ?? 'Gagal menambahkan slide berita.');
        return;
      }
      setItems((prev) => [...prev, json.data as SignageItem]);
      onNotify('Slide Berita Terbaru Otomatis ditambahkan ke playlist TV.');
    } catch {
      onNotify('Gagal menghubungi server.');
    } finally {
      setAddingNewsQuick(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);

    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) {
      setFormError('Format file harus berupa Video (MP4/WebM) atau Gambar (JPG/PNG/WebP).');
      return;
    }

    if (isVideo && file.size > MAX_VIDEO_BYTES) {
      setFormError('Ukuran video maksimal 50 MB agar tetap lancar diputar di Smart TV.');
      return;
    }
    if (isImage && file.size > MAX_IMAGE_BYTES) {
      setFormError('Ukuran gambar maksimal 10 MB.');
      return;
    }

    if (!isSupabaseConfigured()) {
      setFormError(
        'Supabase Storage belum dikonfigurasi. Silakan masukkan URL media secara langsung.'
      );
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setFormError('Gagal menginisialisasi koneksi Supabase Storage.');
      return;
    }

    setUploadingFile(true);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || (isVideo ? 'mp4' : 'jpg');
      const safeName = file.name
        .replace(/\.[^/.]+$/, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 40);
      const storagePath = `signage/${Date.now()}-${safeName || 'media'}.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from('portal-media')
        .upload(storagePath, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type,
        });

      if (uploadErr) {
        setFormError(`Upload gagal: ${uploadErr.message}`);
        return;
      }

      const { data: pubData } = supabase.storage
        .from('portal-media')
        .getPublicUrl(storagePath);

      setFormUrl(pubData.publicUrl);
      setFormType(isVideo ? 'video' : 'image');
      if (!formTitle.trim()) {
        setFormTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' '));
      }
      onNotify(`File "${file.name}" berhasil diunggah ke storage.`);
    } catch {
      setFormError('Terjadi kesalahan saat mengunggah file.');
    } finally {
      setUploadingFile(false);
      e.target.value = '';
    }
  }

  async function handleSaveItem(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSavingItem(true);

    const payload = {
      title: formTitle.trim(),
      subtitle: formSubtitle.trim(),
      badgeText: formBadgeText.trim(),
      type: formType,
      mediaUrl: formUrl.trim(),
      durationSeconds: Number(formDuration) || 12,
      isActive: formActive,
    };

    try {
      if (editingItem) {
        const res = await fetch(`/api/signage/${editingItem.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok || !json.data) {
          setFormError(json.error ?? 'Gagal memperbarui konten.');
          return;
        }
        setItems((prev) =>
          prev.map((row) => (row.id === editingItem.id ? (json.data as SignageItem) : row))
        );
        setModalOpen(false);
        onNotify(`Konten "${(json.data as SignageItem).title}" diperbarui.`);
      } else {
        const res = await fetch('/api/signage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok || !json.data) {
          setFormError(json.error ?? 'Gagal menambah konten.');
          return;
        }
        setItems((prev) => [...prev, json.data as SignageItem]);
        setModalOpen(false);
        onNotify(`Konten "${(json.data as SignageItem).title}" ditambahkan ke playlist TV.`);
      }
    } catch {
      setFormError('Gagal menghubungi server.');
    } finally {
      setSavingItem(false);
    }
  }

  async function handleToggleActive(item: SignageItem) {
    setBusyId(item.id);
    try {
      const res = await fetch(`/api/signage/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        setItems((prev) =>
          prev.map((row) => (row.id === item.id ? (json.data as SignageItem) : row))
        );
        onNotify(
          `"${item.title}" ${!item.isActive ? 'diaktifkan' : 'dinonaktifkan'}. Layar TV otomatis menyesuaikan.`
        );
      }
    } finally {
      setBusyId(null);
    }
  }

  async function handleMove(index: number, direction: -1 | 1) {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= items.length) return;

    const reordered = [...items];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);
    const updatedList = reordered.map((item, idx) => ({ ...item, orderIndex: idx }));
    setItems(updatedList);

    try {
      const res = await fetch('/api/signage/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderedIds: updatedList.map((i) => i.id) }),
      });
      if (res.ok) {
        onNotify('Urutan playlist diperbarui secara real-time.');
      } else {
        onNotify('Gagal menyimpan urutan playlist.');
      }
    } catch {
      onNotify('Gagal menghubungi server.');
    }
  }

  async function executeDelete() {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/signage/${confirmDelete.id}`, { method: 'DELETE' });
      if (res.ok) {
        setItems((prev) => prev.filter((row) => row.id !== confirmDelete.id));
        onNotify(`Konten "${confirmDelete.title}" dihapus dari playlist.`);
        setConfirmDelete(null);
      } else {
        onNotify('Gagal menghapus konten.');
      }
    } catch {
      onNotify('Gagal menghubungi server.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* TOP CONTROL ROOM: Mini Live Preview + Remote Control & Quick Actions */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Mini Live TV Preview */}
        <div className="xl:col-span-7 bg-white border border-surface-border rounded-2xl shadow-card overflow-hidden flex flex-col">
          <div className="px-4 py-3.5 border-b border-surface-border flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-navy text-gold flex items-center justify-center shrink-0">
                <Tv className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-navy">Live Preview Layar TV</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                    <Radio className="w-3 h-3 animate-pulse" />
                    <span>Sinkron Real-Time</span>
                  </span>
                </div>
                <p className="text-[11px] text-ink-muted">
                  Tampilan aktual dari <code className="font-mono">/tv</code> untuk Smart TV ruang tamu.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopyTvLink}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-surface-border hover:bg-surface-muted text-navy text-[11px] font-semibold rounded-lg transition-colors"
              >
                {copiedLink ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedLink ? 'Tersalin' : 'Copy Link TV'}</span>
              </button>
              <Link
                href="/tv"
                target="_blank"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-navy hover:bg-navy-light text-white text-[11px] font-bold rounded-lg shadow-sm transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5 text-gold" />
                <span>Buka Layar TV</span>
              </Link>
            </div>
          </div>

          <div className="p-3 bg-[#091529]">
            <div
              ref={previewContainerRef}
              className="relative w-full aspect-video rounded-xl overflow-hidden border border-white/15 bg-black"
            >
              <iframe
                key={previewKey}
                src="/tv"
                title="Live Preview TV Lobi"
                className="border-0 pointer-events-none origin-top-left"
                style={{
                  width: '1280px',
                  height: '720px',
                  transform: `scale(${previewScale})`,
                }}
              />
            </div>
          </div>
        </div>

        {/* Right: Remote Control & 1-Click Content Actions */}
        <div className="xl:col-span-5 flex flex-col gap-4">
          <div className="bg-white border border-surface-border rounded-2xl p-5 shadow-card space-y-3.5">
            <div>
              <h3 className="text-sm font-extrabold text-navy">Remote Control Layar TV</h3>
              <p className="text-xs text-ink-secondary mt-0.5">
                Kendalikan TV lobi langsung dari sini tanpa harus mendekati layar Smart TV.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={sendingCmd === 'next' || activeCount === 0}
                onClick={() =>
                  sendRemoteCommand('next', null, 'Perintah Next Slide dikirim ke layar TV.')
                }
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 bg-navy hover:bg-navy-light disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-sm transition-colors"
              >
                {sendingCmd === 'next' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <SkipForward className="w-4 h-4 text-gold" />
                )}
                <span>Skip Konten Berikutnya</span>
              </button>

              <button
                type="button"
                disabled={sendingCmd === 'reload'}
                onClick={() =>
                  sendRemoteCommand('reload', null, 'Layar TV sedang di-refresh otomatis.')
                }
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 border border-surface-border hover:bg-surface-muted disabled:opacity-50 text-navy text-xs font-bold rounded-xl transition-colors"
              >
                {sendingCmd === 'reload' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4 text-navy" />
                )}
                <span>Refresh Layar TV</span>
              </button>
            </div>
          </div>

          <div className="bg-white border border-surface-border rounded-2xl p-5 shadow-card space-y-3 flex-1">
            <div>
              <h3 className="text-sm font-extrabold text-navy">Aksi Cepat Tambah Konten</h3>
              <p className="text-xs text-ink-secondary mt-0.5">
                Buat banner pengumuman besar atau tambahkan media ke playlist TV dalam 1 klik.
              </p>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => openCreateModal('banner')}
                className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-950 text-xs font-bold transition-colors text-left"
              >
                <span className="inline-flex items-center gap-2">
                  <Megaphone className="w-4 h-4 text-amber-700 shrink-0" />
                  <span>+ Banner Sambutan Tamu VIP / Pengumuman</span>
                </span>
                <Plus className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => openCreateModal('image')}
                className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-surface-muted/70 hover:bg-surface-muted border border-surface-border text-navy text-xs font-bold transition-colors text-left"
              >
                <span className="inline-flex items-center gap-2">
                  <Film className="w-4 h-4 text-navy shrink-0" />
                  <span>+ Upload Video MP4 / Poster Gambar</span>
                </span>
                <Plus className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                disabled={addingNewsQuick}
                onClick={handleQuickAddNewsSlide}
                className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 disabled:opacity-60 border border-emerald-200 text-emerald-900 text-xs font-bold transition-colors text-left"
              >
                <span className="inline-flex items-center gap-2">
                  {addingNewsQuick ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <Newspaper className="w-4 h-4 text-emerald-700 shrink-0" />
                  )}
                  <span>+ Slide Headline Berita Terbaru (Otomatis)</span>
                </span>
                <Plus className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Pengaturan Global Layar TV */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white border border-surface-border rounded-2xl p-5 shadow-card space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-navy">Pengaturan Tampilan &amp; Overlay TV</h3>
            <p className="text-xs text-ink-secondary mt-0.5">
              Perubahan langsung diterapkan ke layar TV lobi secara real-time tanpa perlu refresh manual.
            </p>
          </div>
          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-navy hover:bg-navy-light disabled:opacity-60 text-white text-xs font-bold rounded-xl shadow-sm transition-colors"
          >
            {savingSettings ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5 text-gold" />
            )}
            <span>{savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
          </button>
        </div>

        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1.5">
            Running Text (Teks Berjalan di Bawah Layar)
          </label>
          <textarea
            rows={2}
            value={runningText}
            onChange={(e) => setRunningText(e.target.value)}
            placeholder="Contoh: Selamat Datang ... | Jam Layanan: 08.00 – 16.30 WIT | ..."
            className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
          />
          <p className="text-[11px] text-ink-muted mt-1">
            Tip: Pisahkan beberapa pengumuman dengan tanda <code className="font-mono bg-surface-muted px-1 rounded">|</code> agar tampil dengan pemisah simbol ◆ di layar TV.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-surface-muted/60 border border-surface-border cursor-pointer">
            <div className="flex items-start gap-2.5 min-w-0">
              <Tv className="w-4 h-4 text-gold-dark shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-navy">Header Instansi &amp; Jam WIT</div>
                <p className="text-[11px] text-ink-secondary mt-0.5">
                  Bar logo DPD RI, judul konten &amp; jam di atas layar.
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={showHeaderBar}
              onChange={(e) => setShowHeaderBar(e.target.checked)}
              className="w-4 h-4 accent-navy rounded shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-surface-muted/60 border border-surface-border cursor-pointer">
            <div className="flex items-start gap-2.5 min-w-0">
              <Info className="w-4 h-4 text-gold-dark shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="text-xs font-bold text-navy">Widget Petugas Piket</div>
                <p className="text-[11px] text-ink-secondary mt-0.5">
                  Tampilkan daftar petugas piket kebersihan hari ini.
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={showPiketWidget}
              onChange={(e) => setShowPiketWidget(e.target.checked)}
              className="w-4 h-4 accent-navy rounded shrink-0"
            />
          </label>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-surface-muted/60 border border-surface-border cursor-pointer">
            <div className="flex items-start gap-2.5 min-w-0">
              <Newspaper className="w-4 h-4 text-gold-dark shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-navy">Panel Berita &amp; QR (Split-Screen)</div>
                <p className="text-[11px] text-ink-secondary mt-0.5">
                  Isi sisi kanan konten vertikal 9:16 dengan berita &amp; QR.
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={showNewsSidebar}
              onChange={(e) => setShowNewsSidebar(e.target.checked)}
              className="w-4 h-4 accent-navy rounded shrink-0"
            />
          </label>
        </div>
      </form>

      {/* Manajemen Playlist */}
      <div className="bg-white border border-surface-border rounded-2xl shadow-card overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-surface-border flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-extrabold text-navy">
              Playlist Konten TV ({activeCount} aktif / {items.length} total)
            </h3>
            <p className="text-xs text-ink-secondary mt-0.5">
              Klik <strong>Putar Sekarang</strong> untuk langsung menampilkan konten tersebut di TV, atau nonaktifkan untuk langsung melewatinya.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openCreateModal('image')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 bg-navy hover:bg-navy-light text-white text-xs font-bold rounded-xl shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4 text-gold" strokeWidth={2} />
            <span>Tambah Konten</span>
          </button>
        </div>

        {items.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Tv className="w-10 h-10 text-ink-muted mx-auto" strokeWidth={1.5} />
            <div className="text-sm font-bold text-navy">Playlist TV Masih Kosong</div>
            <p className="text-xs text-ink-secondary">
              Tambahkan banner pengumuman, video MP4, gambar, atau slide berita untuk diputar di TV lobi.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-surface-border">
            {items.map((item, idx) => {
              const typeMeta = getTypeMeta(item.type);
              return (
                <div
                  key={item.id}
                  className={`p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors ${
                    item.isActive ? 'hover:bg-surface-muted/40' : 'bg-surface-muted/40 opacity-70'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    {/* Reorder Buttons */}
                    <div className="flex flex-col items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMove(idx, -1)}
                        title="Pindah ke atas"
                        className="p-1 rounded hover:bg-surface-muted disabled:opacity-30 text-ink-secondary hover:text-navy"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-[11px] font-mono font-bold text-ink-muted">
                        #{idx + 1}
                      </span>
                      <button
                        type="button"
                        disabled={idx === items.length - 1}
                        onClick={() => handleMove(idx, 1)}
                        title="Pindah ke bawah"
                        className="p-1 rounded hover:bg-surface-muted disabled:opacity-30 text-ink-secondary hover:text-navy"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Preview Thumbnail */}
                    <div className="w-20 h-12 rounded-xl bg-navy/10 border border-surface-border overflow-hidden flex items-center justify-center shrink-0">
                      {item.type === 'image' ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.mediaUrl}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : item.type === 'video' ? (
                        <Film className="w-5 h-5 text-navy" />
                      ) : item.type === 'banner' ? (
                        <Megaphone className="w-5 h-5 text-amber-700" />
                      ) : item.type === 'news' ? (
                        <Newspaper className="w-5 h-5 text-emerald-700" />
                      ) : (
                        <Globe className="w-5 h-5 text-indigo-700" />
                      )}
                    </div>

                    {/* Info */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-navy truncate">{item.title}</span>
                        <span
                          className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${typeMeta.badgeClass}`}
                        >
                          {typeMeta.label}
                        </span>
                        <span className="text-[11px] text-ink-muted font-medium">
                          {item.type === 'video'
                            ? 'Durasi: Otomatis sesuai video'
                            : `Durasi: ${item.durationSeconds} detik`}
                        </span>
                      </div>
                      <div className="text-[11px] text-ink-secondary truncate mt-0.5">
                        {item.type === 'banner'
                          ? item.subtitle || item.badgeText || 'Banner pengumuman layar penuh'
                          : item.type === 'news'
                          ? 'Menampilkan 4 berita terbaru langsung dari CMS Berita'
                          : <span className="font-mono text-ink-muted">{item.mediaUrl}</span>}
                      </div>
                    </div>
                  </div>

                  {/* Controls */}
                  <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={!item.isActive || sendingCmd === `play_item-${item.id}`}
                      onClick={() =>
                        sendRemoteCommand(
                          'play_item',
                          item.id,
                          `Layar TV langsung memutar "${item.title}".`
                        )
                      }
                      title="Langsung tayangkan konten ini di layar TV"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-navy hover:bg-navy-light disabled:opacity-40 text-white text-[11px] font-bold transition-colors"
                    >
                      {sendingCmd === `play_item-${item.id}` ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Play className="w-3 h-3 text-gold" />
                      )}
                      <span>Putar Sekarang</span>
                    </button>

                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleToggleActive(item)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                        item.isActive
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                          : 'bg-stone-100 text-stone-600 border-stone-200 hover:bg-stone-200'
                      }`}
                    >
                      {item.isActive ? 'Aktif' : 'Nonaktif'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      title="Edit konten"
                      className="p-1.5 rounded-lg text-ink-secondary hover:text-navy hover:bg-surface-muted transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(item)}
                      title="Hapus konten"
                      className="p-1.5 rounded-lg text-ink-secondary hover:text-status-red hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Konten */}
      {modalOpen && (
        <div
          onClick={() => setModalOpen(false)}
          className="fixed inset-0 z-50 bg-navy-dark/70 flex items-center justify-center p-4 overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-white rounded-2xl shadow-elevated overflow-hidden"
          >
            <div className="bg-navy text-white px-6 py-4 flex items-center justify-between">
              <h3 className="text-base font-extrabold">
                {editingItem ? 'Edit Konten Display TV' : 'Tambah Konten Display TV'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg bg-navy-dark hover:bg-navy-light text-stone-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveItem} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-status-red font-medium">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1.5">
                  Tipe Konten *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {(
                    [
                      { value: 'banner', label: 'Banner VIP', icon: Megaphone },
                      { value: 'image', label: 'Gambar', icon: ImageIcon },
                      { value: 'video', label: 'Video MP4', icon: Film },
                      { value: 'news', label: 'Berita Auto', icon: Newspaper },
                      { value: 'embed', label: 'Explainer', icon: Globe },
                    ] as const
                  ).map(({ value, label, icon: Icon }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => {
                        setFormType(value);
                        if ((value === 'banner' || value === 'news') && formDuration < 12) {
                          setFormDuration(15);
                        }
                        if (value === 'news' && !formTitle.trim()) {
                          setFormTitle('Headline Berita & Kegiatan Terbaru');
                        }
                      }}
                      className={`flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-xl text-[11px] font-bold border transition-colors ${
                        formType === value
                          ? 'bg-navy text-white border-navy'
                          : 'bg-surface-muted/50 text-ink-secondary border-surface-border hover:bg-surface-muted'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {formType === 'banner' ? (
                <>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                      Badge / Label Atas
                    </label>
                    <input
                      type="text"
                      value={formBadgeText}
                      onChange={(e) => setFormBadgeText(e.target.value)}
                      placeholder="Contoh: SELAMAT DATANG, PENGUMUMAN RESMI, AGENDA HARI INI"
                      className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                      Judul Besar Banner *
                    </label>
                    <input
                      type="text"
                      required
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      placeholder="Contoh: Selamat Datang Rombongan Kunjungan Kerja Kabupaten Raja Ampat"
                      className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                      Isi / Keterangan Tambahan
                    </label>
                    <textarea
                      rows={3}
                      value={formSubtitle}
                      onChange={(e) => setFormSubtitle(e.target.value)}
                      placeholder="Contoh: Rapat Koordinasi & Penyerapan Aspirasi Daerah (Ruang Aula Lt. 1, Pukul 10.00 WIT)"
                      className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                    />
                  </div>
                </>
              ) : formType === 'news' ? (
                <>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                      Judul Referensi Slide *
                    </label>
                    <input
                      type="text"
                      required
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      placeholder="Headline Berita & Kegiatan Terbaru"
                      className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                    />
                  </div>
                  <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                    Slide ini otomatis menampilkan 4 berita terbaru yang berstatus <strong>Published</strong> dari tab CMS Berita beserta QR Code portal.
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                      Judul Konten *
                    </label>
                    <input
                      type="text"
                      required
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      placeholder="Contoh: Poster Layanan Aspirasi, Video Profil Kantor"
                      className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                    />
                  </div>

                  {formType !== 'embed' && (
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                        Upload File{' '}
                        {formType === 'video'
                          ? 'Video (MP4/WebM, maks 50 MB)'
                          : 'Gambar (JPG/PNG/WebP, maks 10 MB)'}
                      </label>
                      <label className="flex items-center justify-center gap-2 w-full px-4 py-3 border-2 border-dashed border-surface-border hover:border-navy rounded-xl bg-surface-muted/40 cursor-pointer text-xs font-semibold text-navy transition-colors">
                        {uploadingFile ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Mengunggah ke Storage...</span>
                          </>
                        ) : (
                          <>
                            <Upload className="w-4 h-4 text-gold-dark" />
                            <span>Pilih File dari Komputer / HP</span>
                          </>
                        )}
                        <input
                          type="file"
                          accept={formType === 'video' ? 'video/mp4,video/webm' : 'image/*'}
                          onChange={handleFileUpload}
                          disabled={uploadingFile}
                          className="hidden"
                        />
                      </label>
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                      URL Media *
                    </label>
                    <input
                      type="text"
                      required
                      value={formUrl}
                      onChange={(e) => setFormUrl(e.target.value)}
                      placeholder={
                        formType === 'embed'
                          ? '/explainer/dpd-pbd-16x9.html'
                          : 'Otomatis terisi saat upload, atau tempel URL langsung...'
                      }
                      className="w-full px-3.5 py-2.5 text-sm font-mono bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                    />
                  </div>
                </>
              )}

              {formType !== 'video' && (
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-navy mb-1">
                    Durasi Tampil (Detik) *
                  </label>
                  <input
                    type="number"
                    min={3}
                    max={600}
                    required
                    value={formDuration}
                    onChange={(e) => setFormDuration(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:border-navy"
                  />
                </div>
              )}

              <label className="inline-flex items-center gap-2 text-xs font-bold text-navy cursor-pointer">
                <input
                  type="checkbox"
                  checked={formActive}
                  onChange={(e) => setFormActive(e.target.checked)}
                  className="w-4 h-4 accent-navy rounded"
                />
                <span>Langsung tampilkan di layar TV (Aktif)</span>
              </label>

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
                  disabled={savingItem || uploadingFile}
                  className="px-5 py-2.5 bg-navy hover:bg-navy-light disabled:opacity-60 text-white text-xs font-bold rounded-xl"
                >
                  {savingItem ? 'Menyimpan...' : 'Simpan Konten'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDelete !== null}
        title="Hapus Konten dari Playlist TV?"
        description="Konten ini tidak akan lagi diputar di layar TV lobi."
        detail={confirmDelete ? confirmDelete.title : undefined}
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        variant="danger"
        loading={deleting}
        onConfirm={executeDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
