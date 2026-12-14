'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowUpRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Film,
  Landmark,
  Mail,
  MapPin,
  Phone,
  Search,
  Tag,
  X,
} from 'lucide-react';
import type { Post, PostCategory, Senator } from '@/types/portal';
import { OFFICE_INFO, POST_CATEGORIES } from '@/lib/constants';
import { formatIndonesianDate } from '@/lib/utils';
import { GalleryLightbox } from '@/components/news/GalleryLightbox';
import { NewsCarousel } from '@/components/news/NewsCarousel';
import { DpdVideoShowcase } from '@/components/motion/DpdVideoShowcase';
import { SenatorExplainerPlayer } from '@/components/motion/SenatorExplainerPlayer';
import { AlatKelengkapanTable } from '@/components/senators/AlatKelengkapanTable';
import {
  EASE_EXECUTIVE,
  EditorialMaskReveal,
  HairlineRuleReveal,
  ImageSettleReveal,
  MotionReveal,
  MotionStagger,
  MotionStaggerItem,
} from '@/components/motion/MotionPrimitives';

const TUGAS_FUNGSI = [
  {
    code: '01',
    title: 'Penyerapan Aspirasi Daerah',
    description:
      'Menjembatani penghimpunan dan penyaluran aspirasi masyarakat dari 6 kabupaten dan kota di Provinsi Papua Barat Daya kepada Anggota DPD RI.',
  },
  {
    code: '02',
    title: 'Fasilitasi Tugas Konstitusional',
    description:
      'Mendukung pelaksanaan masa reses, kunjungan kerja, dan pengawasan pelaksanaan undang-undang oleh Anggota DPD RI di daerah pemilihan.',
  },
  {
    code: '03',
    title: 'Layanan Administratif & Audiensi',
    description:
      'Menyelenggarakan dukungan kehumasan, dokumentasi kegiatan, dan pelayanan audiensi bagi masyarakat, mahasiswa, tokoh adat, maupun instansi daerah.',
  },
  {
    code: '04',
    title: 'Keterbukaan Informasi Publik',
    description:
      'Menyampaikan perkembangan pembahasan kebijakan daerah di tingkat nasional secara terbuka dan akuntabel kepada publik Papua Barat Daya.',
  },
];

