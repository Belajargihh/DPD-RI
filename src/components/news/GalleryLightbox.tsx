'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Expand, ChevronLeft, ChevronRight } from 'lucide-react';
import { EASE_EXECUTIVE } from '@/components/motion/MotionPrimitives';

function ensureMinimumItems(items: string[], minCount = 5): string[] {
  if (items.length === 0) return [];
  const result = [...items];
  while (result.length < minCount) {
    result.push(...items);
  }
  return result;
}

function MarqueeRow({
  items,
  direction,
  title,
  onSelect,
}: {
  items: string[];
  direction: 'left' | 'right';
  title: string;
  onSelect: (url: string) => void;
}) {
  const segment = useMemo(() => ensureMinimumItems(items, 5), [items]);

  return (
    <div className="group/row relative overflow-hidden gallery-mask-edges py-1">
      <div
        className={`flex w-max will-change-transform ${
          direction === 'left' ? 'gallery-marquee-left' : 'gallery-marquee-right'
        } group-hover/row:[animation-play-state:paused]`}
      >
        {[0, 1].map((copyIdx) => (
          <div
            key={copyIdx}
            aria-hidden={copyIdx === 1}
            className="flex shrink-0 items-center gap-4 pr-4"
          >
            {segment.map((url, idx) => (
              <button
                key={`${copyIdx}-${url}-${idx}`}
                type="button"
                tabIndex={copyIdx === 1 ? -1 : 0}
                onClick={() => onSelect(url)}
                className="group relative w-[250px] sm:w-[300px] lg:w-[330px] aspect-[16/10] shrink-0 overflow-hidden rounded-xl border border-surface-border bg-white shadow-card hover:shadow-card-hover transition-all duration-300 text-left"
              >
                <Image
                  src={url}
                  alt={`${title} - Foto ${idx + 1}`}
                  fill
                  sizes="(max-width: 640px) 250px, (max-width: 1024px) 300px, 330px"
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <span className="absolute bottom-2.5 right-2.5 p-2 rounded-lg bg-navy/85 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                  <Expand className="w-3.5 h-3.5" strokeWidth={1.5} />
                </span>
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function GalleryLightbox({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const { topRow, bottomRow } = useMemo(() => {
    if (images.length === 0) return { topRow: [], bottomRow: [] };
    if (images.length === 1) return { topRow: images, bottomRow: images };

    const mid = Math.ceil(images.length / 2);
    const first = images.slice(0, mid);
    const second = images.slice(mid);
    return {
      topRow: first,
      bottomRow: second.length > 0 ? second : [...first].reverse(),
    };
  }, [images]);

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
    <div>
      {/* 2-Row Opposite-Direction Marquee Gallery */}
      <div className="space-y-4">
        <MarqueeRow items={topRow} direction="left" title={title} onSelect={openByUrl} />
        <MarqueeRow items={bottomRow} direction="right" title={title} onSelect={openByUrl} />
      </div>

      {/* Lightbox Preview Modal */}
      <AnimatePresence>
        {activeImage && activeIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setActiveIndex(null)}
            role="dialog"
            aria-modal="true"
          >
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              className="absolute top-5 right-5 p-2.5 rounded-xl bg-white text-ink hover:bg-stone-100 shadow-elevated z-10"
              aria-label="Tutup pratinjau foto"
            >
              <X className="w-5 h-5" strokeWidth={1.5} />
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
                  className="absolute left-4 sm:left-6 p-2.5 rounded-xl bg-white/95 hover:bg-white text-ink shadow-elevated z-10"
                >
                  <ChevronLeft className="w-5 h-5" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveIndex((activeIndex + 1) % images.length);
                  }}
                  aria-label="Foto berikutnya"
                  className="absolute right-4 sm:right-6 p-2.5 rounded-xl bg-white/95 hover:bg-white text-ink shadow-elevated z-10"
                >
                  <ChevronRight className="w-5 h-5" strokeWidth={1.75} />
                </button>
              </>
            )}

            <motion.div
              key={activeImage}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.25, ease: EASE_EXECUTIVE }}
              className="relative w-full max-w-4xl aspect-[16/10] bg-black rounded-2xl overflow-hidden shadow-elevated"
              onClick={(e) => e.stopPropagation()}
            >
              <Image src={activeImage} alt={title} fill sizes="90vw" className="object-contain" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
