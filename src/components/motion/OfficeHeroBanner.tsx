'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { FileText, ArrowUpRight, MapPin, Building2 } from 'lucide-react';
import { OFFICE_INFO } from '@/lib/constants';
import { scrollToSection } from '@/lib/scroll';
import { useAspirationModal } from '@/components/aspirations/AspirationModalProvider';

const EASE_EXECUTIVE = [0.22, 1, 0.36, 1] as const;
const HERO_PREFIX = 'Kantor DPD RI Provinsi ';
const HERO_ACCENT = 'Papua Barat Daya';
const HERO_FULL_TEXT = HERO_PREFIX + HERO_ACCENT;

export function OfficeHeroBanner() {
  const { openAspirationModal } = useAspirationModal();
  const [typedCount, setTypedCount] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setTypedCount(HERO_FULL_TEXT.length);
      return;
    }

    let current = 0;
    let phase: 'typing' | 'pausing' | 'erasing' = 'typing';
    let timerId = 0;

    const runStep = () => {
      if (phase === 'typing') {
        current += 1;
        setTypedCount(current);
        if (current < HERO_FULL_TEXT.length) {
          const ch = HERO_FULL_TEXT[current - 1];
          timerId = window.setTimeout(runStep, ch === ' ' ? 42 : 28);
        } else {
          phase = 'pausing';
          timerId = window.setTimeout(() => {
            phase = 'erasing';
            runStep();
          }, 4200);
        }
      } else if (phase === 'erasing') {
        current -= 1;
        setTypedCount(current);
        if (current > 0) {
          timerId = window.setTimeout(runStep, 16);
        } else {
          phase = 'typing';
          timerId = window.setTimeout(runStep, 350);
        }
      }
    };

    const startTimeout = window.setTimeout(runStep, 180);

    return () => {
      window.clearTimeout(startTimeout);
      window.clearTimeout(timerId);
    };
  }, []);

  const typedPrefix = HERO_PREFIX.slice(0, Math.min(typedCount, HERO_PREFIX.length));
  const typedAccent =
    typedCount > HERO_PREFIX.length
      ? HERO_ACCENT.slice(0, typedCount - HERO_PREFIX.length)
      : '';
  const isTypingDone = typedCount >= HERO_FULL_TEXT.length;

  return (
    <section
      id="beranda"
      className="relative w-full min-h-[100svh] bg-navy-dark overflow-hidden flex items-center"
    >
      {/* Single Crystal-Clear Fullscreen Editorial Vector Illustration (Papua Barat Daya × Gedung Nusantara Senayan) */}
      <div className="absolute inset-0">
        <Image
          src="/images/hero-pbd-senayan-v2.jpg"
          alt="Ilustrasi Lanskap Papua Barat Daya, 4 Burung Cenderawasih, dan Gedung Nusantara DPD RI"
          fill
          sizes="100vw"
          quality={95}
          priority
          className="object-cover object-center"
        />
      </div>

      {/* Subtle Top Scrim (keeps transparent navbar crisp without dimming the sky) */}
      <div
        className="absolute inset-x-0 top-0 h-44 pointer-events-none"
        style={{
          background:
            'linear-gradient(to bottom, rgba(9, 38, 48, 0.42) 0%, rgba(9, 38, 48, 0.14) 55%, transparent 100%)',
        }}
      />

      {/* Light Left-to-Right Scrim (preserves razor-sharp vector clarity) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(100deg, rgba(9, 38, 48, 0.48) 0%, rgba(9, 38, 48, 0.22) 42%, transparent 72%)',
        }}
      />

      {/* Soft Bottom Anchor Scrim */}
      <div
        className="absolute inset-x-0 bottom-0 h-40 pointer-events-none"
        style={{
          background:
            'linear-gradient(to top, rgba(9, 38, 48, 0.44) 0%, rgba(9, 38, 48, 0.12) 55%, transparent 100%)',
        }}
      />

      {/* Foreground Content — Vertically Centered Left */}
      <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-24 pb-16 sm:pt-28 sm:pb-24">
        <div className="max-w-3xl space-y-5">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: EASE_EXECUTIVE }}
            className="inline-flex items-center gap-3 text-[11px] sm:text-xs font-bold uppercase tracking-[0.2em] text-[#F3D7B4] [text-shadow:0_1px_4px_rgba(0,0,0,0.45)]"
          >
            <span className="w-8 h-[2px] bg-[#D9B182]" />
            <span>Portal Resmi Kelembagaan</span>
          </motion.div>

          <h1
            aria-label={HERO_FULL_TEXT}
            className="relative text-3xl sm:text-5xl lg:text-[56px] font-extrabold text-white tracking-[-0.03em] leading-[1.08] [text-shadow:0_2px_18px_rgba(0,0,0,0.35)]"
          >
            {/* Invisible placeholder reserves exact height so layout never jumps while typing */}
            <span className="invisible select-none block" aria-hidden="true">
              {HERO_PREFIX}
              <span>{HERO_ACCENT}</span>
            </span>

            {/* Visible typewriter layer */}
            <span className="absolute inset-0 block" aria-hidden="true">
              {typedPrefix}
              <span className="text-[#F3D7B4]">{typedAccent}</span>
              <motion.span
                animate={{ opacity: [1, 1, 0, 0] }}
                transition={{
                  duration: isTypingDone ? 0.95 : 0.55,
                  repeat: Infinity,
                  times: [0, 0.49, 0.5, 1],
                }}
                className="inline-block w-[3px] h-[0.84em] bg-[#F3D7B4] align-[-0.08em] ml-1.5 rounded-sm"
              />
            </span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.16, ease: EASE_EXECUTIVE }}
            className="text-sm sm:text-base lg:text-[17px] text-white/90 leading-relaxed max-w-2xl [text-shadow:0_1px_10px_rgba(0,0,0,0.45)]"
          >
            Rumah aspirasi rakyat di Kota Sorong yang menghubungkan suara masyarakat dari 6
            kabupaten dan kota secara langsung dan terbuka kepada Anggota DPD RI Daerah Pemilihan
            Papua Barat Daya.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.24, ease: EASE_EXECUTIVE }}
            className="flex flex-wrap items-center gap-5 pt-2"
          >
            <button
              type="button"
              onClick={openAspirationModal}
              className="inline-flex items-center gap-2 px-6 py-3.5 bg-white hover:bg-navy-subtle text-navy text-sm font-bold rounded-lg shadow-elevated transition-all duration-200 group"
            >
              <FileText className="w-4 h-4 text-gold-dark" strokeWidth={1.75} />
              <span>Sampaikan Aspirasi</span>
              <ArrowUpRight
                className="w-4 h-4 text-navy group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                strokeWidth={1.75}
              />
            </button>

            <Link
              href="/#profil"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('profil');
              }}
              className="inline-flex items-center gap-2 py-2 text-white hover:text-[#F3D7B4] text-sm font-semibold underline-offset-4 hover:underline transition-colors [text-shadow:0_1px_8px_rgba(0,0,0,0.5)] group"
            >
              <Building2 className="w-4 h-4 text-[#F3D7B4]" strokeWidth={1.6} />
              <span>Profil Kantor &amp; Peta</span>
              <ArrowUpRight
                className="w-4 h-4 opacity-80 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                strokeWidth={1.6}
              />
            </Link>
          </motion.div>

          {/* Mobile fallback position for location note */}
          <div className="pt-8 lg:hidden">
            <div className="border-l-2 border-[#D9B182] pl-4 max-w-xs space-y-1.5 [text-shadow:0_1px_10px_rgba(0,0,0,0.6)]">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#F3D7B4]">
                <MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                <span>Kota Sorong • Papua Barat Daya</span>
              </div>
              <p className="text-xs font-semibold text-white leading-snug">
                Melayani 6 Wilayah Administrasi: Kota Sorong, Kab. Sorong, Sorong Selatan, Raja
                Ampat, Tambrauw &amp; Maybrat.
              </p>
              <a
                href={OFFICE_INFO.mapsDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-[#F3D7B4] hover:text-white underline underline-offset-4 transition-colors"
              >
                <span>Lihat Lokasi di Google Maps</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom-Right Anchored Editorial Location Note (Desktop) */}
      <div className="hidden lg:block absolute inset-x-0 bottom-24 z-10 pointer-events-none">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-end">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.3, ease: EASE_EXECUTIVE }}
            className="pointer-events-auto border-l-2 border-[#D9B182] pl-4 max-w-xs space-y-1.5 [text-shadow:0_1px_10px_rgba(0,0,0,0.65)]"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#F3D7B4]">
              <MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
              <span>Kota Sorong • Papua Barat Daya</span>
            </div>
            <p className="text-xs sm:text-sm font-semibold text-white leading-snug">
              Melayani 6 Wilayah Administrasi: Kota Sorong, Kab. Sorong, Sorong Selatan, Raja
              Ampat, Tambrauw &amp; Maybrat.
            </p>
            <a
              href={OFFICE_INFO.mapsDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-[#F3D7B4] hover:text-white underline underline-offset-4 transition-colors"
            >
              <span>Lihat Lokasi di Google Maps</span>
              <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
            </a>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
