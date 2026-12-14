'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Expand, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  EASE_EXECUTIVE,
  MotionStagger,
  MotionStaggerItem,
} from '@/components/motion/MotionPrimitives';

export function GalleryLightbox({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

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

  return (
    <div>
      {/* Curated Editorial Photo Grid (Calm Staggered Entrance, Zero Infinite Marquee) */}
      <MotionStagger staggerDelay={0.05} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {images.map((url, idx) => {
          const isLead = idx === 0 && images.length >= 4;
          return (
            <MotionStaggerItem
              key={`${url}-${idx}`}
              className={
                isLead
                  ? 'sm:col-span-2 lg:col-span-2 lg:row-span-2 flex'
                  : 'flex'
              }
            >
              <button
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Perbesar ${title} foto ${idx + 1} dari ${images.length}`}
                className={`w-full group relative overflow-hidden rounded-xl border border-surface-border bg-surface-soft text-left transition-shadow hover:shadow-card-hover ${
                  isLead
                    ? 'aspect-[16/10] lg:aspect-auto lg:min-h-[340px]'
                    : 'aspect-[16/10]'
                }`}
              >
                <Image
                  src={url}
                  alt={`${title} - Foto ${idx + 1}`}
                  fill
                  sizes={
                    isLead
                      ? '(max-width: 1024px) 100vw, 50vw'
                      : '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw'
                  }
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
            </MotionStaggerItem>
          );
        })}
      </MotionStagger>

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
