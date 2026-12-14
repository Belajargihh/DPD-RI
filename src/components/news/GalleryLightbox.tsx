'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Expand, ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { EASE_EXECUTIVE } from '@/components/motion/MotionPrimitives';

function ensureMinimumItems(items: string[], minCount = 6): string[] {
  if (items.length === 0) return [];
  const result = [...items];
  while (result.length < minCount) {
    result.push(...items);
  }
  return result;
}

export function GalleryLightbox({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  const trackItems = useMemo(() => ensureMinimumItems(images, 6), [images]);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveIndex(null);
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % images.length));
      }
      if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + images.length) % images.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, images.length]);

  if (images.length === 0) return null;

  const activeImage = activeIndex !== null ? images[activeIndex] : null;

  function openByUrl(url: string) {
    const idx = images.indexOf(url);
    setActiveIndex(idx >= 0 ? idx : 0);
  }

  return (
    <div className="space-y-4">
      {/* Accessible Pause / Play Control for Smooth Left-to-Right Ribbon (R-39) */}
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={() => setIsPaused((p) => !p)}
          aria-pressed={isPaused}
          aria-label={isPaused ? 'Putar animasi galeri foto' : 'Jeda animasi galeri foto'}
          className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-surface-border hover:border-navy/40 text-xs font-semibold text-navy transition-colors"
        >
          {isPaused ? (
            <>
              <Play className="w-3.5 h-3.5 text-gold-dark" strokeWidth={2} aria-hidden="true" />
              <span>Putar Galeri</span>
            </>
          ) : (
            <>
              <Pause className="w-3.5 h-3.5 text-gold-dark" strokeWidth={2} aria-hidden="true" />
              <span>Jeda Galeri</span>
            </>
          )}
        </button>
      </div>

      {/* Left-to-Right Gliding Gallery Strip with Soft Blurred & Faded Side Edges */}
      <div className="group/gallery relative overflow-hidden py-1 gallery-edge-mask">
        {/* Left Soft Blur + Gradient Fade Transition */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-14 sm:w-24 z-10"
          style={{
            background:
              'linear-gradient(to right, rgba(245, 248, 249, 0.96) 0%, rgba(245, 248, 249, 0.55) 48%, transparent 100%)',
            backdropFilter: 'blur(3px)',
            WebkitBackdropFilter: 'blur(3px)',
            maskImage: 'linear-gradient(to right, black 35%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to right, black 35%, transparent 100%)',
          }}
        />

        {/* Right Soft Blur + Gradient Fade Transition */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-14 sm:w-24 z-10"
          style={{
            background:
              'linear-gradient(to left, rgba(245, 248, 249, 0.96) 0%, rgba(245, 248, 249, 0.55) 48%, transparent 100%)',
            backdropFilter: 'blur(3px)',
            WebkitBackdropFilter: 'blur(3px)',
            maskImage: 'linear-gradient(to left, black 35%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to left, black 35%, transparent 100%)',
          }}
        />

        <div
          className={`flex w-max gallery-glide-ltr group-hover/gallery:[animation-play-state:paused] group-focus-within/gallery:[animation-play-state:paused] ${
            isPaused ? '[animation-play-state:paused]' : ''
          }`}
        >
          {[0, 1].map((copyIdx) => (
            <div
              key={copyIdx}
              aria-hidden={copyIdx === 1}
              className="flex shrink-0 items-center gap-4 pr-4"
            >
              {trackItems.map((url, idx) => (
                <button
                  key={`${copyIdx}-${url}-${idx}`}
                  type="button"
                  tabIndex={copyIdx === 1 ? -1 : 0}
                  onClick={() => openByUrl(url)}
                  aria-label={`Perbesar ${title} foto ${(idx % images.length) + 1}`}
                  className="group relative w-[270px] sm:w-[330px] lg:w-[380px] aspect-[16/10] shrink-0 overflow-hidden rounded-xl border border-surface-border bg-white hover:border-navy/40 hover:shadow-card-hover transition-all duration-200 text-left"
                >
                  <Image
                    src={url}
                    alt={`${title} - Foto ${(idx % images.length) + 1}`}
                    fill
                    sizes="(max-width: 640px) 270px, (max-width: 1024px) 330px, 380px"
                    className="object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-navy-dark/85 text-white text-[11px] font-semibold opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity"
                  >
                    <Expand className="w-3.5 h-3.5" strokeWidth={1.75} />
                    <span>Perbesar</span>
                  </span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Keyboard-Accessible Lightbox Modal */}
      <AnimatePresence>
        {activeImage && activeIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 z-50 bg-navy-dark/90 flex items-center justify-center p-4"
            onClick={() => setActiveIndex(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`Pratinjau foto ${activeIndex + 1} dari ${images.length}`}
          >
            <div className="absolute top-4 left-4 sm:top-5 sm:left-6 px-3 py-1.5 rounded-md bg-white/15 text-white text-xs font-semibold tabular-nums">
              Foto {activeIndex + 1} / {images.length}
            </div>

            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              className="absolute top-4 right-4 sm:top-5 sm:right-6 min-w-[44px] min-h-[44px] rounded-lg bg-white text-navy hover:bg-surface-muted shadow-elevated z-10 inline-flex items-center justify-center"
              aria-label="Tutup pratinjau foto"
            >
              <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
            </button>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIndex((activeIndex - 1 + images.length) % images.length);
                  }}
                  aria-label="Foto sebelumnya"
                  className="absolute left-3 sm:left-6 min-w-[44px] min-h-[44px] rounded-lg bg-white hover:bg-surface-muted text-navy shadow-elevated z-10 inline-flex items-center justify-center"
                >
                  <ChevronLeft className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIndex((activeIndex + 1) % images.length);
                  }}
                  aria-label="Foto berikutnya"
                  className="absolute right-3 sm:right-6 min-w-[44px] min-h-[44px] rounded-lg bg-white hover:bg-surface-muted text-navy shadow-elevated z-10 inline-flex items-center justify-center"
                >
                  <ChevronRight className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
                </button>
              </>
            )}

            <motion.div
              key={activeImage}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.2, ease: EASE_EXECUTIVE }}
              className="relative w-full max-w-4xl aspect-[16/10] bg-black rounded-xl overflow-hidden shadow-elevated"
              onClick={(e) => e.stopPropagation()}
            >
              <Image
                src={activeImage}
                alt={`${title} - Foto ${activeIndex + 1}`}
                fill
                sizes="90vw"
                className="object-contain"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
