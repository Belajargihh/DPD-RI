'use client';

import { useEffect, useState } from 'react';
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
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Upload,
  Images,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  ClipboardCheck,
  Sparkles,
  Tv,
} from 'lucide-react';
import { EASE_EXECUTIVE } from '@/components/motion/MotionPrimitives';
import type {
  CleaningCheckReport,
  CleaningTask,
  InventoryCheckReport,
  InventoryItem,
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

type TabKey = 'ringkasan' | 'berita' | 'senator' | 'inventaris' | 'kebersihan' | 'signage';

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
  adminEmail: string;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>('ringkasan');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [senators, setSenators] = useState<Senator[]>(initialSenators);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>(initialInventory);
  const [checkReports, setCheckReports] = useState<InventoryCheckReport[]>(initialCheckReports);
  const [cleaningTasks, setCleaningTasks] = useState<CleaningTask[]>(initialCleaningTasks);
  const [cleaningReports, setCleaningReports] =
    useState<CleaningCheckReport[]>(initialCleaningReports);
  const [signageItems, setSignageItems] = useState<SignageItem[]>(initialSignageItems);
  const [signageSettings, setSignageSettings] = useState<SignageSettings>(initialSignageSettings);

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
    if (!showNewPostForm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowNewPostForm(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showNewPostForm]);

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
      notify(`Status berita diubah menjadi ${nextStatus}.`);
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

  const navItems: {
    key: TabKey;
    label: string;
    subtitle: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    {
      key: 'ringkasan',
      label: 'Ringkasan',
      subtitle: 'Ikhtisar publikasi berita, profil senator, dan status inventaris kantor.',
      icon: LayoutDashboard,
    },
    {
      key: 'berita',
      label: 'CMS Berita',
      subtitle: 'Kelola publikasi berita resmi, agenda reses, dan pengumuman.',
      icon: Newspaper,
      badge: posts.length,
    },
    {
      key: 'senator',
      label: 'Profil 4 Senator',
      subtitle: 'Perbarui informasi komite dan profil Anggota DPD RI Dapil PBD.',
      icon: Users,
    },
    {
      key: 'inventaris',
      label: 'Inventaris Kantor',
      subtitle: 'Cek fisik barang inventaris (BMN), laporan cek mingguan/bulanan, dan ekspor Excel & PDF.',
      icon: ClipboardCheck,
      badge: inventoryItems.length,
    },
    {
      key: 'kebersihan',
      label: 'Kebersihan Kantor',
      subtitle: 'Daftar tugas piket kebersihan, laporan cek harian/bulanan, dan ekspor Excel & PDF.',
      icon: Sparkles,
      badge: cleaningTasks.length,
    },
    {
      key: 'signage',
      label: 'Display TV',
      subtitle: 'Kelola playlist video/gambar, running text, dan widget piket untuk layar Smart TV lobi (/tv).',
      icon: Tv,
      badge: signageItems.filter((i) => i.isActive).length,
    },
  ];

  const currentTabMeta = navItems.find((n) => n.key === activeTab) ?? navItems[0];

  function selectTab(key: TabKey) {
    setActiveTab(key);
    setSidebarOpen(false);
  }

  return (
    <div className="min-h-screen bg-surface-muted/70 flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Left Executive Sidebar (Collapsible to Logo + Icons Rail) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 bg-navy-dark text-white flex flex-col justify-between transition-[width,transform] duration-200 lg:static lg:translate-x-0 lg:h-screen lg:sticky lg:top-0 shrink-0 ${
          sidebarCollapsed ? 'w-64 lg:w-[76px]' : 'w-64 xl:w-72'
        } ${sidebarOpen ? 'translate-x-0 shadow-elevated' : '-translate-x-full'}`}
      >
        <div>
          {/* Sidebar Brand Header */}
          <div
            className={`border-b border-white/10 flex items-center gap-3 ${
              sidebarCollapsed ? 'lg:justify-center lg:px-0 px-5 py-5' : 'justify-between px-5 py-5'
            }`}
          >
            <button
              type="button"
              onClick={() => sidebarCollapsed && setSidebarCollapsed(false)}
              title={sidebarCollapsed ? 'Perluas sidebar' : 'DPD RI Papua Barat Daya'}
              className={`flex items-center gap-3 min-w-0 text-left ${
                sidebarCollapsed ? 'lg:justify-center cursor-pointer' : 'cursor-default'
              }`}
            >
              <div className="w-9 h-9 shrink-0 flex items-center justify-center">
                <Image
                  src="/images/logo-dpd.png"
                  alt="Logo DPD RI"
                  width={36}
                  height={36}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className={`leading-tight min-w-0 ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#E6CAA8]">
                  Portal Staf &amp; Admin
                </div>
                <div className="text-sm font-extrabold text-white truncate">
                  DPD RI Papua Barat Daya
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Tutup sidebar"
              className="lg:hidden p-1.5 rounded-lg text-stone-300 hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>

          {/* Sidebar Menu Navigation */}
          <nav
            className={`space-y-1 ${sidebarCollapsed ? 'lg:p-2.5 p-3.5' : 'p-3.5'}`}
            aria-label="Navigasi Dashboard Admin"
          >
            <div
              className={`px-3 pt-2 pb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-stone-400 ${
                sidebarCollapsed ? 'lg:hidden' : ''
              }`}
            >
              Menu Utama
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => selectTab(item.key)}
                  title={item.label}
                  className={`w-full flex items-center rounded-xl text-[13px] font-semibold transition-colors ${
                    sidebarCollapsed
                      ? 'lg:justify-center lg:px-0 lg:py-3 justify-between gap-3 px-3.5 py-2.5'
                      : 'justify-between gap-3 px-3.5 py-2.5'
                  } ${
                    active
                      ? 'bg-gold text-white shadow-sm'
                      : 'text-stone-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <span className="inline-flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#E6CAA8]'}`}
                      strokeWidth={1.75}
                    />
                    <span className={`truncate ${sidebarCollapsed ? 'lg:hidden' : ''}`}>
                      {item.label}
                    </span>
                  </span>
                  {typeof item.badge === 'number' && (
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold tabular-nums shrink-0 ${
                        sidebarCollapsed ? 'lg:hidden' : ''
                      } ${
                        active ? 'bg-navy-dark/30 text-white' : 'bg-white/10 text-stone-200'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Bottom User & Actions */}
        <div
          className={`border-t border-white/10 space-y-2.5 ${
            sidebarCollapsed ? 'lg:p-2.5 p-4' : 'p-4'
          }`}
        >
          <div
            className={`px-3 py-2.5 rounded-xl bg-navy text-xs space-y-0.5 ${
              sidebarCollapsed ? 'lg:hidden' : ''
            }`}
          >
            <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#E6CAA8]">
              <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Akun Aktif</span>
            </div>
            <div className="text-stone-200 font-medium truncate">{adminEmail}</div>
          </div>

          <Link
            href="/"
            title="Lihat Website Publik"
            className={`w-full inline-flex items-center rounded-xl text-xs font-semibold text-stone-300 hover:text-white hover:bg-white/10 transition-colors ${
              sidebarCollapsed
                ? 'lg:justify-center lg:px-0 lg:py-3 justify-between px-3.5 py-2.5'
                : 'justify-between px-3.5 py-2.5'
            }`}
          >
            <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Lihat Website Publik</span>
            <ExternalLink className="w-4 h-4 text-[#E6CAA8] shrink-0" strokeWidth={1.75} />
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            title="Keluar Sesi"
            className={`w-full inline-flex items-center justify-center gap-2 rounded-xl bg-white/10 hover:bg-red-600/80 text-xs font-bold text-white transition-colors ${
              sidebarCollapsed ? 'lg:px-0 lg:py-3 px-3.5 py-2.5' : 'px-3.5 py-2.5'
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" strokeWidth={1.75} />
            <span className={sidebarCollapsed ? 'lg:hidden' : ''}>Keluar Sesi</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Admin Top Bar (No Public Site Navbar) */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-surface-border px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Buka menu sidebar"
              className="lg:hidden p-2 rounded-lg border border-surface-border text-navy hover:bg-surface-muted transition-colors shrink-0"
            >
              <Menu className="w-5 h-5" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((v) => !v)}
              aria-label={sidebarCollapsed ? 'Perluas sidebar' : 'Perkecil sidebar'}
              title={sidebarCollapsed ? 'Perluas sidebar' : 'Perkecil sidebar'}
              className="hidden lg:inline-flex p-2 rounded-lg border border-surface-border text-navy hover:bg-surface-muted transition-colors shrink-0"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" strokeWidth={1.75} />
              ) : (
                <PanelLeftClose className="w-4 h-4" strokeWidth={1.75} />
              )}
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold text-navy tracking-tight truncate">
                {currentTabMeta.label}
              </h1>
              <p className="text-xs text-ink-muted truncate hidden sm:block">
                {currentTabMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-surface-border hover:bg-surface-muted text-xs font-semibold text-navy transition-colors"
            >
              <span>Portal Publik</span>
              <ExternalLink className="w-3.5 h-3.5 text-gold-dark" strokeWidth={1.75} />
            </Link>
          </div>
        </header>

        <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <AnimatePresence>
          {feedback && (
            <motion.div
              key={feedback}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.22, ease: EASE_EXECUTIVE }}
              role="status"
              aria-live="polite"
              className={`fixed bottom-5 right-5 z-[80] max-w-sm w-[calc(100vw-2.5rem)] sm:w-auto rounded-2xl border shadow-elevated px-4 py-3.5 flex items-center gap-3 ${
                feedback.toLowerCase().startsWith('gagal')
                  ? 'bg-red-950 border-red-700/80 text-white'
                  : 'bg-navy-dark border-gold/50 text-white'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  feedback.toLowerCase().startsWith('gagal')
                    ? 'bg-red-500/20 text-red-300'
                    : 'bg-gold/20 text-gold'
                }`}
              >
                {feedback.toLowerCase().startsWith('gagal') ? (
                  <AlertCircle className="w-4 h-4" strokeWidth={2} />
                ) : (
                  <CheckCircle2 className="w-4 h-4" strokeWidth={2} />
                )}
              </div>
              <span className="text-xs sm:text-sm font-semibold leading-snug flex-1">
                {feedback}
              </span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                aria-label="Tutup notifikasi"
                className="p-1 rounded-lg hover:bg-white/10 text-stone-300 hover:text-white transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* TAB 1: RINGKASAN */}
        {activeTab === 'ringkasan' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  label: 'Berita Terbit',
                  value: posts.filter((p) => p.status === 'published').length,
                  color: 'text-navy',
                },
                {
                  label: 'Draf Berita',
                  value: posts.filter((p) => p.status === 'draft').length,
                  color: 'text-status-amber',
                },
                {
                  label: 'Senator Dapil PBD',
                  value: senators.length,
                  color: 'text-navy',
                },
                {
                  label: 'Item Inventaris (BMN)',
                  value: inventoryItems.length,
                  color: 'text-status-green',
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-6 bg-white border border-surface-border rounded-2xl shadow-card"
                >
                  <div className="text-xs font-semibold text-ink-muted">{stat.label}</div>
                  <div
                    className={`mt-2 text-3xl font-extrabold tracking-tight tabular-nums ${stat.color}`}
                  >
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={() => selectTab('berita')}
                className="p-5 bg-white border border-surface-border hover:border-navy/30 rounded-2xl shadow-card text-left transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <Newspaper className="w-5 h-5 text-gold-dark" />
                  <span className="text-xs font-bold text-navy group-hover:underline">Buka</span>
                </div>
                <div className="mt-3 text-sm font-extrabold text-navy">Kelola CMS Berita</div>
                <p className="mt-1 text-xs text-ink-muted">
                  Tambah, terbitkan, atau perbarui publikasi kegiatan dan galeri foto.
                </p>
              </button>

              <button
                type="button"
                onClick={() => selectTab('senator')}
                className="p-5 bg-white border border-surface-border hover:border-navy/30 rounded-2xl shadow-card text-left transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <Users className="w-5 h-5 text-gold-dark" />
                  <span className="text-xs font-bold text-navy group-hover:underline">Buka</span>
                </div>
                <div className="mt-3 text-sm font-extrabold text-navy">Profil 4 Senator</div>
                <p className="mt-1 text-xs text-ink-muted">
                  Perbarui biodata, komite, dan alat kelengkapan Anggota DPD RI Dapil PBD.
                </p>
              </button>

              <button
                type="button"
                onClick={() => selectTab('inventaris')}
                className="p-5 bg-white border border-surface-border hover:border-navy/30 rounded-2xl shadow-card text-left transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <ClipboardCheck className="w-5 h-5 text-gold-dark" />
                  <span className="text-xs font-bold text-navy group-hover:underline">Buka</span>
                </div>
                <div className="mt-3 text-sm font-extrabold text-navy">Inventaris Kantor (BMN)</div>
                <p className="mt-1 text-xs text-ink-muted">
                  Pantau kondisi aset kantor, laporan cek mingguan/bulanan, dan ekspor PDF/Excel.
                </p>
              </button>

              <button
                type="button"
                onClick={() => selectTab('kebersihan')}
                className="p-5 bg-white border border-surface-border hover:border-navy/30 rounded-2xl shadow-card text-left transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <Sparkles className="w-5 h-5 text-gold-dark" />
                  <span className="text-xs font-bold text-navy group-hover:underline">Buka</span>
                </div>
                <div className="mt-3 text-sm font-extrabold text-navy">Kebersihan Kantor (Piket)</div>
                <p className="mt-1 text-xs text-ink-muted">
                  Kelola tugas piket kebersihan ruangan, laporan piket harian, dan rekap bulanan.
                </p>
              </button>

              <button
                type="button"
                onClick={() => selectTab('signage')}
                className="p-5 bg-white border border-surface-border hover:border-navy/30 rounded-2xl shadow-card text-left transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <Tv className="w-5 h-5 text-gold-dark" />
                  <span className="text-xs font-bold text-navy group-hover:underline">Buka</span>
                </div>
                <div className="mt-3 text-sm font-extrabold text-navy">Display TV Lobi (Signage)</div>
                <p className="mt-1 text-xs text-ink-muted">
                  Kontrol playlist video/poster, running text, dan tampilan layar Smart TV ruang tamu.
                </p>
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: CMS BERITA */}
        {activeTab === 'berita' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-base font-extrabold text-navy">Daftar Publikasi Berita</h2>
              <button
                type="button"
                onClick={() => setShowNewPostForm(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-navy hover:bg-navy-light text-white text-xs font-semibold rounded-xl shadow-sm transition-colors"
              >
                <Plus className="w-4 h-4 text-[#E6CAA8]" strokeWidth={1.75} />
                <span>Tambah Berita</span>
              </button>
            </div>

            <div className="bg-white border border-surface-border rounded-2xl shadow-card divide-y divide-surface-border">
              {posts.map((post) => (
                <div
                  key={post.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs mb-1.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                          post.status === 'published'
                            ? 'bg-emerald-50 text-status-green border border-emerald-200'
                            : 'bg-slate-100 text-ink-muted border border-slate-200'
                        }`}
                      >
                        {post.status === 'published' ? 'Terbit' : 'Draft'}
                      </span>
                      <span className="text-gold-dark font-bold">{post.category}</span>
                      {post.galleryUrls.length > 1 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-navy-subtle text-navy font-bold text-[11px]">
                          <Images className="w-3 h-3 text-gold-dark" strokeWidth={1.75} />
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
                      className="px-3.5 py-2 text-xs font-semibold border border-surface-border rounded-xl hover:bg-surface-muted transition-colors"
                    >
                      {post.status === 'published' ? 'Jadikan Draft' : 'Terbitkan'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePost(post.id)}
                      className="p-2 text-status-red border border-red-200 rounded-xl hover:bg-red-50 transition-colors"
                      aria-label="Hapus berita"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: PROFIL SENATOR */}
        {activeTab === 'senator' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {senators.map((senator) => {
              const isEditing = editingSenator?.id === senator.id;
              return (
                <div
                  key={senator.id}
                  className="p-6 bg-white border border-surface-border rounded-2xl shadow-card space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-navy text-white font-mono text-[10.5px] font-bold">
                          {senator.memberCode}
                        </span>
                        <span className="text-xs font-bold text-gold-dark">{senator.committee}</span>
                      </div>
                      <h3 className="mt-1 text-base font-extrabold text-navy">{senator.name}</h3>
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
                        className="px-3.5 py-1.5 text-xs font-semibold border border-surface-border rounded-xl hover:bg-surface-muted"
                      >
                        Edit Profil
                      </button>
                    )}
                  </div>

                  {isEditing ? (
                    <form onSubmit={handleSaveSenator} className="space-y-3 pt-2">
                      <input
                        type="text"
                        value={senCommittee}
                        onChange={(e) => setSenCommittee(e.target.value)}
                        placeholder="Komite utama (mis. Komite I)"
                        className="w-full px-3.5 py-2.5 text-xs border border-surface-border rounded-xl"
                      />
                      <input
                        type="text"
                        value={senAlkelText}
                        onChange={(e) => setSenAlkelText(e.target.value)}
                        placeholder="Alat Kelengkapan dipisah koma"
                        className="w-full px-3.5 py-2.5 text-xs border border-surface-border rounded-xl"
                      />
                      <textarea
                        rows={4}
                        value={senBio}
                        onChange={(e) => setSenBio(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-xs border border-surface-border rounded-xl"
                      />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={savingSen}
                          className="px-4 py-2 bg-navy text-white text-xs font-bold rounded-xl"
                        >
                          {savingSen ? 'Menyimpan...' : 'Simpan'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingSenator(null)}
                          className="px-4 py-2 border border-surface-border text-xs font-semibold rounded-xl"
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
                            className="px-2 py-0.5 rounded bg-navy-subtle border border-navy/15 text-[11px] font-bold text-navy"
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

        {/* TAB: INVENTARIS KANTOR */}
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

        {/* TAB: KEBERSIHAN KANTOR */}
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

        {/* TAB: DISPLAY TV (DIGITAL SIGNAGE) */}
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

      {/* Popup Modal: Tambah Berita / Pengumuman Baru */}
      <AnimatePresence>
        {showNewPostForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeNewPostModal}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-labelledby="new-post-modal-title"
          >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              transition={{ duration: 0.24, ease: EASE_EXECUTIVE }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl max-h-[92svh] bg-white rounded-2xl shadow-elevated flex flex-col overflow-hidden"
            >
              {/* Modal Header */}
              <div className="bg-navy text-white px-6 py-5 flex items-start justify-between gap-4 shrink-0">
                <div>
                  <div className="inline-flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#E6CAA8]">
                    <span className="w-4 h-[1.5px] bg-[#D9B182]" />
                    <span>CMS Publikasi Humas</span>
                  </div>
                  <h3
                    id="new-post-modal-title"
                    className="mt-1 text-lg font-extrabold tracking-tight text-white"
                  >
                    Tambah Berita / Pengumuman Baru
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={closeNewPostModal}
                  aria-label="Tutup form tambah berita"
                  className="p-2 rounded-lg bg-navy-dark hover:bg-navy-light text-stone-200 hover:text-white transition-colors shrink-0"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>

              {/* Modal Body Form */}
              <form
                onSubmit={handleCreatePost}
                className="p-6 overflow-y-auto flex-1 space-y-4"
              >
                {postFormError && (
                  <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs font-medium text-status-red">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
                    <span>{postFormError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-navy">
                      Judul Berita
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Masukkan judul berita..."
                      value={postTitle}
                      onChange={(e) => setPostTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:ring-2 focus:ring-navy/15 focus:border-navy"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-navy">
                      Kategori
                    </label>
                    <select
                      value={postCategory}
                      onChange={(e) => setPostCategory(e.target.value as PostCategory)}
                      className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:ring-2 focus:ring-navy/15 focus:border-navy"
                    >
                      {POST_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Multi-Photo Uploader (Cocok untuk 4-5 Foto Slide IG) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-navy">
                      Upload Foto Berita (Bisa 4–5 Foto Sekaligus · Maks 10)
                    </label>
                    {postPhotoFiles.length > 0 && (
                      <span className="text-[11px] font-bold text-gold-dark tabular-nums">
                        {postPhotoFiles.length} / 10 foto dipilih
                      </span>
                    )}
                  </div>

                  <label className="flex flex-col items-center justify-center gap-2 px-4 py-5 border-2 border-dashed border-surface-border hover:border-navy/40 bg-surface-muted/40 hover:bg-surface-muted rounded-xl cursor-pointer transition-colors text-center">
                    <div className="w-10 h-10 rounded-xl bg-white border border-surface-border flex items-center justify-center text-navy shadow-sm">
                      <Upload className="w-5 h-5 text-gold-dark" strokeWidth={1.75} />
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-navy">
                        Klik untuk pilih 1 atau banyak foto sekaligus
                      </div>
                      <div className="text-[11px] text-ink-muted">
                        JPG, PNG, WEBP · Maks 8 MB/foto · Foto pertama otomatis jadi Cover (slide 1)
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
                          className="relative group rounded-xl overflow-hidden border border-surface-border bg-navy-dark aspect-[4/5]"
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
                            className="absolute top-1.5 right-1.5 p-1 rounded bg-red-600 hover:bg-red-700 text-white shadow"
                          >
                            <X className="w-3 h-3" strokeWidth={2.25} />
                          </button>
                          {postPhotoFiles.length > 1 && (
                            <div className="absolute bottom-1.5 inset-x-1.5 flex items-center justify-between gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMovePostPhoto(idx, -1)}
                                aria-label="Geser ke kiri"
                                className="p-1 rounded bg-white/90 hover:bg-white disabled:opacity-35 text-navy shadow"
                              >
                                <ChevronLeft className="w-3 h-3" strokeWidth={2.25} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === postPhotoFiles.length - 1}
                                onClick={() => handleMovePostPhoto(idx, 1)}
                                aria-label="Geser ke kanan"
                                className="p-1 rounded bg-white/90 hover:bg-white disabled:opacity-35 text-navy shadow"
                              >
                                <ChevronRight className="w-3 h-3" strokeWidth={2.25} />
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs text-ink-muted">
                      <span className="shrink-0">Atau pakai foto bawaan:</span>
                      <select
                        value={postThumb}
                        onChange={(e) => setPostThumb(e.target.value)}
                        className="flex-1 px-3 py-2 text-xs bg-white border border-surface-border rounded-lg text-ink"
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
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-navy">
                      Tautan Senator
                    </label>
                    <select
                      value={postSenatorId}
                      onChange={(e) => setPostSenatorId(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:ring-2 focus:ring-navy/15 focus:border-navy"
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
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-navy">
                      Status Publikasi
                    </label>
                    <select
                      value={postStatus}
                      onChange={(e) => setPostStatus(e.target.value as PostStatus)}
                      className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:ring-2 focus:ring-navy/15 focus:border-navy"
                    >
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-navy">
                    Ringkasan Singkat (Excerpt)
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Tulis ringkasan singkat 1–2 kalimat..."
                    value={postExcerpt}
                    onChange={(e) => setPostExcerpt(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:ring-2 focus:ring-navy/15 focus:border-navy"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-navy">
                    Isi Berita Lengkap
                  </label>
                  <textarea
                    rows={5}
                    required
                    placeholder="Tulis isi berita lengkap (bisa copy-paste caption Instagram)..."
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:ring-2 focus:ring-navy/15 focus:border-navy"
                  />
                </div>

                <div className="pt-3 border-t border-surface-border flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={closeNewPostModal}
                    className="px-4 py-2.5 border border-surface-border hover:bg-surface-muted text-ink text-xs font-semibold rounded-xl transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingPost}
                    className="px-5 py-2.5 bg-navy hover:bg-navy-light disabled:opacity-60 text-white text-xs font-bold rounded-xl shadow-sm transition-colors"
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
