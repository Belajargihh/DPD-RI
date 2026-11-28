import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ArrowLeft, Calendar, Tag } from 'lucide-react';
import { getPostBySlug, getPosts, getSenatorById } from '@/lib/data/store';
import { formatIndonesianDate } from '@/lib/utils';
import { NewsCarousel } from '@/components/news/NewsCarousel';
import {
  MotionHero,
  MotionReveal,
  MotionStagger,
  MotionStaggerItem,
} from '@/components/motion/MotionPrimitives';

export const revalidate = 60;

export default async function BeritaDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post || post.status !== 'published') {
    notFound();
  }

  const [relatedSenator, allPosts] = await Promise.all([
    post.senatorId ? getSenatorById(post.senatorId) : Promise.resolve(null),
    getPosts(),
  ]);
  const morePosts = allPosts.filter((p) => p.id !== post.id).slice(0, 3);

  return (
    <article className="bg-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        <MotionHero y={8}>
          <Link
            href="/berita"
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-secondary hover:text-navy mb-7"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.5} />
            <span>Kembali ke Berita &amp; Galeri</span>
          </Link>
        </MotionHero>

        <MotionHero delay={0.05}>
          <header className="space-y-4 pb-8 border-b border-surface-border">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-light text-gold-dark font-bold border border-gold/30">
                <Tag className="w-3.5 h-3.5" strokeWidth={1.5} />
                {post.category}
              </span>
              <span className="inline-flex items-center gap-1.5 text-ink-muted font-medium">
                <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
                {formatIndonesianDate(post.publishedAt)}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-navy tracking-[-0.03em] leading-[1.16]">
              {post.title}
            </h1>

            <p className="text-base sm:text-lg text-ink-secondary leading-relaxed">{post.excerpt}</p>

            {relatedSenator && (
              <div className="pt-2">
                <Link
                  href={`/senator/${relatedSenator.id}`}
                  className="inline-flex items-center gap-2 text-xs font-bold text-navy bg-navy-subtle border border-surface-border px-3.5 py-2 rounded-xl hover:border-navy/40 transition-colors"
                >
                  <span>
                    Senator Terkait: {relatedSenator.name} ({relatedSenator.committee})
                  </span>
                </Link>
              </div>
            )}
          </header>
        </MotionHero>

        <MotionHero delay={0.12}>
          <div className="my-8 overflow-hidden rounded-2xl border border-surface-border shadow-card">
            <NewsCarousel
              images={post.galleryUrls.length > 0 ? post.galleryUrls : [post.thumbnailUrl]}
              title={post.title}
              variant="viewer"
            />
          </div>
        </MotionHero>

        <MotionReveal>
          <div className="space-y-5 text-[16px] text-ink leading-[1.8]">
            {post.content.split('\n\n').map((paragraph, idx) => (
              <p key={idx}>{paragraph}</p>
            ))}
          </div>
        </MotionReveal>

        {morePosts.length > 0 && (
          <div className="mt-14 pt-10 border-t border-surface-border">
            <MotionReveal>
              <h2 className="text-lg font-extrabold text-navy mb-5">Publikasi Lainnya</h2>
            </MotionReveal>
            <MotionStagger className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {morePosts.map((item) => (
                <MotionStaggerItem key={item.id} className="flex">
                  <Link
                    href={`/berita/${item.slug}`}
                    className="w-full p-5 rounded-2xl border border-surface-border hover:border-navy/40 bg-surface-muted hover:bg-white shadow-sm hover:shadow-card transition-all"
                  >
                    <span className="text-[11px] font-bold text-gold-dark">{item.category}</span>
                    <h3 className="mt-1.5 text-sm font-bold text-ink line-clamp-2 leading-snug">
                      {item.title}
                    </h3>
                  </Link>
                </MotionStaggerItem>
              ))}
            </MotionStagger>
          </div>
        )}
      </div>
    </article>
  );
}
