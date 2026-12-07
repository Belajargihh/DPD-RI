'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Calendar,
  CheckCircle2,
  Film,
  Landmark,
  MapPin,
  Search,
  Tag,
  X,
} from 'lucide-react';
import type { Post, PostCategory, Senator } from '@/types/portal';
import {
  OFFICE_INFO,
  POST_CATEGORIES,
} from '@/lib/constants';
import { formatIndonesianDate } from '@/lib/utils';
import { useAspirationModal } from '@/components/aspirations/AspirationModalProvider';
import { GalleryLightbox } from '@/components/news/GalleryLightbox';
import { NewsCarousel } from '@/components/news/NewsCarousel';
import { DpdVideoShowcase } from '@/components/motion/DpdVideoShowcase';
import { SenatorExplainerPlayer } from '@/components/motion/SenatorExplainerPlayer';
import { AlatKelengkapanTable } from '@/components/senators/AlatKelengkapanTable';
import {
  EASE_EXECUTIVE,
  MotionReveal,
  MotionStagger,
  MotionStaggerItem,
} from '@/components/motion/MotionPrimitives';

const TUGAS_FUNGSI = [
  'Menjembatani penyerapan, penghimpunan, dan penyaluran aspirasi masyarakat dari 6 kabupaten/kota di Provinsi Papua Barat Daya kepada Anggota DPD RI.',
  'Memfasilitasi pelaksanaan tugas konstitusional Anggota DPD RI selama masa reses, kunjungan kerja, dan pengawasan pelaksanaan undang-undang di daerah.',
  'Memberikan dukungan administratif, kehumasan, dokumentasi kegiatan, dan pelayanan audiensi bagi masyarakat, mahasiswa, tokoh adat, maupun instansi daerah.',
  'Menyampaikan informasi perkembangan pembahasan kebijakan daerah di tingkat nasional secara transparan kepada publik Papua Barat Daya.',
];

