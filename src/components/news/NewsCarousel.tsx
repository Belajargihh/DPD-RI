'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Images } from 'lucide-react';

export function NewsCarousel({
  images,
  title,
  variant = 'viewer',
  categoryBadge,
  onImageClick,
}: {
  images: string[];
  title: string;
  variant?: 'card' | 'viewer';
  categoryBadge?: string;
  onImageClick?: () => void;
}) {
  const slides = images.length > 0 ? images : [];
  const [index, setIndex] = useState(0);

  // Reset slide to 0 when the post/images change
  useEffect(() => {
    setIndex(0);
  }, [images]);

  // Keyboard arrow navigation when in full viewer mode
  useEffect(() => {
    if (variant !== 'viewer' || slides.length <= 1) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setIndex((prev) => (prev + 1) % slides.length);
      } else if (e.key === 'ArrowLeft') {
        setIndex((prev) => (prev - 1 + slides.length) % slides.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [variant, slides.length]);

  if (slides.length === 0) return null;

  const hasMultiple = slides.length > 1;
  const activeSrc = slides[Math.min(index, slides.length - 1)];

  function goPrev(e: React.MouseEvent) {
    e.stopPropagation();
    e.preventDefault();
    setIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }

  function goNext(e: React.MouseEvent) {
    e.stopPropagation();
    e.preventDefault();
    setIndex((prev) => (prev + 1) % slides.length);
  }

  if (variant === 'card') {
    return (
      <div
        onClick={onImageClick}
        className="relative aspect-[4/5] sm:aspect-[16/11] w-full bg-navy-dark border-b border-surface-border overflow-hidden select-none cursor-pointer"
      >
        <Image
          src={activeSrc}
          alt={`${title} - Foto ${index + 1}`}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.02]"
        />

        {categoryBadge && (
          <span className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded bg-white text-navy text-[11px] font-bold shadow-sm">
            {categoryBadge}
          </span>
        )}

        {hasMultiple && (
          <>
            <span className="absolute top-3 right-3 z-10 inline-flex items-center gap-1 px-2 py-1 rounded bg-navy-dark/80 text-white text-[11px] font-bold tabular-nums">
              <Images className="w-3 h-3 text-[#E6CAA8]" strokeWidth={1.75} />
              <span>
                {index + 1}/{slides.length}
              </span>
            </span>

            <button
              type="button"
              onClick={goPrev}
              aria-label="Foto sebelumnya"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-navy shadow-md flex items-center justify-center transition-all"
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={2.25} />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Foto berikutnya"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/90 hover:bg-white text-navy shadow-md flex items-center justify-center transition-all"
            >
              <ChevronRight className="w-4 h-4" strokeWidth={2.25} />
            </button>

            <div className="absolute bottom-2.5 inset-x-0 z-10 flex items-center justify-center gap-1.5 pointer-events-none">
              {slides.map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 rounded-full transition-all ${
                    i === index ? 'w-4 bg-white shadow' : 'w-1.5 bg-white/55'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  // Full viewer mode (Article Reader Modal & Article Detail Page)
  return (
    <div className="space-y-3 select-none">
      <div className="relative aspect-[4/5] sm:aspect-[16/10] w-full bg-navy-dark overflow-hidden border-b border-surface-border">
        <Image
          src={activeSrc}
          alt={`${title} - Foto ${index + 1}`}
          fill
          sizes="(max-width: 768px) 100vw, 820px"
          className="object-contain"
          priority
        />

        {hasMultiple && (
          <>
            <span className="absolute top-4 left-4 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-navy-dark/85 text-white text-xs font-bold tabular-nums shadow-sm">
              <Images className="w-3.5 h-3.5 text-[#E6CAA8]" strokeWidth={1.75} />
              <span>
                {index + 1} / {slides.length}
              </span>
            </span>

            <button
              type="button"
              onClick={goPrev}
              aria-label="Foto sebelumnya"
              className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/95 hover:bg-white text-navy shadow-elevated flex items-center justify-center transition-transform hover:scale-105"
            >
              <ChevronLeft className="w-5 h-5" strokeWidth={2.25} />
            </button>

            <button
              type="button"
              onClick={goNext}
              aria-label="Foto berikutnya"
              className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 rounded-full bg-white/95 hover:bg-white text-navy shadow-elevated flex items-center justify-center transition-transform hover:scale-105"
            >
              <ChevronRight className="w-5 h-5" strokeWidth={2.25} />
            </button>

            <div className="absolute bottom-3.5 inset-x-0 z-10 flex items-center justify-center gap-1.5">
              {slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Lihat foto ${i + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    i === index ? 'w-6 bg-[#E6CAA8]' : 'w-2 bg-white/50 hover:bg-white/80'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
