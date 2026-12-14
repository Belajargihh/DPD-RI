'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  Newspaper,
  Users,
  LogOut,
  Plus,
  Trash2,
  CheckCircle2,
  Menu,
  X,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
  Upload,
  Images,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  ClipboardCheck,
  CheckSquare,
  Tv,
  Radio,
} from 'lucide-react';
import { EASE_EXECUTIVE } from '@/components/motion/MotionPrimitives';
import type {
  CleaningCheckReport,
  CleaningTask,
  InventoryCheckReport,
  InventoryItem,
  IssueRadarItem,
  Post,
  PostCategory,
  PostStatus,
  Senator,
  SignageItem,
  SignageSettings,
} from '@/types/portal';
import { POST_CATEGORIES } from '@/lib/constants';
import { formatIndonesianDate } from '@/lib/utils';
import { InventoryTab } from './InventoryTab';
import { CleaningTab } from './CleaningTab';
import { SignageTab } from './SignageTab';
import { RadarIsuTab } from './RadarIsuTab';

type TabKey =
  | 'ringkasan'
  | 'radar'
  | 'berita'
  | 'senator'
  | 'inventaris'
  | 'kebersihan'
  | 'signage';

interface NavItem {
  key: TabKey;
  group: 'publikasi' | 'operasional';
  label: string;
  subtitle: string;
  icon: typeof LayoutDashboard;
  badge?: number;
}