export function HomeOnePageSections({
  posts,
  senators,
}: {
  posts: Post[];
  senators: Senator[];
}) {
  const { openAspirationModal } = useAspirationModal();

  // Senator detail modal state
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

  // News filter, search & inline article reader modal state
  const [selectedCategory, setSelectedCategory] = useState<PostCategory | 'Semua'>('Semua');
  const [newsQuery, setNewsQuery] = useState('');
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);

  const filteredPosts = useMemo(() => {
    const q = newsQuery.trim().toLowerCase();
    return posts.filter((p) => {
      const matchCat = selectedCategory === 'Semua' || p.category === selectedCategory;
      const matchSearch =
        !q || p.title.toLowerCase().includes(q) || p.excerpt.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [posts, selectedCategory, newsQuery]);

  const galleryImages = useMemo(
    () =>
      Array.from(
        new Set(posts.flatMap((p) => (p.galleryUrls.length ? p.galleryUrls : [p.thumbnailUrl])))
      ).slice(0, 8),
    [posts]
  );

  // Close open modals on Escape key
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
      {/* SECTION 1: PROFIL KANTOR PERWAKILAN, STRUKTUR & PETA LOKASI (#profil) */}
      {/* ===================================================================== */}
      <section id="profil" className="scroll-mt-24 pt-16 pb-16 lg:pt-20 lg:pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          {/* Header Profil */}
          <MotionReveal>
            <div className="max-w-3xl space-y-3">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-dark">
                <span className="w-6 h-[2px] bg-gold" />
                <span>Kelembagaan Daerah</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-navy tracking-[-0.03em] leading-tight">
                Profil Kantor Perwakilan DPD RI Provinsi Papua Barat Daya
              </h2>
              <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
                Hadir di Kota Sorong sebagai perpanjangan tangan Sekretariat Jenderal DPD RI untuk
                memperkuat pelayanan konstitusional dan menjamin keterhubungan aspirasi masyarakat
                Papua Barat Daya dengan parlemen nasional.
              </p>
            </div>
          </MotionReveal>

          {/* Tugas & Fungsi Utama (2x2 Grid Lebar Penuh) */}
          <div className="space-y-5">
            <MotionReveal>
              <h3 className="text-lg sm:text-xl font-extrabold text-navy tracking-tight flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-navy-subtle border border-surface-border flex items-center justify-center text-navy">
                  <Building2 className="w-4 h-4" strokeWidth={1.5} />
                </span>
                <span>Tugas &amp; Fungsi Utama</span>
              </h3>
            </MotionReveal>

            <MotionStagger className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {TUGAS_FUNGSI.map((item, idx) => (
                <MotionStaggerItem key={idx} className="flex">
                  <div className="w-full flex items-start gap-3.5 p-5 rounded-2xl border border-surface-border bg-white shadow-card">
                    <CheckCircle2
                      className="w-5 h-5 text-gold-dark shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span className="text-sm text-ink leading-relaxed">{item}</span>
                  </div>
                </MotionStaggerItem>
              ))}
            </MotionStagger>
          </div>
        </div>
      </section>

      {/* MOTION EXPLAINER KELEMBAGAAN */}
      <section className="bg-surface-muted bg-civic-grid border-y border-surface-border py-14 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <MotionReveal>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-dark mb-2">
                  <span className="w-6 h-[2px] bg-gold" />
                  <span>Motion Explainer Kelembagaan</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-navy tracking-[-0.025em]">
                  Mengenal DPD RI Provinsi Papua Barat Daya
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-ink-secondary max-w-md">
                Tayangan visual resmi mengenai peran konstitusional DPD RI dan 4 Senator Papua
                Barat Daya. Klik tombol putar atau pilih babak di bawah layar.
              </p>
            </div>
          </MotionReveal>

          <MotionReveal delay={0.08}>
            <DpdVideoShowcase />
          </MotionReveal>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 2: 4 SENATOR PAPUA BARAT DAYA (#senator)                      */}
      {/* ===================================================================== */}
      <section
        id="senator"
        className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20"
      >
        <MotionReveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-dark mb-2">
                <span className="w-6 h-[2px] bg-gold" />
                <span>Wakil Daerah di Parlemen Nasional</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-navy tracking-[-0.025em]">
                Anggota DPD RI Dapil Papua Barat Daya
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-ink-secondary max-w-md">
              Urutan resmi Nomor Anggota <strong className="text-navy">B-149 s.d. B-152</strong>{' '}
              beserta alat kelengkapan Tahun Sidang 2026–2027. Klik kartu untuk membaca profil,
              alat kelengkapan, dan video profil.
            </p>
          </div>
        </MotionReveal>

        <MotionStagger className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {senators.map((senator) => (
            <MotionStaggerItem key={senator.id} className="flex">
              <button
                type="button"
                onClick={() => openSenatorModal(senator, 'profil')}
                className="w-full text-left group bg-white rounded-2xl border border-surface-border shadow-card hover:shadow-card-hover hover:-translate-y-1 transition-all duration-300 overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[3/4] w-full bg-surface-soft overflow-hidden border-b border-surface-border">
                  <Image
                    src={senator.photoUrl}
                    alt={senator.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-navy-dark/75 via-navy-dark/25 to-transparent" />
                  <span className="absolute top-3.5 left-3.5 px-2.5 py-1 rounded bg-navy text-white font-mono text-[11px] font-bold tracking-wide shadow-sm">
                    {senator.memberCode}
                  </span>
                  <span className="absolute top-3.5 right-3.5 px-2.5 py-1 rounded bg-white/95 text-navy text-[11px] font-bold tracking-wide shadow-sm">
                    {senator.committee}
                  </span>
                  <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-white">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white/95">
                      {senator.explainerHtmlUrl ? (
                        <>
                          <Film className="w-3.5 h-3.5 text-[#E6CAA8]" strokeWidth={1.75} />
                          <span>Video Profil</span>
                        </>
                      ) : (
                        <span>Dapil PBD</span>
                      )}
                    </span>
                    <span className="w-7 h-7 rounded-md bg-navy/85 flex items-center justify-center group-hover:bg-gold group-hover:text-navy-dark transition-colors">
                      <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between w-full">
                  <div>
                    <h3 className="text-base font-extrabold text-ink group-hover:text-navy tracking-tight leading-snug transition-colors">
                      {senator.name}
                    </h3>
                    <p className="mt-2 text-xs text-ink-secondary line-clamp-2 leading-relaxed">
                      {senator.bio}
                    </p>
                  </div>
                  <div className="mt-4 pt-3.5 border-t border-surface-border/80 space-y-2">
                    <div className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-gold-dark">
                      Alat Kelengkapan
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {senator.alatKelengkapan.map((alkel) => (
                        <span
                          key={alkel}
                          className="px-2 py-0.5 text-[10.5px] font-bold rounded bg-navy-subtle text-navy border border-navy/15"
                        >
                          {alkel}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </button>
            </MotionStaggerItem>
          ))}
        </MotionStagger>

        <MotionReveal delay={0.08} className="mt-10">
          <AlatKelengkapanTable
            senators={senators}
            onSelectSenator={(s) => openSenatorModal(s, 'profil')}
          />
        </MotionReveal>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 3: BERITA, PENGUMUMAN & GALERI KEGIATAN (#berita)             */}
      {/* ===================================================================== */}
      <section
        id="berita"
        className="scroll-mt-24 bg-surface-muted/60 border-y border-surface-border py-16 lg:py-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <MotionReveal>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-dark mb-2">
                  <span className="w-6 h-[2px] bg-gold" />
                  <span>Publikasi Resmi Humas</span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-navy tracking-[-0.025em]">
                  Berita, Pengumuman &amp; Galeri Kegiatan
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-ink-secondary max-w-md">
                Dokumentasi resmi Kantor Perwakilan DPD RI Provinsi Papua Barat Daya dan agenda
                reses 4 Senator.
              </p>
            </div>
          </MotionReveal>

          {/* Filter & Search Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-surface-border">
            <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-xl bg-white border border-surface-border w-fit">
              {(['Semua', ...POST_CATEGORIES] as const).map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                      active
                        ? 'bg-navy text-white shadow-sm'
                        : 'text-ink-secondary hover:text-navy hover:bg-surface-muted'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full md:w-80">
              <Search
                className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2"
                strokeWidth={1.5}
              />
              <input
                type="text"
                value={newsQuery}
                onChange={(e) => setNewsQuery(e.target.value)}
                placeholder="Cari judul berita atau topik..."
                aria-label="Cari judul berita"
                className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-surface-border rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-navy/15 focus:border-navy"
              />
            </div>
          </div>

          {/* Grid Berita */}
          {filteredPosts.length === 0 ? (
            <div className="p-12 text-center border border-surface-border rounded-2xl bg-white">
              <p className="text-sm font-medium text-ink-secondary">
                Tidak ada berita yang sesuai dengan filter atau kata kunci pencarian.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPosts.map((post, idx) => {
                const cardPhotos =
                  post.galleryUrls && post.galleryUrls.length > 0
                    ? post.galleryUrls
                    : [post.thumbnailUrl];
                return (
                  <motion.article
                    key={post.id}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{
                      duration: 0.45,
                      delay: Math.min(idx * 0.05, 0.25),
                      ease: EASE_EXECUTIVE,
                    }}
                    className="group border border-surface-border rounded-2xl overflow-hidden bg-white shadow-card hover:shadow-card-hover hover:-translate-y-1 transition-all duration-300 flex flex-col"
                  >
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
                        <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
                        {formatIndonesianDate(post.publishedAt)}
                      </div>
                      <h3 className="text-base font-extrabold text-ink group-hover:text-navy transition-colors line-clamp-2 leading-snug tracking-tight">
                        {post.title}
                      </h3>
                      <p className="mt-2 text-xs sm:text-sm text-ink-secondary line-clamp-3 flex-1 leading-relaxed">
                        {post.excerpt}
                      </p>
                      <div className="mt-4 pt-3.5 border-t border-surface-border/80 inline-flex items-center gap-1.5 text-xs font-bold text-navy group-hover:text-gold-dark transition-colors">
                        <span>Baca Laporan Lengkap</span>
                        <ArrowRight
                          className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform"
                          strokeWidth={1.75}
                        />
                      </div>
                    </button>
                  </motion.article>
                );
              })}
            </div>
          )}

          {/* Galeri Dokumentasi Foto */}
          {galleryImages.length > 0 && (
            <div className="pt-6 space-y-6">
              <div>
                <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-dark mb-1.5">
                  <span className="w-6 h-[2px] bg-gold" />
                  <span>Dokumentasi Visual</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-navy tracking-tight">
                  Galeri Foto Kegiatan
                </h3>
              </div>
              <GalleryLightbox images={galleryImages} title="Dokumentasi DPD RI Papua Barat Daya" />
            </div>
          )}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION 4: PETA LOKASI KANTOR PERWAKILAN FULL-WIDTH (#kontak)         */}
      {/* ===================================================================== */}
      <section
        id="kontak"
        className="scroll-mt-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-8 lg:pt-16"
      >
        <MotionReveal className="mb-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-dark mb-2">
                <span className="w-6 h-[2px] bg-gold" />
                <span>Kunjungan &amp; Audiensi</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-navy tracking-[-0.025em]">
                Lokasi Kantor Perwakilan DPD RI Papua Barat Daya
              </h2>
            </div>
            <a
              href={OFFICE_INFO.mapsDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-surface-border bg-white hover:bg-surface-muted text-xs font-bold text-navy transition-colors w-fit shrink-0"
            >
              <MapPin className="w-3.5 h-3.5 text-gold-dark" strokeWidth={1.75} />
              <span>Buka di Google Maps</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-gold-dark" strokeWidth={1.75} />
            </a>
          </div>
        </MotionReveal>

        <MotionReveal delay={0.08}>
          <div className="w-full border border-surface-border rounded-2xl overflow-hidden h-[400px] sm:h-[460px] bg-surface-muted shadow-card">
            <iframe
              title="Peta Lokasi Kantor DPD RI Provinsi Papua Barat Daya"
              src={OFFICE_INFO.mapsEmbedUrl}
              className="w-full h-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </MotionReveal>
      </section>

      {/* ===================================================================== */}
      {/* MODAL DETAIL SENATOR (TETAP DI 1 HALAMAN)                             */}
      {/* ===================================================================== */}
      <AnimatePresence>
        {selectedSenator && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedSenator(null)}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.25, ease: EASE_EXECUTIVE }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl bg-white rounded-2xl shadow-elevated overflow-hidden my-8"
            >
              <button
                type="button"
                onClick={() => setSelectedSenator(null)}
                aria-label="Tutup profil senator"
                className="absolute top-4 right-4 z-10 w-9 h-9 rounded-lg bg-white/95 hover:bg-surface-muted border border-surface-border text-navy flex items-center justify-center shadow-sm transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>

              {/* Tab Switcher Modal: Profil & Alkel vs Video Profil HTML */}
              <div className="px-6 py-3.5 bg-surface-muted/80 border-b border-surface-border flex flex-wrap items-center gap-2 pr-14">
                <button
                  type="button"
                  onClick={() => setSenatorModalTab('profil')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                    senatorModalTab === 'profil'
                      ? 'bg-navy text-white shadow-sm'
                      : 'bg-white text-ink-secondary hover:text-navy border border-surface-border'
                  }`}
                >
                  <Landmark className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Profil &amp; Alat Kelengkapan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSenatorModalTab('video')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                    senatorModalTab === 'video'
                      ? 'bg-navy text-white shadow-sm'
                      : 'bg-white text-ink-secondary hover:text-navy border border-surface-border'
                  }`}
                >
                  <Film className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>Video Profil</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                      selectedSenator.explainerHtmlUrl
                        ? senatorModalTab === 'video'
                          ? 'bg-gold text-navy-dark'
                          : 'bg-gold-light text-gold-dark'
                        : senatorModalTab === 'video'
                          ? 'bg-white/20 text-white'
                          : 'bg-stone-200 text-stone-600'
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
                    <span className="absolute top-4 left-4 px-2.5 py-1 rounded bg-navy text-white font-mono text-xs font-bold shadow">
                      {selectedSenator.memberCode}
                    </span>
                  </div>
                  <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-5">
                    <div className="space-y-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-block px-2.5 py-1 rounded bg-navy text-white font-mono text-[11px] font-bold uppercase tracking-wider">
                            {selectedSenator.memberCode}
                          </span>
                          <span className="inline-block px-2.5 py-1 rounded bg-navy-subtle text-navy text-[11px] font-bold uppercase tracking-wider">
                            {selectedSenator.committee} DPD RI
                          </span>
                        </div>
                        <h3 className="mt-3 text-2xl font-extrabold text-navy tracking-tight">
                          {selectedSenator.name}
                        </h3>
                        <p className="text-xs text-ink-muted mt-1">{selectedSenator.roleTitle}</p>
                      </div>

                      <p className="text-sm text-ink-secondary leading-relaxed">
                        {selectedSenator.bio}
                      </p>

                      <div className="space-y-2 pt-1">
                        <div className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-navy">
                          Alat Kelengkapan (Tahun Sidang 2026–2027)
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {selectedSenator.alatKelengkapan.map((alkel) => (
                            <span
                              key={alkel}
                              className="px-3 py-1.5 rounded-lg bg-navy-subtle border border-navy/15 text-xs font-bold text-navy"
                            >
                              {alkel}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-gold-dark">
                          Fokus Isu Strategis
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {selectedSenator.focusAreas.map((area) => (
                            <span
                              key={area}
                              className="px-3 py-1 rounded-md bg-surface-muted border border-surface-border text-xs font-semibold text-navy"
                            >
                              {area}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-surface-border flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSenator(null);
                          openAspirationModal();
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-navy hover:bg-navy-light text-white text-xs font-semibold rounded-lg transition-colors"
                      >
                        <span>Sampaikan Aspirasi</span>
                        <ArrowUpRight className="w-4 h-4 text-[#E6CAA8]" strokeWidth={1.75} />
                      </button>
                      <Link
                        href={`/senator/${selectedSenator.id}`}
                        onClick={() => setSelectedSenator(null)}
                        className="px-3.5 py-2.5 border border-surface-border hover:bg-surface-muted text-navy text-xs font-semibold rounded-lg transition-colors"
                      >
                        Halaman Profil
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
      {/* MODAL BACA BERITA LENGKAP (TETAP DI 1 HALAMAN)                        */}
      {/* ===================================================================== */}
      <AnimatePresence>
        {selectedPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedPost(null)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto"
          >
            <motion.article
              initial={{ opacity: 0, y: 20, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.25, ease: EASE_EXECUTIVE }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-3xl bg-white rounded-2xl shadow-elevated overflow-hidden my-8"
            >
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                aria-label="Tutup berita"
                className="absolute top-4 right-4 z-10 w-9 h-9 rounded-lg bg-white/95 hover:bg-surface-muted border border-surface-border text-navy flex items-center justify-center shadow-sm transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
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
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-navy-subtle text-navy font-bold">
                    <Tag className="w-3.5 h-3.5 text-gold-dark" strokeWidth={1.5} />
                    {selectedPost.category}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-ink-muted font-medium">
                    <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
                    {formatIndonesianDate(selectedPost.publishedAt)}
                  </span>
                </div>

                <h3 className="text-2xl sm:text-3xl font-extrabold text-navy tracking-[-0.025em] leading-snug">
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
                    className="px-5 py-2.5 bg-navy hover:bg-navy-light text-white text-xs font-semibold rounded-lg transition-colors"
                  >
                    Kembali ke Halaman Utama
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
