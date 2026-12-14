import { getPosts } from '@/lib/data/store';
import { NewsExplorer } from '@/components/news/NewsExplorer';
import { GalleryLightbox } from '@/components/news/GalleryLightbox';
import { MotionHero, MotionReveal } from '@/components/motion/MotionPrimitives';

export const revalidate = 60;

export const metadata = {
  title: 'Berita & Galeri Kegiatan',
  description:
    'Publikasi berita resmi, kegiatan kantor perwakilan, agenda reses senator, dan dokumentasi foto DPD RI Provinsi Papua Barat Daya.',
};

export default async function BeritaPage() {
  const posts = await getPosts();
  const galleryImages = Array.from(
    new Set(posts.flatMap((p) => (p.galleryUrls.length ? p.galleryUrls : [p.thumbnailUrl])))
  ).slice(0, 8);

  return (
    <div className="bg-white">
      <section className="bg-surface-muted border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <MotionHero className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2.5 text-xs font-semibold text-gold-dark">
              <span className="w-6 h-[2px] bg-gold" aria-hidden="true" />
              <span>Publikasi Resmi Humas</span>
            </div>
            <h1 className="font-serif text-[clamp(1.85rem,3.6vw,2.75rem)] font-semibold text-navy leading-tight">
              Berita, Pengumuman &amp; Galeri Kegiatan
            </h1>
            <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
              Dokumentasi kegiatan Kantor Perwakilan DPD RI Provinsi Papua Barat Daya dan agenda
              konstitusional Anggota DPD RI Dapil Papua Barat Daya.
            </p>
          </MotionHero>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <NewsExplorer posts={posts} />
      </section>

      <section className="bg-surface-muted border-t border-surface-border py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <MotionReveal className="mb-6">
            <div className="text-xs font-semibold text-gold-dark mb-1">
              Arsip Visual
            </div>
            <h2 className="font-serif text-2xl font-semibold text-navy">
              Galeri Dokumentasi Terbaru
            </h2>
            <p className="text-sm text-ink-secondary mt-1">
              Klik foto untuk memperbesar tampilan dokumentasi kegiatan.
            </p>
          </MotionReveal>
          <GalleryLightbox images={galleryImages} title="Dokumentasi DPD RI PBD" />
        </div>
      </section>
    </div>
  );
}