export function AdminDashboardClient({
  initialPosts,
  initialSenators,
  initialInventory,
  initialCheckReports,
  inventoryNeedsSetup,
  initialCleaningTasks,
  initialCleaningReports,
  cleaningNeedsSetup,
  initialSignageItems,
  initialSignageSettings,
  initialRadarItems,
  radarNeedsSetup,
  adminEmail,
}: {
  initialPosts: Post[];
  initialSenators: Senator[];
  initialInventory: InventoryItem[];
  initialCheckReports: InventoryCheckReport[];
  inventoryNeedsSetup: boolean;
  initialCleaningTasks: CleaningTask[];
  initialCleaningReports: CleaningCheckReport[];
  cleaningNeedsSetup: boolean;
  initialSignageItems: SignageItem[];
  initialSignageSettings: SignageSettings;
  initialRadarItems: IssueRadarItem[];
  radarNeedsSetup: boolean;
  adminEmail: string;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>('ringkasan');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const mobileMenuBtnRef = useRef<HTMLButtonElement | null>(null);

  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [senators, setSenators] = useState<Senator[]>(initialSenators);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>(initialInventory);
  const [checkReports, setCheckReports] = useState<InventoryCheckReport[]>(initialCheckReports);
  const [cleaningTasks, setCleaningTasks] = useState<CleaningTask[]>(initialCleaningTasks);
  const [cleaningReports, setCleaningReports] =
    useState<CleaningCheckReport[]>(initialCleaningReports);
  const [signageItems, setSignageItems] = useState<SignageItem[]>(initialSignageItems);
  const [signageSettings, setSignageSettings] = useState<SignageSettings>(initialSignageSettings);
  const [radarItems, setRadarItems] = useState<IssueRadarItem[]>(initialRadarItems);

  const [showNewPostForm, setShowNewPostForm] = useState(false);
  const [postTitle, setPostTitle] = useState('');
  const [postCategory, setPostCategory] = useState<PostCategory>('Kegiatan Kantor');
  const [postExcerpt, setPostExcerpt] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postThumb, setPostThumb] = useState('/images/news/sosialisasi-1.jpg');
  const [postPhotoFiles, setPostPhotoFiles] = useState<{ file: File; previewUrl: string }[]>([]);
  const [postFormError, setPostFormError] = useState<string | null>(null);
  const [postSenatorId, setPostSenatorId] = useState('');
  const [postStatus, setPostStatus] = useState<PostStatus>('published');
  const [savingPost, setSavingPost] = useState(false);

  const [editingSenator, setEditingSenator] = useState<Senator | null>(null);
  const [senBio, setSenBio] = useState('');
  const [senCommittee, setSenCommittee] = useState('');
  const [senAlkelText, setSenAlkelText] = useState('');
  const [savingSen, setSavingSen] = useState(false);

  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!showNewPostForm && !sidebarOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showNewPostForm) {
          setShowNewPostForm(false);
        } else if (sidebarOpen) {
          setSidebarOpen(false);
          mobileMenuBtnRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showNewPostForm, sidebarOpen]);

  function notify(msg: string) {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  }

  async function handleLogout() {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    router.push('/admin/login');
    router.refresh();
  }

  function handleSelectPostPhotos(e: React.ChangeEvent<HTMLInputElement>) {
    setPostFormError(null);
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const remaining = Math.max(0, 10 - postPhotoFiles.length);
    if (remaining === 0) {
      setPostFormError('Maksimal 10 foto per berita.');
      e.target.value = '';
      return;
    }

    const accepted: { file: File; previewUrl: string }[] = [];
    for (const file of files.slice(0, remaining)) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        setPostFormError('Format foto harus JPG, PNG, atau WEBP.');
        continue;
      }
      if (file.size > 8 * 1024 * 1024) {
        setPostFormError(`Foto "${file.name}" melebihi 8 MB.`);
        continue;
      }
      accepted.push({ file, previewUrl: URL.createObjectURL(file) });
    }

    if (accepted.length > 0) {
      setPostPhotoFiles((prev) => [...prev, ...accepted]);
    }
    e.target.value = '';
  }

  function handleRemovePostPhoto(idx: number) {
    setPostPhotoFiles((prev) => {
      const target = prev[idx];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  }

  function handleMovePostPhoto(idx: number, direction: -1 | 1) {
    setPostPhotoFiles((prev) => {
      const nextIdx = idx + direction;
      if (nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
  }

  function closeNewPostModal() {
    setShowNewPostForm(false);
    setPostFormError(null);
  }

  async function handleCreatePost(e: React.FormEvent) {
    e.preventDefault();
    setPostFormError(null);
    setSavingPost(true);
    try {
      const formData = new FormData();
      formData.append('title', postTitle);
      formData.append('category', postCategory);
      formData.append('excerpt', postExcerpt);
      formData.append('content', postContent);
      formData.append('thumbnailUrl', postThumb);
      formData.append('senatorId', postSenatorId || '');
      formData.append('status', postStatus);
      for (const item of postPhotoFiles) {
        formData.append('photos', item.file);
      }

      const res = await fetch('/api/posts', {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        setPostFormError(json.error ?? 'Gagal menyimpan berita. Periksa kembali isian Anda.');
        return;
      }
      if (json.data) {
        setPosts((prev) => [json.data as Post, ...prev]);
        postPhotoFiles.forEach((item) => URL.revokeObjectURL(item.previewUrl));
        setPostPhotoFiles([]);
        setShowNewPostForm(false);
        setPostTitle('');
        setPostExcerpt('');
        setPostContent('');
        setPostSenatorId('');
        notify('Berita baru berhasil disimpan ke database.');
      }
    } catch {
      setPostFormError('Gagal menghubungi server. Coba kirim ulang.');
    } finally {
      setSavingPost(false);
    }
  }

  async function handleTogglePostStatus(post: Post) {
    const nextStatus: PostStatus = post.status === 'published' ? 'draft' : 'published';
    const res = await fetch(`/api/posts/${post.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: nextStatus }),
    });
    const json = await res.json();
    if (res.ok && json.data) {
      setPosts((prev) => prev.map((p) => (p.id === post.id ? (json.data as Post) : p)));
      notify(`Status berita diubah menjadi ${nextStatus === 'published' ? 'Terbit' : 'Draft'}.`);
    }
  }

  async function handleDeletePost(id: string) {
    const res = await fetch(`/api/posts/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== id));
      notify('Berita berhasil dihapus.');
    }
  }

  async function handleSaveSenator(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSenator) return;
    setSavingSen(true);
    try {
      const parsedAlkel = senAlkelText
        .split(',')
        .map((item) => item.trim())
        .filter((item) => item.length >= 2);

      const res = await fetch(`/api/senators/${editingSenator.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editingSenator.name,
          committee: senCommittee,
          alatKelengkapan: parsedAlkel.length > 0 ? parsedAlkel : [senCommittee],
          roleTitle: editingSenator.roleTitle,
          bio: senBio,
          focusAreas: editingSenator.focusAreas,
        }),
      });
      const json = await res.json();
      if (res.ok && json.data) {
        setSenators((prev) =>
          prev.map((s) => (s.id === editingSenator.id ? (json.data as Senator) : s))
        );
        setEditingSenator(null);
        notify('Profil senator berhasil diperbarui.');
      }
    } finally {
      setSavingSen(false);
    }
  }

  const publishedCount = useMemo(
    () => posts.filter((p) => p.status === 'published').length,
    [posts]
  );
  const draftCount = posts.length - publishedCount;
  const inventoryIssueCount = useMemo(
    () => inventoryItems.filter((item) => item.condition !== 'BAIK').length,
    [inventoryItems]
  );
  const activeSignageCount = useMemo(
    () => signageItems.filter((i) => i.isActive).length,
    [signageItems]
  );
  const radarNewCount = useMemo(
    () => radarItems.filter((i) => i.status === 'baru').length,
    [radarItems]
  );
  const radarCuratedCount = useMemo(
    () => radarItems.filter((i) => i.status === 'aspirasi' || i.status === 'ditindaklanjuti').length,
    [radarItems]
  );
  const latestInventoryReport = checkReports[0] ?? null;
  const latestCleaningReport = cleaningReports[0] ?? null;

  const navItems: NavItem[] = [
    {
      key: 'ringkasan',
      group: 'publikasi',
      label: 'Ringkasan',
      subtitle: 'Ikhtisar publikasi Humas, radar isu daerah, dan operasional kantor hari ini.',
      icon: LayoutDashboard,
    },
    {
      key: 'radar',
      group: 'publikasi',
      label: 'Radar Isu PBD',
      subtitle: 'Pemantauan berita daerah (Google News RSS), klip sosmed, dan pemetaan aspirasi ke Komite I s.d. IV.',
      icon: Radio,
      badge: radarNewCount > 0 ? radarNewCount : radarItems.length,
    },
    {
      key: 'berita',
      group: 'publikasi',
      label: 'CMS Berita',
      subtitle: 'Kelola publikasi berita resmi, agenda reses, dan galeri foto.',
      icon: Newspaper,
      badge: posts.length,
    },
    {
      key: 'senator',
      group: 'publikasi',
      label: 'Profil 4 Senator',
      subtitle: 'Perbarui komite, alat kelengkapan, dan profil Anggota DPD RI Dapil PBD.',
      icon: Users,
    },
    {
      key: 'inventaris',
      group: 'operasional',
      label: 'Inventaris BMN',
      subtitle: 'Cek fisik barang inventaris kantor, laporan berkala, dan ekspor Excel/PDF.',
      icon: ClipboardCheck,
      badge: inventoryItems.length,
    },
    {
      key: 'kebersihan',
      group: 'operasional',
      label: 'Kebersihan Kantor',
      subtitle: 'Daftar tugas piket ruangan, laporan cek harian, dan rekap bulanan.',
      icon: CheckSquare,
      badge: cleaningTasks.length,
    },
    {
      key: 'signage',
      group: 'operasional',
      label: 'Display TV Lobi',
      subtitle: 'Kelola playlist tayangan, teks berjalan, dan tampilan Smart TV lobi (/tv).',
      icon: Tv,
      badge: activeSignageCount,
    },
  ];

  const publicationNav = navItems.filter((n) => n.group === 'publikasi');
  const operationalNav = navItems.filter((n) => n.group === 'operasional');
  const currentTabMeta = navItems.find((n) => n.key === activeTab) ?? navItems[0];

  function selectTab(key: TabKey) {
    setActiveTab(key);
    setSidebarOpen(false);
  }

  function renderNavGroup(title: string, items: NavItem[]) {
    return (
      <div className="space-y-1">
        <div
          className={`px-3 pt-2 pb-1 text-[11px] font-semibold text-stone-300 ${
            sidebarCollapsed ? 'lg:sr-only' : ''
          }`}
        >
          {title}
        </div>
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => selectTab(item.key)}
              title={item.label}
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
              className={`relative w-full min-h-[44px] flex items-center rounded-lg text-[13px] font-semibold transition-colors ${
                sidebarCollapsed
                  ? 'lg:justify-center lg:px-0 justify-between gap-3 px-3.5 py-2.5'
                  : 'justify-between gap-3 px-3.5 py-2.5'
              } ${
                active
                  ? 'bg-gold-warm text-navy-dark font-bold'
                  : 'text-stone-200 hover:text-white hover:bg-white/10'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-2 bottom-2 w-1 rounded-r bg-navy-dark"
                />
              )}
              <span className="inline-flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-navy-dark' : 'text-gold-warm'}`}
                  strokeWidth={active ? 2 : 1.75}
                  aria-hidden="true"
                />
                <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                  {item.label}
                </span>
              </span>
              {typeof item.badge === 'number' && (
                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-bold tabular-nums shrink-0 ${
                    sidebarCollapsed ? 'lg:hidden' : ''
                  } ${
                    active ? 'bg-navy-dark/15 text-navy-dark' : 'bg-white/10 text-stone-100'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-muted flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-navy-dark/60 lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Left Institutional Navigation Shell */}
      <aside
        aria-label="Sidebar Dashboard"
        className={`fixed inset-y-0 left-0 z-50 bg-navy-dark text-white flex flex-col justify-between transition-[width,transform] duration-200 lg:static lg:translate-x-0 lg:h-screen lg:sticky lg:top-0 shrink-0 border-r border-white/10 ${
          sidebarCollapsed ? 'w-64 lg:w-[76px]' : 'w-64 xl:w-72'
        } ${sidebarOpen ? 'translate-x-0 shadow-elevated' : '-translate-x-full'}`}
      >
        <div className="flex flex-col min-h-0 flex-1 overflow-y-auto">
          {/* Sidebar Brand Header */}
          <div
            className={`border-b border-white/15 flex items-center gap-3 ${
              sidebarCollapsed ? 'lg:justify-center lg:px-0 px-5 py-4' : 'justify-between px-5 py-4'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-md bg-white p-1 shrink-0 flex items-center justify-center">
                <Image
                  src="/images/logo-dpd.png"
                  alt="Logo DPD RI"
                  width={32}
                  height={32}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className={`leading-tight min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <div className="text-[11px] font-semibold text-gold-warm">Portal Staf</div>
                <div className="font-serif text-sm font-semibold text-white truncate">
                  DPD RI PBD
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setSidebarOpen(false);
                mobileMenuBtnRef.current?.focus();
              }}
              aria-label="Tutup menu navigasi"
              className="lg:hidden min-w-[40px] min-h-[40px] rounded-lg text-stone-200 hover:text-white hover:bg-white/10 flex items-center justify-center"
            >
              <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>

          {/* Grouped Navigation */}
          <nav
            className={`space-y-4 ${sidebarCollapsed ? 'lg:p-2.5 p-3.5' : 'p-3.5'}`}
            aria-label="Navigasi Dashboard Admin"
          >
            {renderNavGroup('Publikasi & Profil', publicationNav)}
            <div className="border-t border-white/10 pt-2">
              {renderNavGroup('Operasional Kantor', operationalNav)}
            </div>
          </nav>
        </div>

        {/* Sidebar Bottom User & Actions */}
        <div
          className={`border-t border-white/15 space-y-2 ${
            sidebarCollapsed ? 'lg:p-2.5 p-3.5' : 'p-3.5'
          }`}
        >
          <div
            className={`px-3 py-2 rounded-lg bg-navy border border-white/10 text-xs ${
              sidebarCollapsed ? 'lg:hidden' : ''
            }`}
          >
            <div className="text-[11px] font-semibold text-gold-warm">Akun Staf</div>
            <div className="text-stone-100 font-medium truncate mt-0.5">{adminEmail}</div>
          </div>

          <Link
            href="/"
            title="Lihat Website Publik"
            aria-label="Lihat Website Publik"
            className={`w-full min-h-[44px] inline-flex items-center rounded-lg text-xs font-semibold text-stone-200 hover:text-white hover:bg-white/10 transition-colors ${
              sidebarCollapsed
                ? 'lg:justify-center lg:px-0 justify-between px-3 py-2.5'
                : 'justify-between px-3 py-2.5'
            }`}
          >
            <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Portal Publik</span>
            <ExternalLink className="w-4 h-4 text-gold-warm shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            title="Keluar Sesi"
            aria-label="Keluar Sesi"
            className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-white/10 hover:bg-red-700 text-xs font-semibold text-white transition-colors ${
              sidebarCollapsed ? 'lg:px-0 px-3 py-2.5' : 'px-3 py-2.5'
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Keluar Sesi</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Institutional Top Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-surface-border px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              ref={mobileMenuBtnRef}
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu navigasi"
              aria-expanded={sidebarOpen}
              className="lg:hidden min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-surface-border text-navy hover:bg-surface-muted text-xs font-semibold transition-colors shrink-0"
            >
              <Menu className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Menu</span>
            </button>

            <button
              type="button"
              onClick={() => setSidebarCollapsed((v) => !v)}
              aria-label={sidebarCollapsed ? 'Perluas sidebar' : 'Perkecil sidebar'}
              aria-expanded={!sidebarCollapsed}
              title={sidebarCollapsed ? 'Perluas sidebar' : 'Perkecil sidebar'}
              className="hidden lg:inline-flex min-w-[40px] min-h-[40px] items-center justify-center rounded-lg border border-surface-border text-navy hover:bg-surface-muted transition-colors shrink-0"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <PanelLeftClose className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>

            <div className="min-w-0">
              <h1 className="font-serif text-lg sm:text-2xl font-semibold text-navy truncate">
                {currentTabMeta.label}
              </h1>
              <p className="text-xs text-ink-muted truncate hidden sm:block">
                {currentTabMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {(activeTab === 'ringkasan' || activeTab === 'berita') && (
              <button
                type="button"
                onClick={() => setShowNewPostForm(true)}
                aria-label="Tambah Berita Baru"
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 bg-navy hover:bg-navy-light text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4 text-gold-warm shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span className="sm:hidden">Berita</span>
                <span className="hidden sm:inline">Tambah Berita</span>
              </button>
            )}
          </div>
        </header>

        <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
          <AnimatePresence>
            {feedback && (
              <motion.div
                key={feedback}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                transition={{ duration: 0.18, ease: EASE_EXECUTIVE }}
                role="status"
                aria-live="polite"
                className={`fixed bottom-5 right-5 z-[80] max-w-sm w-[calc(100vw-2.5rem)] sm:w-auto rounded-xl border shadow-elevated px-4 py-3 flex items-center gap-3 ${
                  feedback.toLowerCase().startsWith('gagal')
                    ? 'bg-red-950 border-red-700 text-white'
                    : 'bg-navy-dark border-gold text-white'
                }`}
              >
                {feedback.toLowerCase().startsWith('gagal') ? (
                  <AlertCircle className="w-4 h-4 text-red-300 shrink-0" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-gold-warm shrink-0" strokeWidth={2} aria-hidden="true" />
                )}
                <span className="text-xs sm:text-sm font-medium leading-snug flex-1">
                  {feedback}
                </span>
                <button
                  type="button"
                  onClick={() => setFeedback(null)}
                  aria-label="Tutup notifikasi"
                  className="p-1.5 rounded-md hover:bg-white/10 text-stone-200 hover:text-white transition-colors shrink-0"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* TAB 1: RINGKASAN (Decision-Driven Operational Overview) */}
          {activeTab === 'ringkasan' && (
            <div className="space-y-6">
              {/* Grounded Horizontal Operational Telemetry Strip */}
              <div className="bg-white border border-surface-border rounded-xl overflow-hidden">
                <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-surface-border">
                  <div className="p-5">
                    <dt className="text-xs font-semibold text-ink-muted">Publikasi Berita</dt>
                    <dd className="mt-1 font-serif text-2xl font-semibold text-navy tabular-nums">
                      {publishedCount} Terbit
                    </dd>
                    <p className="mt-1 text-xs text-ink-secondary">
                      {draftCount > 0 ? `${draftCount} draf menunggu publikasi` : 'Semua berita sudah terbit'}
                    </p>
                  </div>

                  <div className="p-5">
                    <dt className="text-xs font-semibold text-ink-muted">Inventaris Kantor (BMN)</dt>
                    <dd className="mt-1 font-serif text-2xl font-semibold text-navy tabular-nums">
                      {inventoryItems.length} Aset
                    </dd>
                    <p className="mt-1 text-xs text-ink-secondary">
                      {inventoryIssueCount > 0
                        ? `${inventoryIssueCount} aset perlu perhatian kondisi`
                        : 'Seluruh aset tercatat kondisi baik'}
                    </p>
                  </div>

                  <div className="p-5">
                    <dt className="text-xs font-semibold text-ink-muted">Piket Kebersihan</dt>
                    <dd className="mt-1 font-serif text-2xl font-semibold text-navy tabular-nums">
                      {cleaningTasks.length} Tugas
                    </dd>
                    <p className="mt-1 text-xs text-ink-secondary">
                      {cleaningReports.length} laporan pengecekan tersimpan
                    </p>
                  </div>

                  <div className="p-5">
                    <dt className="text-xs font-semibold text-ink-muted">Display TV Lobi</dt>
                    <dd className="mt-1 font-serif text-2xl font-semibold text-navy tabular-nums">
                      {activeSignageCount} / {signageItems.length} Aktif
                    </dd>
                    <p className="mt-1 text-xs text-ink-secondary">
                      {signageSettings.runningText.trim().length > 0
                        ? 'Teks berjalan aktif di /tv'
                        : 'Teks berjalan belum diisi'}
                    </p>
                  </div>
                </dl>
              </div>

              {/* Actionable 2-Column Workspace */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left: Recent Publications Queue */}
                <section className="lg:col-span-7 bg-white border border-surface-border rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-surface-border flex items-center justify-between gap-3">
                    <div>
                      <h2 className="font-serif text-lg font-semibold text-navy">
                        Publikasi Terbaru
                      </h2>
                      <p className="text-xs text-ink-muted">
                        Tinjau status terbit atau sunting langsung dari daftar ini.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectTab('berita')}
                      className="text-xs font-semibold text-navy hover:text-gold-dark underline-offset-4 hover:underline shrink-0"
                    >
                      Kelola Semua
                    </button>
                  </div>

                  {posts.length === 0 ? (
                    <div className="p-8 text-center space-y-3">
                      <p className="text-sm font-semibold text-ink">Belum ada publikasi berita.</p>
                      <p className="text-xs text-ink-muted">
                        Tambahkan berita atau pengumuman pertama agar tampil di halaman publik.
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowNewPostForm(true)}
                        className="min-h-[44px] px-4 py-2 bg-navy hover:bg-navy-light text-white text-xs font-semibold rounded-lg"
                      >
                        Tambah Berita Pertama
                      </button>
                    </div>
                  ) : (
                    <ul className="divide-y divide-surface-border">
                      {posts.slice(0, 5).map((post) => (
                        <li
                          key={post.id}
                          className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span
                                className={`px-2 py-0.5 rounded font-semibold text-[11px] ${
                                  post.status === 'published'
                                    ? 'bg-emerald-50 text-status-green border border-emerald-200'
                                    : 'bg-amber-50 text-status-amber border border-amber-200'
                                }`}
                              >
                                {post.status === 'published' ? 'Terbit' : 'Draft'}
                              </span>
                              <span className="font-semibold text-gold-dark">{post.category}</span>
                              <span className="text-ink-muted">
                                {formatIndonesianDate(post.publishedAt)}
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-ink truncate">{post.title}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleTogglePostStatus(post)}
                            className="min-h-[38px] px-3 py-1.5 text-xs font-semibold border border-surface-border rounded-lg text-navy hover:bg-surface-muted transition-colors shrink-0 w-fit"
                          >
                            {post.status === 'published' ? 'Jadikan Draft' : 'Terbitkan'}
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                {/* Right: Operational Checks & Quick Controls */}
                <section className="lg:col-span-5 bg-white border border-surface-border rounded-xl overflow-hidden">
                  <div className="px-5 py-4 border-b border-surface-border">
                    <h2 className="font-serif text-lg font-semibold text-navy">
                      Status Operasional Kantor
                    </h2>
                    <p className="text-xs text-ink-muted">
                      Laporan pengecekan terkini dari setiap unit kerja.
                    </p>
                  </div>

                  <div className="divide-y divide-surface-border">
                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-navy">Radar Isu &amp; Aspirasi PBD</span>
                        <button
                          type="button"
                          onClick={() => selectTab('radar')}
                          className="text-xs font-semibold text-gold-dark hover:text-navy underline-offset-4 hover:underline"
                        >
                          Buka Radar Isu
                        </button>
                      </div>
                      <p className="text-xs text-ink-secondary leading-relaxed">
                        {radarItems.length > 0
                          ? `${radarItems.length} isu tersimpan (${radarNewCount} perlu ditinjau, ${radarCuratedCount} sudah menjadi bahan aspirasi / diteruskan).`
                          : 'Belum ada tarikan berita daerah. Buka Radar Isu untuk menarik berita PBD terbaru.'}
                      </p>
                    </div>

                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-navy">Inventaris BMN</span>
                        <button
                          type="button"
                          onClick={() => selectTab('inventaris')}
                          className="text-xs font-semibold text-gold-dark hover:text-navy underline-offset-4 hover:underline"
                        >
                          Buka Modul
                        </button>
                      </div>
                      <p className="text-xs text-ink-secondary leading-relaxed">
                        {latestInventoryReport
                          ? `Laporan terakhir oleh ${latestInventoryReport.inspectorName} pada ${formatIndonesianDate(latestInventoryReport.checkDate)} (${latestInventoryReport.checkedCount}/${latestInventoryReport.totalItems} item diperiksa).`
                          : 'Belum ada laporan pengecekan inventaris berkala. Buka modul untuk memulai cek fisik.'}
                      </p>
                    </div>

                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-navy">Kebersihan Kantor</span>
                        <button
                          type="button"
                          onClick={() => selectTab('kebersihan')}
                          className="text-xs font-semibold text-gold-dark hover:text-navy underline-offset-4 hover:underline"
                        >
                          Buka Modul
                        </button>
                      </div>
                      <p className="text-xs text-ink-secondary leading-relaxed">
                        {latestCleaningReport
                          ? `Piket ${latestCleaningReport.shift} terakhir oleh ${latestCleaningReport.officerName} pada ${formatIndonesianDate(latestCleaningReport.checkDate)} (${latestCleaningReport.completedCount}/${latestCleaningReport.totalTasks} tugas selesai).`
                          : 'Belum ada laporan piket kebersihan yang tercatat.'}
                      </p>
                    </div>

                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-navy">Display TV Lobi</span>
                        <div className="flex items-center gap-3">
                          <Link
                            href="/tv"
                            target="_blank"
                            className="text-xs font-semibold text-ink-secondary hover:text-navy underline-offset-4 hover:underline"
                          >
                            Buka /tv
                          </Link>
                          <button
                            type="button"
                            onClick={() => selectTab('signage')}
                            className="text-xs font-semibold text-gold-dark hover:text-navy underline-offset-4 hover:underline"
                          >
                            Atur Playlist
                          </button>
                        </div>
                      </div>
                      <p className="text-xs text-ink-secondary leading-relaxed">
                        {activeSignageCount} tayangan aktif dari total {signageItems.length} item
                        playlist yang terdaftar untuk layar lobi.
                      </p>
                    </div>

                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-navy">Profil 4 Senator PBD</span>
                        <button
                          type="button"
                          onClick={() => selectTab('senator')}
                          className="text-xs font-semibold text-gold-dark hover:text-navy underline-offset-4 hover:underline"
                        >
                          Edit Profil
                        </button>
                      </div>
                      <p className="text-xs text-ink-secondary leading-relaxed">
                        {senators.length} profil Anggota DPD RI (B-149 s.d. B-152) aktif di portal
                        publik.
                      </p>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* TAB: RADAR ISU & ASPIRASI PUBLIK PBD */}
          {activeTab === 'radar' && (
            <RadarIsuTab
              items={radarItems}
              setItems={setRadarItems}
              needsTableSetup={radarNeedsSetup}
              onNotify={notify}
            />
          )}

          {/* TAB 2: CMS BERITA */}
          {activeTab === 'berita' && (
            <div className="space-y-4">
              {posts.length === 0 ? (
                <div className="p-10 bg-white border border-surface-border rounded-xl text-center space-y-3">
                  <h2 className="font-serif text-lg font-semibold text-navy">
                    Belum Ada Publikasi Berita
                  </h2>
                  <p className="text-xs text-ink-muted max-w-md mx-auto">
                    Tambahkan laporan kegiatan, pengumuman, atau dokumentasi reses agar tampil di
                    halaman publik portal DPD RI Papua Barat Daya.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowNewPostForm(true)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 bg-navy hover:bg-navy-light text-white text-xs font-semibold rounded-lg"
                  >
                    <Plus className="w-4 h-4 text-gold-warm" strokeWidth={1.75} aria-hidden="true" />
                    <span>Tambah Berita Baru</span>
                  </button>
                </div>
              ) : (
                <div className="bg-white border border-surface-border rounded-xl divide-y divide-surface-border">
                  {posts.map((post) => (
                    <div
                      key={post.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs mb-1.5">
                          <span
                            className={`px-2 py-0.5 rounded font-semibold text-[11px] ${
                              post.status === 'published'
                                ? 'bg-emerald-50 text-status-green border border-emerald-200'
                                : 'bg-amber-50 text-status-amber border border-amber-200'
                            }`}
                          >
                            {post.status === 'published' ? 'Terbit' : 'Draft'}
                          </span>
                          <span className="text-gold-dark font-semibold">{post.category}</span>
                          {post.galleryUrls.length > 1 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-navy-subtle text-navy font-semibold text-[11px]">
                              <Images className="w-3 h-3 text-gold-dark" strokeWidth={1.75} aria-hidden="true" />
                              {post.galleryUrls.length} Foto
                            </span>
                          )}
                          <span className="text-ink-muted">
                            {formatIndonesianDate(post.publishedAt)}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-ink">{post.title}</h3>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleTogglePostStatus(post)}
                          className="min-h-[40px] px-3.5 py-2 text-xs font-semibold border border-surface-border rounded-lg text-navy hover:bg-surface-muted transition-colors"
                        >
                          {post.status === 'published' ? 'Jadikan Draft' : 'Terbitkan'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post.id)}
                          className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-status-red border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
                          aria-label={`Hapus berita ${post.title}`}
                        >
                          <Trash2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PROFIL SENATOR */}
          {activeTab === 'senator' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {senators.map((senator) => {
                const isEditing = editingSenator?.id === senator.id;
                return (
                  <div
                    key={senator.id}
                    className="p-6 bg-white border border-surface-border rounded-xl space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-navy text-white font-mono text-[11px] font-bold">
                            {senator.memberCode}
                          </span>
                          <span className="text-xs font-semibold text-gold-dark">
                            {senator.committee}
                          </span>
                        </div>
                        <h3 className="mt-1.5 font-serif text-lg font-semibold text-navy">
                          {senator.name}
                        </h3>
                      </div>
                      {!isEditing && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSenator(senator);
                            setSenCommittee(senator.committee);
                            setSenAlkelText(senator.alatKelengkapan.join(', '));
                            setSenBio(senator.bio);
                          }}
                          className="min-h-[40px] px-3.5 py-1.5 text-xs font-semibold border border-surface-border rounded-lg text-navy hover:bg-surface-muted transition-colors"
                        >
                          Edit Profil
                        </button>
                      )}
                    </div>

                    {isEditing ? (
                      <form onSubmit={handleSaveSenator} className="space-y-3 pt-2 border-t border-surface-border">
                        <div className="space-y-1">
                          <label
                            htmlFor={`sen-committee-${senator.id}`}
                            className="block text-xs font-semibold text-navy"
                          >
                            Komite Utama
                          </label>
                          <input
                            id={`sen-committee-${senator.id}`}
                            type="text"
                            value={senCommittee}
                            onChange={(e) => setSenCommittee(e.target.value)}
                            placeholder="Contoh: Komite I"
                            className="w-full min-h-[40px] px-3 py-2 text-xs border border-surface-border rounded-lg"
                          />
                        </div>
                        <div className="space-y-1">
                          <label
                            htmlFor={`sen-alkel-${senator.id}`}
                            className="block text-xs font-semibold text-navy"
                          >
                            Alat Kelengkapan (pisahkan dengan koma)
                          </label>
                          <input
                            id={`sen-alkel-${senator.id}`}
                            type="text"
                            value={senAlkelText}
                            onChange={(e) => setSenAlkelText(e.target.value)}
                            className="w-full min-h-[40px] px-3 py-2 text-xs border border-surface-border rounded-lg"
                          />
                        </div>
                        <div className="space-y-1">
                          <label
                            htmlFor={`sen-bio-${senator.id}`}
                            className="block text-xs font-semibold text-navy"
                          >
                            Biografi &amp; Mandat Daerah
                          </label>
                          <textarea
                            id={`sen-bio-${senator.id}`}
                            rows={4}
                            value={senBio}
                            onChange={(e) => setSenBio(e.target.value)}
                            className="w-full px-3 py-2 text-xs border border-surface-border rounded-lg"
                          />
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={savingSen}
                            className="min-h-[40px] px-4 py-2 bg-navy hover:bg-navy-light text-white text-xs font-semibold rounded-lg"
                          >
                            {savingSen ? 'Menyimpan...' : 'Simpan'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingSenator(null)}
                            className="min-h-[40px] px-4 py-2 border border-surface-border hover:bg-surface-muted text-xs font-semibold rounded-lg"
                          >
                            Batal
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <div className="flex flex-wrap gap-1.5">
                          {senator.alatKelengkapan.map((alkel) => (
                            <span
                              key={alkel}
                              className="px-2 py-0.5 rounded bg-navy-subtle text-[11px] font-semibold text-navy"
                            >
                              {alkel}
                            </span>
                          ))}
                        </div>
                        <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
                          {senator.bio}
                        </p>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 4: INVENTARIS KANTOR */}
          {activeTab === 'inventaris' && (
            <InventoryTab
              items={inventoryItems}
              setItems={setInventoryItems}
              checkReports={checkReports}
              setCheckReports={setCheckReports}
              needsTableSetup={inventoryNeedsSetup}
              onNotify={notify}
            />
          )}

          {/* TAB 5: KEBERSIHAN KANTOR */}
          {activeTab === 'kebersihan' && (
            <CleaningTab
              tasks={cleaningTasks}
              setTasks={setCleaningTasks}
              checkReports={cleaningReports}
              setCheckReports={setCleaningReports}
              needsTableSetup={cleaningNeedsSetup}
              onNotify={notify}
            />
          )}

          {/* TAB 6: DISPLAY TV */}
          {activeTab === 'signage' && (
            <SignageTab
              items={signageItems}
              setItems={setSignageItems}
              settings={signageSettings}
              setSettings={setSignageSettings}
              onNotify={notify}
            />
          )}
        </div>
      </div>

      {/* Modal: Tambah Berita / Pengumuman Baru */}
      <AnimatePresence>
        {showNewPostForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={closeNewPostModal}
            className="fixed inset-0 z-50 bg-navy-dark/75 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-post-modal-title"
          >
            <motion.div
              initial={{ opacity: 0, y: 14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.2, ease: EASE_EXECUTIVE }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl max-h-[92svh] bg-white rounded-xl shadow-elevated flex flex-col overflow-hidden"
            >
              <div className="bg-navy-dark text-white px-6 py-4 flex items-start justify-between gap-4 shrink-0 border-b-2 border-gold">
                <div>
                  <div className="text-xs font-semibold text-gold-warm">CMS Publikasi Humas</div>
                  <h3
                    id="new-post-modal-title"
                    className="mt-0.5 font-serif text-lg font-semibold text-white"
                  >
                    Tambah Berita / Pengumuman Baru
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={closeNewPostModal}
                  aria-label="Tutup form tambah berita"
                  className="min-w-[40px] min-h-[40px] rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleCreatePost} className="p-6 overflow-y-auto flex-1 space-y-4">
                {postFormError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs font-medium text-status-red"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
                    <span>{postFormError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="post-title" className="block text-xs font-semibold text-navy">
                      Judul Berita
                    </label>
                    <input
                      id="post-title"
                      type="text"
                      required
                      placeholder="Masukkan judul berita..."
                      value={postTitle}
                      onChange={(e) => setPostTitle(e.target.value)}
                      className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-surface-border rounded-lg focus:border-navy"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="post-category" className="block text-xs font-semibold text-navy">
                      Kategori
                    </label>
                    <select
                      id="post-category"
                      value={postCategory}
                      onChange={(e) => setPostCategory(e.target.value as PostCategory)}
                      className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-surface-border rounded-lg focus:border-navy"
                    >
                      {POST_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="block text-xs font-semibold text-navy">
                      Upload Foto Berita (Maksimal 10 Foto)
                    </span>
                    {postPhotoFiles.length > 0 && (
                      <span className="text-xs font-semibold text-gold-dark tabular-nums">
                        {postPhotoFiles.length} / 10 foto dipilih
                      </span>
                    )}
                  </div>

                  <label className="flex flex-col items-center justify-center gap-2 px-4 py-5 border border-dashed border-navy/30 hover:border-navy bg-surface-muted/50 hover:bg-surface-muted rounded-lg cursor-pointer transition-colors text-center">
                    <Upload className="w-5 h-5 text-gold-dark" strokeWidth={1.75} aria-hidden="true" />
                    <div className="space-y-0.5">
                      <div className="text-xs font-semibold text-navy">
                        Pilih satu atau beberapa foto sekaligus
                      </div>
                      <div className="text-[11px] text-ink-muted">
                        JPG, PNG, WEBP (maks. 8 MB/foto). Foto pertama otomatis menjadi sampul.
                      </div>
                    </div>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleSelectPostPhotos}
                      className="hidden"
                    />
                  </label>

                  {postPhotoFiles.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 pt-1">
                      {postPhotoFiles.map((item, idx) => (
                        <div
                          key={item.previewUrl}
                          className="relative group rounded-lg overflow-hidden border border-surface-border bg-navy-dark aspect-[4/5]"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.previewUrl}
                            alt={`Preview foto ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-navy-dark/85 text-white text-[10px] font-bold">
                            {idx === 0 ? 'Cover' : `#${idx + 1}`}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemovePostPhoto(idx)}
                            aria-label={`Hapus foto ${idx + 1}`}
                            className="absolute top-1.5 right-1.5 p-1 rounded bg-red-600 hover:bg-red-700 text-white"
                          >
                            <X className="w-3 h-3" strokeWidth={2.25} aria-hidden="true" />
                          </button>
                          {postPhotoFiles.length > 1 && (
                            <div className="absolute bottom-1.5 inset-x-1.5 flex items-center justify-between gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMovePostPhoto(idx, -1)}
                                aria-label="Geser ke kiri"
                                className="p-1 rounded bg-white/95 hover:bg-white disabled:opacity-35 text-navy"
                              >
                                <ChevronLeft className="w-3 h-3" strokeWidth={2.25} aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === postPhotoFiles.length - 1}
                                onClick={() => handleMovePostPhoto(idx, 1)}
                                aria-label="Geser ke kanan"
                                className="p-1 rounded bg-white/95 hover:bg-white disabled:opacity-35 text-navy"
                              >
                                <ChevronRight className="w-3 h-3" strokeWidth={2.25} aria-hidden="true" />
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs text-ink-muted">
                      <label htmlFor="post-default-thumb" className="shrink-0">
                        Atau pakai foto bawaan:
                      </label>
                      <select
                        id="post-default-thumb"
                        value={postThumb}
                        onChange={(e) => setPostThumb(e.target.value)}
                        className="flex-1 min-h-[38px] px-3 py-1.5 text-xs bg-white border border-surface-border rounded-lg text-ink"
                      >
                        <option value="/images/news/sosialisasi-1.jpg">Sosialisasi Kantor</option>
                        <option value="/images/news/kota_sorong.jpg">Kota Sorong</option>
                        <option value="/images/news/raja_ampat.jpg">Raja Ampat</option>
                        <option value="/images/news/trans_papua.jpg">Trans Papua</option>
                        <option value="/images/news/gedung_senayan.jpg">Gedung Senayan</option>
                      </select>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="post-senator" className="block text-xs font-semibold text-navy">
                      Tautan Senator
                    </label>
                    <select
                      id="post-senator"
                      value={postSenatorId}
                      onChange={(e) => setPostSenatorId(e.target.value)}
                      className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-surface-border rounded-lg focus:border-navy"
                    >
                      <option value="">Tidak ditautkan</option>
                      {senators.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="post-status" className="block text-xs font-semibold text-navy">
                      Status Publikasi
                    </label>
                    <select
                      id="post-status"
                      value={postStatus}
                      onChange={(e) => setPostStatus(e.target.value as PostStatus)}
                      className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-surface-border rounded-lg focus:border-navy"
                    >
                      <option value="published">Terbit (Published)</option>
                      <option value="draft">Draft</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="post-excerpt" className="block text-xs font-semibold text-navy">
                    Ringkasan Singkat
                  </label>
                  <input
                    id="post-excerpt"
                    type="text"
                    required
                    placeholder="Tulis ringkasan singkat 1 sampai 2 kalimat..."
                    value={postExcerpt}
                    onChange={(e) => setPostExcerpt(e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white border border-surface-border rounded-lg focus:border-navy"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="post-content" className="block text-xs font-semibold text-navy">
                    Isi Berita Lengkap
                  </label>
                  <textarea
                    id="post-content"
                    rows={5}
                    required
                    placeholder="Tulis isi berita lengkap..."
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-surface-border rounded-lg focus:border-navy"
                  />
                </div>

                <div className="pt-3 border-t border-surface-border flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={closeNewPostModal}
                    className="min-h-[42px] px-4 py-2 border border-surface-border hover:bg-surface-muted text-ink text-xs font-semibold rounded-lg transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingPost}
                    className="min-h-[42px] px-5 py-2 bg-navy hover:bg-navy-light disabled:opacity-60 text-white text-xs font-semibold rounded-lg transition-colors"
                  >
                    {savingPost ? 'Mengunggah & Menyimpan...' : 'Simpan Berita'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
