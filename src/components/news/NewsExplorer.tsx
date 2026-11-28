'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Search, Calendar, ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import type { Post, PostCategory } from '@/types/portal';
import { POST_CATEGORIES } from '@/lib/constants';
import { formatIndonesianDate } from '@/lib/utils';
import { EASE_EXECUTIVE } from '@/components/motion/MotionPrimitives';

const ITEMS_PER_PAGE = 6;

export function NewsExplorer({ posts }: { posts: Post[] }) {
  const [selectedCategory, setSelectedCategory] = useState<PostCategory | 'Semua'>('Semua');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    return posts.filter((p) => {
      const matchCat = selectedCategory === 'Semua' || p.category === selectedCategory;
      const q = query.trim().toLowerCase();
      const matchSearch =
        !q || p.title.toLowerCase().includes(q) || p.excerpt.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [posts, selectedCategory, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  function handleCategoryChange(cat: PostCategory | 'Semua') {
    setSelectedCategory(cat);
    setPage(1);
  }

  function handleSearchChange(val: string) {
    setQuery(val);
    setPage(1);
  }

  return (
    <div className="space-y-8">
      {/* Segmented Filter Pills & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-surface-border">
        <div className="inline-flex flex-wrap gap-1.5 p-1 rounded-xl bg-surface-muted border border-surface-border w-fit">
          {(['Semua', ...POST_CATEGORIES] as const).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryChange(cat)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                  active
                    ? 'bg-navy text-white shadow-sm'
                    : 'text-ink-secondary hover:text-navy hover:bg-white'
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
            value={query}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Cari judul berita atau topik..."
            aria-label="Cari judul berita"
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-white border border-surface-border rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-navy/15 focus:border-navy"
          />
        </div>
      </div>

      {/* Daftar Berita dengan animasi halus */}
      {paginated.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-12 text-center border border-surface-border rounded-2xl bg-surface-muted"
        >
          <p className="text-sm font-medium text-ink-secondary">
            Tidak ada berita yang sesuai dengan filter atau kata kunci pencarian.
          </p>
        </motion.div>
      ) : (
        <div
          key={`${selectedCategory}-${currentPage}-${query}`}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {paginated.map((post, idx) => (
            <motion.article
              key={post.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: idx * 0.05, ease: EASE_EXECUTIVE }}
              className="group border border-surface-border rounded-2xl overflow-hidden bg-white shadow-card hover:shadow-card-hover hover:-translate-y-1 transition-all duration-300 flex flex-col"
            >
              <Link href={`/berita/${post.slug}`} className="block">
                <div className="relative aspect-[16/9] w-full bg-surface-soft border-b border-surface-border overflow-hidden">
                  <Image
                    src={post.thumbnailUrl}
                    alt={post.title}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-navy text-[11px] font-bold shadow-sm">
                    {post.category}
                  </span>
                </div>
              </Link>
              <div className="p-5 flex-1 flex flex-col">
                <div className="inline-flex items-center gap-1.5 text-xs text-ink-muted mb-2">
                  <Calendar className="w-3.5 h-3.5" strokeWidth={1.5} />
                  {formatIndonesianDate(post.publishedAt)}
                </div>
                <Link href={`/berita/${post.slug}`}>
                  <h2 className="text-base font-extrabold text-ink group-hover:text-navy transition-colors line-clamp-2 leading-snug tracking-tight">
                    {post.title}
                  </h2>
                </Link>
                <p className="mt-2 text-xs sm:text-sm text-ink-secondary line-clamp-3 flex-1 leading-relaxed">
                  {post.excerpt}
                </p>
                <div className="mt-4 pt-3.5 border-t border-surface-border/80">
                  <Link
                    href={`/berita/${post.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-navy group-hover:text-gold-dark transition-colors"
                  >
                    <span>Baca Selengkapnya</span>
                    <ArrowRight
                      className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform"
                      strokeWidth={1.75}
                    />
                  </Link>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold border border-surface-border rounded-xl disabled:opacity-40 hover:bg-surface-muted"
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={1.5} />
            <span>Sebelumnya</span>
          </button>
          <span className="px-4 text-xs font-semibold text-ink-secondary tabular-nums">
            Halaman {currentPage} dari {totalPages}
          </span>
          <button
            type="button"
            disabled={currentPage === totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-semibold border border-surface-border rounded-xl disabled:opacity-40 hover:bg-surface-muted"
          >
            <span>Berikutnya</span>
            <ChevronRight className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      )}
    </div>
  );
}
