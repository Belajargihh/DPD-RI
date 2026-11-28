import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight, Calendar } from 'lucide-react';
import { getPosts, getSenatorById } from '@/lib/data/store';
import { formatIndonesianDate } from '@/lib/utils';
import {
  MotionHero,
  MotionReveal,
  MotionStagger,
  MotionStaggerItem,
} from '@/components/motion/MotionPrimitives';

export const revalidate = 60;

export default async function SenatorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const senator = await getSenatorById(id);
  if (!senator) {
    notFound();
  }

  const relatedPosts = await getPosts({ senatorId: senator.id });

  return (
    <div className="bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        <MotionHero y={8}>
          <Link
            href="/senator"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-secondary hover:text-navy mb-8"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            <span>Kembali ke Daftar Senator</span>
          </Link>
        </MotionHero>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pb-14 border-b border-surface-border">
          <MotionHero delay={0.05} className="lg:col-span-4">
            <div className="relative aspect-[3/4] w-full max-w-sm overflow-hidden rounded-2xl border border-surface-border shadow-elevated bg-surface-soft">
              <Image
                src={senator.photoUrl}
                alt={senator.name}
                fill
                sizes="(max-width: 1024px) 100vw, 33vw"
                className="object-cover object-top"
                priority
              />
            </div>
          </MotionHero>

          <MotionHero delay={0.12} className="lg:col-span-8 space-y-6">
            <div>
              <span className="inline-block px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-full bg-gold-light text-gold-dark border border-gold/30">
                {senator.committee} DPD RI
              </span>
              <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold text-navy tracking-[-0.03em]">
                {senator.name}
              </h1>
              <p className="text-sm text-ink-muted mt-1">{senator.roleTitle}</p>
            </div>

            <div className="p-6 rounded-2xl bg-surface-muted border border-surface-border">
              <h2 className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-navy mb-2.5">
                Profil &amp; Mandat Perjuangan Daerah
              </h2>
              <p className="text-sm sm:text-base text-ink leading-relaxed">{senator.bio}</p>
            </div>

            <div>
              <h2 className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-navy mb-3">
                Fokus Bidang &amp; Isu Prioritas
              </h2>
              <div className="flex flex-wrap gap-2">
                {senator.focusAreas.map((area) => (
                  <span
                    key={area}
                    className="px-3.5 py-2 rounded-xl bg-white border border-surface-border shadow-sm text-xs font-semibold text-ink"
                  >
                    {area}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <Link
                href="/aspirasi"
                className="inline-flex items-center gap-2 px-5 py-3 bg-navy hover:bg-navy-light text-white text-sm font-semibold rounded-xl shadow-card transition-colors"
              >
                <span>Sampaikan Aspirasi Terkait Bidang Ini</span>
                <ArrowUpRight className="w-4 h-4 text-gold" strokeWidth={1.75} />
              </Link>
            </div>
          </MotionHero>
        </div>

        <div className="pt-12">
          <MotionReveal>
            <h2 className="text-xl sm:text-2xl font-extrabold text-navy tracking-tight mb-6">
              Berita &amp; Kegiatan Terkait
            </h2>
          </MotionReveal>

          {relatedPosts.length === 0 ? (
            <MotionReveal>
              <div className="p-6 rounded-2xl border border-surface-border bg-surface-muted text-sm text-ink-secondary">
                Belum ada berita khusus yang ditautkan pada profil ini. Lihat seluruh kegiatan di
                halaman{' '}
                <Link href="/berita" className="text-navy font-semibold underline">
                  Berita &amp; Galeri
                </Link>
                .
              </div>
            </MotionReveal>
          ) : (
            <MotionStagger className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedPosts.map((post) => (
                <MotionStaggerItem key={post.id} className="flex">
                  <Link
                    href={`/berita/${post.slug}`}
                    className="w-full group border border-surface-border rounded-2xl overflow-hidden bg-white shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all"
                  >
                    <div className="relative aspect-[16/9] w-full bg-surface-soft border-b border-surface-border overflow-hidden">
                      <Image
                        src={post.thumbnailUrl}
                        alt={post.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <div className="p-5">
                      <div className="flex items-center gap-2 text-xs text-ink-muted mb-2">
                        <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
                        <span>{formatIndonesianDate(post.publishedAt)}</span>
                      </div>
                      <h3 className="text-base font-bold text-ink group-hover:text-navy line-clamp-2">
                        {post.title}
                      </h3>
                      <p className="mt-1.5 text-xs text-ink-secondary line-clamp-2">
                        {post.excerpt}
                      </p>
                    </div>
                  </Link>
                </MotionStaggerItem>
              ))}
            </MotionStagger>
          )}
        </div>
      </div>
    </div>
  );
}