export function HomeOnePageSections({
  posts,
  senators,
}: {
  posts: Post[];
  senators: Senator[];
}) {
  const [selectedSenator, setSelectedSenator] = useState<Senator | null>(null);
  const [senatorModalTab, setSenatorModalTab] = useState<'profil' | 'video'>('profil');

  function openSenatorModal(senator: Senator, tab: 'profil' | 'video' = 'profil') {
    setSelectedSenator(senator);
    setSenatorModalTab(tab);
  }

  const previewVideoSenator = useMemo(
    () => senators.find((s) => Boolean(s.explainerHtmlUrl)),
    [senators]
  );

  const [selectedCategory, setSelectedCategory] = useState<PostCategory | 'Semua'>('Semua');
  const [newsQuery, setNewsQuery] = useState('');
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [newsPage, setNewsPage] = useState(0);
  const [showAllNews, setShowAllNews] = useState(false);

  const NEWS_PAGE_SIZE = 3;

  const filteredPosts = useMemo(() => {
    const q = newsQuery.trim().toLowerCase();
    return posts.filter((p) => {
      const matchCat = selectedCategory === 'Semua' || p.category === selectedCategory;
      const matchSearch =
        !q || p.title.toLowerCase().includes(q) || p.excerpt.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [posts, selectedCategory, newsQuery]);

  // Reset pagination whenever filter or search changes
  useEffect(() => {
    setNewsPage(0);
    setShowAllNews(false);
  }, [selectedCategory, newsQuery]);

  const isUnfilteredNews = selectedCategory === 'Semua' && newsQuery.trim().length === 0;
  const leadPost = isUnfilteredNews && filteredPosts.length > 0 ? filteredPosts[0] : null;
  const gridPosts = leadPost ? filteredPosts.slice(1) : filteredPosts;
  const totalNewsPages = Math.max(1, Math.ceil(gridPosts.length / NEWS_PAGE_SIZE));
  const safeNewsPage = Math.min(newsPage, totalNewsPages - 1);
  const visibleGridPosts = showAllNews
    ? gridPosts
    : gridPosts.slice(
        safeNewsPage * NEWS_PAGE_SIZE,
        safeNewsPage * NEWS_PAGE_SIZE + NEWS_PAGE_SIZE
      );
  const hasOverflowNews = gridPosts.length > NEWS_PAGE_SIZE;

  const galleryImages = useMemo(
    () =>
      Array.from(
        new Set(posts.flatMap((p) => (p.galleryUrls.length ? p.galleryUrls : [p.thumbnailUrl])))
      ).slice(0, 7),
    [posts]
  );

  useEffect(() => {
    if (!selectedSenator && !selectedPost) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedSenator(null);
        setSelectedPost(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedSenator, selectedPost]);

  return (
    <>
      {/* ===================================================================== */}
      {/* SECTION 1: PROFIL KANTOR PERWAKILAN (#profil) - ASYMMETRIC EDITORIAL  */}
      {/* ===================================================================== */}
      <section id="profil" className="scroll-mt-24 py-14 sm:py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
            {/* Left Column: Mandate Statement + Office Photograph */}
            <div className="lg:col-span-5 space-y-6">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2.5 text-xs font-semibold text-gold-dark">
                  <HairlineRuleReveal />
                  <span>Kelembagaan Daerah</span>
                </div>
                <EditorialMaskReveal>
                  <h2 className="font-serif text-[clamp(1.75rem,3.2vw,2.5rem)] font-semibold text-navy tracking-[-0.02em] leading-[1.15]">
                    Profil Kantor Perwakilan DPD RI Papua Barat Daya
                  </h2>
                </EditorialMaskReveal>
                <MotionReveal delay={0.08}>
                  <p className="text-sm sm:text-[15px] text-ink-secondary leading-relaxed">
                    Hadir di Kota Sorong sebagai perpanjangan tangan Sekretariat Jenderal DPD RI
                    untuk memperkuat pelayanan konstitusional dan menjamin keterhubungan aspirasi
                    masyarakat Papua Barat Daya dengan parlemen nasional.
                  </p>
                </MotionReveal>
              </div>

              <ImageSettleReveal delay={0.1}>
                <figure className="space-y-2.5">
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-surface-border bg-surface-soft">
                    <Image
                      src="/images/kantor-hero.jpg"
                      alt="Gedung Kantor Perwakilan DPD RI Provinsi Papua Barat Daya di Kota Sorong"
                      fill
                      sizes="(max-width: 1024px) 100vw, 42vw"
                      className="object-cover"
                    />
                  </div>
                  <figcaption className="text-xs text-ink-muted">
                    Kantor Perwakilan DPD RI Provinsi Papua Barat Daya, Kota Sorong.
                  </figcaption>
                </figure>
              </ImageSettleReveal>

              <MotionReveal delay={0.14}>
                <Link
                  href="/profil"
                  className="inline-flex items-center min-h-[44px] px-4 py-2.5 rounded-lg border border-navy/25 text-navy hover:bg-navy hover:text-white text-xs font-semibold transition-colors"
                >
                  Lihat Struktur Organisasi Lengkap
                </Link>
              </MotionReveal>
            </div>

            {/* Right Column: Clean Numbered Mandate List (Staggered Editorial Entrance) */}
            <div className="lg:col-span-7">
              <MotionReveal>
                <div className="pb-4 border-b border-navy/15 flex items-baseline justify-between gap-4">
                  <h3 className="font-serif text-xl sm:text-2xl font-semibold text-navy">
                    Tugas &amp; Fungsi Utama
                  </h3>
                  <span className="text-xs font-semibold text-ink-muted tabular-nums">
                    4 Mandat Operasional
                  </span>
                </div>
              </MotionReveal>

              <MotionStagger staggerDelay={0.08}>
                <ol className="divide-y divide-surface-border">
                  {TUGAS_FUNGSI.map((item) => (
                    <MotionStaggerItem key={item.code}>
                      <li className="py-5 sm:py-6 flex items-start gap-4 sm:gap-6">
                        <span className="font-serif text-xl sm:text-2xl font-semibold text-gold-dark tabular-nums leading-none pt-0.5 shrink-0">
                          {item.code}
                        </span>
                        <div className="space-y-1.5 min-w-0">
                          <h4 className="text-sm sm:text-base font-bold text-ink">{item.title}</h4>
                          <p className="text-sm text-ink-secondary leading-relaxed">
                            {item.description}
                          </p>
                        </div>
                      </li>
                    </MotionStaggerItem>
                  ))}
                </ol>
              </MotionStagger>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 2: MOTION EXPLAINER KELEMBAGAAN (CLEAN SURFACE, NO GRID)      */}
      {/* ===================================================================== */}
      <section className="bg-surface-muted border-y border-surface-border py-14 sm:py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
              <div className="lg:col-span-7 space-y-2">
                <div className="inline-flex items-center gap-2.5 text-xs font-semibold text-gold-dark">
                  <HairlineRuleReveal />
                  <span>Tayangan Visual Kelembagaan</span>
                </div>
                <EditorialMaskReveal>
                  <h2 className="font-serif text-[clamp(1.65rem,3vw,2.35rem)] font-semibold text-navy tracking-[-0.02em] leading-tight">
                    Mengenal Peran DPD RI dan 4 Senator Papua Barat Daya
                  </h2>
                </EditorialMaskReveal>
              </div>
              <MotionReveal delay={0.08} className="lg:col-span-5">
                <p className="text-sm text-ink-secondary leading-relaxed">
                  Penjelasan interaktif mengenai mandat konstitusional DPD RI serta peran 4 senator
                  daerah pemilihan Papua Barat Daya. Pilih tombol putar atau lompat langsung ke babak
                  yang ingin disimak.
                </p>
              </MotionReveal>
            </div>

          <MotionReveal delay={0.06}>
            <DpdVideoShowcase />
          </MotionReveal>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 3: 4 SENATOR PAPUA BARAT DAYA (#senator)                      */}
      {/* ===================================================================== */}
      <section
        id="senator"
        className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 lg:py-24"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end pb-8 mb-8 border-b border-surface-border">
          <div className="lg:col-span-7 space-y-2">
            <div className="inline-flex items-center gap-2.5 text-xs font-semibold text-gold-dark">
              <HairlineRuleReveal />
              <span>Wakil Daerah di Parlemen Nasional</span>
            </div>
            <EditorialMaskReveal>
              <h2 className="font-serif text-[clamp(1.75rem,3.2vw,2.5rem)] font-semibold text-navy tracking-[-0.02em] leading-tight">
                Anggota DPD RI Dapil Papua Barat Daya
              </h2>
            </EditorialMaskReveal>
          </div>
          <MotionReveal delay={0.08} className="lg:col-span-5">
            <p className="text-sm text-ink-secondary leading-relaxed">
              Urutan resmi Nomor Anggota <strong className="text-navy">B-149 s.d. B-152</strong>{' '}
              beserta alat kelengkapan Tahun Sidang 2026-2027. Pilih profil senator untuk membaca
              mandat, keanggotaan komite, dan menonton video profil.
            </p>
          </MotionReveal>
        </div>

        <MotionStagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {senators.map((senator) => (
            <MotionStaggerItem key={senator.id} className="flex">
              <button
                type="button"
                onClick={() => openSenatorModal(senator, 'profil')}
                className="w-full text-left group bg-white rounded-xl border border-surface-border hover:border-navy/40 hover:shadow-card-hover transition-all duration-200 overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[4/5] w-full bg-surface-soft overflow-hidden border-b border-surface-border">
                  <Image
                    src={senator.photoUrl}
                    alt={senator.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover object-top group-hover:scale-[1.02] transition-transform duration-500"
                  />
                  <div
                    className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-navy-dark/80 via-navy-dark/30 to-transparent"
                    aria-hidden="true"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-navy-dark/90 text-white font-mono text-[11px] font-bold">
                    {senator.memberCode}
                  </span>
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-white">
                    <span className="text-xs font-semibold text-gold-warm">
                      {senator.committee}
                    </span>
                    {senator.explainerHtmlUrl && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-white">
                        <Film className="w-3.5 h-3.5 text-gold-warm" strokeWidth={1.75} aria-hidden="true" />
                        <span>Video Profil</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between w-full">
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-ink group-hover:text-navy leading-snug transition-colors">
                      {senator.name}
                    </h3>
                    <p className="mt-2 text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                      {senator.bio}
                    </p>
                  </div>
                  <div className="mt-4 pt-3.5 border-t border-surface-border flex flex-wrap gap-1.5">
                    {senator.alatKelengkapan.map((alkel) => (
                      <span
                        key={alkel}
                        className="px-2 py-0.5 text-[11px] font-semibold rounded bg-navy-subtle text-navy"
                      >
                        {alkel}
                      </span>
                    ))}
                  </div>
                </div>
              </button>
            </MotionStaggerItem>
          ))}
        </MotionStagger>

        <MotionReveal delay={0.06} className="mt-12">
          <AlatKelengkapanTable
            senators={senators}
            onSelectSenator={(s) => openSenatorModal(s, 'profil')}
          />
        </MotionReveal>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 4: BERITA, PENGUMUMAN & GALERI KEGIATAN (#berita)             */}
      {/* ===================================================================== */}
      <section
        id="berita"
        className="scroll-mt-24 bg-surface-muted border-y border-surface-border py-14 sm:py-16 lg:py-24"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-7 space-y-2">
              <div className="inline-flex items-center gap-2.5 text-xs font-semibold text-gold-dark">
                <HairlineRuleReveal />
                <span>Publikasi Resmi Humas</span>
              </div>
              <EditorialMaskReveal>
                <h2 className="font-serif text-[clamp(1.75rem,3.2vw,2.5rem)] font-semibold text-navy tracking-[-0.02em] leading-tight">
                  Berita, Pengumuman &amp; Galeri Kegiatan
                </h2>
              </EditorialMaskReveal>
            </div>
            <MotionReveal delay={0.08} className="lg:col-span-5">
              <p className="text-sm text-ink-secondary leading-relaxed">
                Laporan kegiatan resmi Kantor Perwakilan DPD RI Provinsi Papua Barat Daya serta
                dokumentasi agenda reses 4 Senator.
              </p>
            </MotionReveal>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-surface-border">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter kategori berita">
              {(['Semua', ...POST_CATEGORIES] as const).map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedCategory(cat)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-navy text-white'
                        : 'bg-white border border-surface-border text-ink-secondary hover:text-navy hover:border-navy/30'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-80">
              <label htmlFor="home-news-search" className="sr-only">
                Cari judul berita atau topik
              </label>
              <Search
                className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                id="home-news-search"
                type="search"
                value={newsQuery}
                onChange={(e) => setNewsQuery(e.target.value)}
                placeholder="Cari judul berita atau topik..."
                className="w-full min-h-[44px] pl-10 pr-4 py-2.5 text-sm bg-white border border-surface-border rounded-lg text-ink placeholder:text-ink-muted focus:border-navy"
              />
            </div>
          </div>

          {/* Editorial Lead Story + Grid Berita */}
          {filteredPosts.length === 0 ? (
            <div className="p-10 text-center border border-surface-border rounded-xl bg-white space-y-3">
              <p className="text-sm font-semibold text-ink">
                Tidak ada berita yang cocok dengan pencarian Anda.
              </p>
              <p className="text-xs text-ink-muted">
                Coba ubah kata kunci atau tampilkan kembali seluruh kategori publikasi.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('Semua');
                  setNewsQuery('');
                }}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-navy hover:bg-navy-light text-white text-xs font-semibold transition-colors"
              >
                Tampilkan Semua Berita
              </button>
            </div>
          ) : (
            <div className="space-y-8">
              {/* Featured Lead Story (Unfiltered State -> Editorial Hierarchy R-14) */}
              {leadPost && (
                <MotionReveal>
                  <article className="grid grid-cols-1 lg:grid-cols-12 border border-surface-border rounded-xl overflow-hidden bg-white hover:border-navy/35 hover:shadow-card-hover transition-all">
                  <div className="lg:col-span-7">
                    <NewsCarousel
                      images={
                        leadPost.galleryUrls && leadPost.galleryUrls.length > 0
                          ? leadPost.galleryUrls
                          : [leadPost.thumbnailUrl]
                      }
                      title={leadPost.title}
                      variant="card"
                      categoryBadge={leadPost.category}
                      onImageClick={() => setSelectedPost(leadPost)}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPost(leadPost)}
                    className="lg:col-span-5 text-left p-6 sm:p-8 flex flex-col justify-between gap-4 group"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2.5 text-xs text-ink-muted">
                        <span className="font-semibold text-gold-dark">Berita Terbaru</span>
                        <span aria-hidden="true">&middot;</span>
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                          {formatIndonesianDate(leadPost.publishedAt)}
                        </span>
                      </div>
                      <h3 className="font-serif text-xl sm:text-2xl font-semibold text-navy group-hover:text-navy-light leading-snug transition-colors">
                        {leadPost.title}
                      </h3>
                      <p className="text-sm text-ink-secondary leading-relaxed line-clamp-4">
                        {leadPost.excerpt}
                      </p>
                    </div>
                    <span className="pt-4 border-t border-surface-border text-xs font-bold text-navy group-hover:text-gold-dark transition-colors">
                      Baca Laporan Lengkap
                    </span>
                  </button>
                </article>
                </MotionReveal>
              )}

              {/* Remaining Stories Grid (Paginated 3-per-row with Next/Prev + Show All) */}
              {visibleGridPosts.length > 0 && (
                <div className="space-y-6">
                  <MotionStagger
                    key={`${selectedCategory}-${newsQuery}-${safeNewsPage}-${showAllNews}`}
                    immediate={!isUnfilteredNews || safeNewsPage > 0 || showAllNews}
                    staggerDelay={0.07}
                    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                  >
                    {visibleGridPosts.map((post) => {
                      const cardPhotos =
                        post.galleryUrls && post.galleryUrls.length > 0
                          ? post.galleryUrls
                          : [post.thumbnailUrl];
                      return (
                        <MotionStaggerItem key={post.id} className="flex">
                          <article className="w-full group border border-surface-border rounded-xl overflow-hidden bg-white hover:border-navy/35 hover:shadow-card-hover transition-all duration-200 flex flex-col">
                            <NewsCarousel
                              images={cardPhotos}
                              title={post.title}
                              variant="card"
                              categoryBadge={post.category}
                              onImageClick={() => setSelectedPost(post)}
                            />
                            <button
                              type="button"
                              onClick={() => setSelectedPost(post)}
                              className="text-left p-5 flex-1 flex flex-col w-full"
                            >
                              <div className="inline-flex items-center gap-1.5 text-xs text-ink-muted mb-2">
                                <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                                {formatIndonesianDate(post.publishedAt)}
                              </div>
                              <h3 className="font-serif text-lg font-semibold text-ink group-hover:text-navy transition-colors line-clamp-2 leading-snug">
                                {post.title}
                              </h3>
                              <p className="mt-2 text-xs sm:text-sm text-ink-secondary line-clamp-3 flex-1 leading-relaxed">
                                {post.excerpt}
                              </p>
                              <div className="mt-4 pt-3.5 border-t border-surface-border text-xs font-bold text-navy group-hover:text-gold-dark transition-colors">
                                Baca Laporan Lengkap
                              </div>
                            </button>
                          </article>
                        </MotionStaggerItem>
                      );
                    })}
                  </MotionStagger>

                  {hasOverflowNews && (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      {!showAllNews ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={safeNewsPage === 0}
                            onClick={() => setNewsPage((p) => Math.max(0, p - 1))}
                            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-surface-border text-xs font-semibold text-navy hover:border-navy/40 disabled:opacity-45 transition-colors"
                          >
                            <ChevronLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                            <span>Sebelumnya</span>
                          </button>
                          <span className="px-2 text-xs font-semibold text-ink-muted tabular-nums">
                            Halaman {safeNewsPage + 1} / {totalNewsPages}
                          </span>
                          <button
                            type="button"
                            disabled={safeNewsPage >= totalNewsPages - 1}
                            onClick={() =>
                              setNewsPage((p) => Math.min(totalNewsPages - 1, p + 1))
                            }
                            className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-surface-border text-xs font-semibold text-navy hover:border-navy/40 disabled:opacity-45 transition-colors"
                          >
                            <span>Berikutnya</span>
                            <ChevronRight className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs font-medium text-ink-muted">
                          Menampilkan seluruh {gridPosts.length} berita lainnya
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          setShowAllNews((prev) => !prev);
                          setNewsPage(0);
                        }}
                        className="min-h-[44px] px-4 py-2 rounded-lg bg-navy hover:bg-navy-light text-white text-xs font-semibold transition-colors"
                      >
                        {showAllNews
                          ? 'Tampilkan Ringkas (3 Berita)'
                          : `Lihat Semua Berita (${filteredPosts.length})`}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Galeri Dokumentasi Foto */}
          {galleryImages.length > 0 && (
            <div className="pt-8 border-t border-surface-border space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-gold-dark mb-1">Arsip Visual</div>
                  <h3 className="font-serif text-2xl font-semibold text-navy">
                    Galeri Foto Kegiatan
                  </h3>
                </div>
                <p className="text-xs text-ink-muted">
                  Pilih foto untuk memperbesar tampilan dokumentasi.
                </p>
              </div>
              <GalleryLightbox images={galleryImages} title="Dokumentasi DPD RI Papua Barat Daya" />
            </div>
          )}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 5: LOKASI & KONTAK KANTOR PERWAKILAN (#kontak)                */}
      {/* ===================================================================== */}
      <section
        id="kontak"
        className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-8 lg:pt-20"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <MotionReveal className="lg:col-span-5 flex flex-col justify-between space-y-6 py-2">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2.5 text-xs font-semibold text-gold-dark">
                <HairlineRuleReveal />
                <span>Kunjungan &amp; Audiensi</span>
              </div>
              <EditorialMaskReveal>
                <h2 className="font-serif text-[clamp(1.65rem,3vw,2.25rem)] font-semibold text-navy leading-tight">
                  Lokasi Kantor Perwakilan DPD RI Papua Barat Daya
                </h2>
              </EditorialMaskReveal>
              <p className="text-sm text-ink-secondary leading-relaxed">
                Masyarakat, perwakilan organisasi daerah, maupun instansi dapat berkunjung langsung
                pada jam layanan kerja untuk keperluan audiensi atau permintaan informasi publik.
              </p>

              <dl className="pt-2 space-y-3.5 text-sm text-ink-secondary border-t border-surface-border">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-gold-dark shrink-0 mt-1" strokeWidth={1.75} aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-semibold text-navy">Alamat Kantor</dt>
                    <dd className="mt-0.5">{OFFICE_INFO.address}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-gold-dark shrink-0 mt-1" strokeWidth={1.75} aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-semibold text-navy">Jam Layanan</dt>
                    <dd className="mt-0.5">{OFFICE_INFO.hours}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-gold-dark shrink-0 mt-1" strokeWidth={1.75} aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-semibold text-navy">Telepon</dt>
                    <dd className="mt-0.5">{OFFICE_INFO.phone}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-gold-dark shrink-0 mt-1" strokeWidth={1.75} aria-hidden="true" />
                  <div>
                    <dt className="text-xs font-semibold text-navy">Surat Elektronik</dt>
                    <dd className="mt-0.5">
                      <a
                        href={`mailto:${OFFICE_INFO.email}`}
                        className="text-navy hover:text-gold-dark underline underline-offset-4"
                      >
                        {OFFICE_INFO.email}
                      </a>
                    </dd>
                  </div>
                </div>
              </dl>
            </div>

            <div>
              <a
                href={OFFICE_INFO.mapsDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-navy hover:bg-navy-light text-white text-xs font-semibold transition-colors"
              >
                <span>Buka Petunjuk Arah di Google Maps</span>
                <ArrowUpRight className="w-4 h-4 text-gold-warm" strokeWidth={1.75} aria-hidden="true" />
              </a>
            </div>
          </MotionReveal>

          <MotionReveal delay={0.1} className="lg:col-span-7">
            <div className="w-full border border-surface-border rounded-xl overflow-hidden h-[360px] sm:h-[440px] bg-surface-muted">
              <iframe
                title="Peta Lokasi Kantor DPD RI Provinsi Papua Barat Daya"
                src={OFFICE_INFO.mapsEmbedUrl}
                className="w-full h-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </MotionReveal>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* MODAL DETAIL SENATOR                                                  */}
      {/* ===================================================================== */}
      <AnimatePresence>
        {selectedSenator && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedSenator(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`Profil ${selectedSenator.name}`}
            className="fixed inset-0 z-50 bg-navy-dark/75 flex items-start justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.22, ease: EASE_EXECUTIVE }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl bg-white rounded-xl shadow-elevated overflow-hidden my-8"
            >
              <button
                type="button"
                onClick={() => setSelectedSenator(null)}
                aria-label="Tutup profil senator"
                className="absolute top-3 right-3 z-10 min-w-[44px] min-h-[44px] rounded-lg bg-white hover:bg-surface-muted border border-surface-border text-navy flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </button>

              <div className="px-5 py-3 bg-surface-muted border-b border-surface-border flex flex-wrap items-center gap-2 pr-16">
                <button
                  type="button"
                  onClick={() => setSenatorModalTab('profil')}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    senatorModalTab === 'profil'
                      ? 'bg-navy text-white'
                      : 'bg-white text-ink-secondary hover:text-navy border border-surface-border'
                  }`}
                >
                  <Landmark className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Profil &amp; Alat Kelengkapan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSenatorModalTab('video')}
                  className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                    senatorModalTab === 'video'
                      ? 'bg-navy text-white'
                      : 'bg-white text-ink-secondary hover:text-navy border border-surface-border'
                  }`}
                >
                  <Film className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  <span>Video Profil</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      selectedSenator.explainerHtmlUrl
                        ? 'bg-gold-warm text-navy-dark'
                        : senatorModalTab === 'video'
                          ? 'bg-white/20 text-white'
                          : 'bg-surface-soft text-ink-secondary'
                    }`}
                  >
                    {selectedSenator.explainerHtmlUrl ? 'Tersedia' : 'Menyusul'}
                  </span>
                </button>
              </div>

              {senatorModalTab === 'profil' ? (
                <div className="grid grid-cols-1 md:grid-cols-12">
                  <div className="md:col-span-5 relative aspect-[3/4] md:aspect-auto md:min-h-[420px] bg-surface-soft">
                    <Image
                      src={selectedSenator.photoUrl}
                      alt={selectedSenator.name}
                      fill
                      sizes="(max-width: 768px) 100vw, 340px"
                      className="object-cover object-top"
                    />
                    <span className="absolute top-4 left-4 px-2.5 py-1 rounded bg-navy-dark/90 text-white font-mono text-xs font-bold">
                      {selectedSenator.memberCode}
                    </span>
                  </div>
                  <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-5">
                    <div className="space-y-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="px-2.5 py-1 rounded bg-navy text-white font-mono font-bold">
                            {selectedSenator.memberCode}
                          </span>
                          <span className="px-2.5 py-1 rounded bg-navy-subtle text-navy font-semibold">
                            {selectedSenator.committee} DPD RI
                          </span>
                        </div>
                        <h3 className="mt-3 font-serif text-2xl font-semibold text-navy">
                          {selectedSenator.name}
                        </h3>
                        <p className="text-xs text-ink-muted mt-1">{selectedSenator.roleTitle}</p>
                      </div>

                      <p className="text-sm text-ink-secondary leading-relaxed">
                        {selectedSenator.bio}
                      </p>

                      <div className="space-y-2 pt-1">
                        <div className="text-xs font-semibold text-navy">
                          Alat Kelengkapan (Tahun Sidang 2026-2027)
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {selectedSenator.alatKelengkapan.map((alkel) => (
                            <span
                              key={alkel}
                              className="px-3 py-1.5 rounded-md bg-navy-subtle text-xs font-semibold text-navy"
                            >
                              {alkel}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-gold-dark">
                          Fokus Isu Strategis
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {selectedSenator.focusAreas.map((area) => (
                            <span
                              key={area}
                              className="px-3 py-1 rounded-md bg-surface-muted border border-surface-border text-xs font-medium text-ink"
                            >
                              {area}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-surface-border flex flex-wrap items-center gap-2.5">
                      <Link
                        href={`/senator/${selectedSenator.id}`}
                        onClick={() => setSelectedSenator(null)}
                        className="min-h-[44px] inline-flex items-center px-5 py-2.5 bg-navy hover:bg-navy-light text-white text-xs font-semibold rounded-lg transition-colors"
                      >
                        Buka Halaman Profil Lengkap
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-5 sm:p-6">
                  <SenatorExplainerPlayer
                    senator={selectedSenator}
                    compact
                    previewSenatorId={
                      previewVideoSenator?.id !== selectedSenator.id
                        ? previewVideoSenator?.id
                        : undefined
                    }
                  />
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===================================================================== */}
      {/* MODAL BACA BERITA LENGKAP                                             */}
      {/* ===================================================================== */}
      <AnimatePresence>
        {selectedPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedPost(null)}
            role="dialog"
            aria-modal="true"
            aria-label={selectedPost.title}
            className="fixed inset-0 z-50 bg-navy-dark/80 flex items-start justify-center p-4 overflow-y-auto"
          >
            <motion.article
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.22, ease: EASE_EXECUTIVE }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-3xl bg-white rounded-xl shadow-elevated overflow-hidden my-8"
            >
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                aria-label="Tutup berita"
                className="absolute top-3 right-3 z-10 min-w-[44px] min-h-[44px] rounded-lg bg-white hover:bg-surface-muted border border-surface-border text-navy flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              </button>

              <NewsCarousel
                images={
                  selectedPost.galleryUrls && selectedPost.galleryUrls.length > 0
                    ? selectedPost.galleryUrls
                    : [selectedPost.thumbnailUrl]
                }
                title={selectedPost.title}
                variant="viewer"
              />

              <div className="p-6 sm:p-9 space-y-5">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-navy-subtle text-navy font-semibold">
                    <Tag className="w-3.5 h-3.5 text-gold-dark" strokeWidth={1.5} aria-hidden="true" />
                    {selectedPost.category}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-ink-muted font-medium">
                    <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                    {formatIndonesianDate(selectedPost.publishedAt)}
                  </span>
                </div>

                <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-navy leading-snug">
                  {selectedPost.title}
                </h3>

                <p className="text-sm sm:text-base font-medium text-ink-secondary leading-relaxed pb-4 border-b border-surface-border">
                  {selectedPost.excerpt}
                </p>

                <div className="space-y-4 text-sm sm:text-[15px] text-ink leading-relaxed">
                  {selectedPost.content
                    .split(/\n+/)
                    .filter((para) => para.trim().length > 0)
                    .map((para, idx) => (
                      <p key={idx}>{para}</p>
                    ))}
                </div>

                <div className="pt-5 border-t border-surface-border flex justify-end">
                  <button
                    type="button"
                    onClick={() => setSelectedPost(null)}
                    className="min-h-[44px] px-5 py-2.5 bg-navy hover:bg-navy-light text-white text-xs font-semibold rounded-lg transition-colors"
                  >
                    Tutup Laporan
                  </button>
                </div>
              </div>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
