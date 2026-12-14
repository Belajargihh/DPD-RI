'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowUpRight, ChevronDown, MapPin, Pause, Play } from 'lucide-react';
import { OFFICE_INFO } from '@/lib/constants';
import { scrollToSection } from '@/lib/scroll';
import { EASE_EXECUTIVE } from '@/components/motion/MotionPrimitives';

const HEADLINE_STATIC_LINE = 'Kantor Perwakilan DPD RI';
const ROTATING_ACCENT_PHRASES = [
  'Provinsi Papua Barat Daya',
  '6 Kabupaten & Kota PBD',
  '4 Senator Daerah PBD',
] as const;

export function OfficeHeroBanner() {
  const heroRef = useRef<HTMLElement | null>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  // Subtle background-only parallax (8% shift, clipped inside overflow-hidden hero)
  const bgY = useTransform(scrollYProgress, [0, 1], ['0%', '9%']);
  const bgScale = useTransform(scrollYProgress, [0, 1], [1.0, 1.05]);

  // Editorial kinetic typewriter state:
  // Line 1 types in once and stays permanently anchored; Line 2 cycles cleanly across 3 official phrases.
  const [paused, setPaused] = useState(false);
  const [line1Count, setLine1Count] = useState(HEADLINE_STATIC_LINE.length);
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [line2Count, setLine2Count] = useState<number>(ROTATING_ACCENT_PHRASES[0].length);
  const [phase, setPhase] = useState<'line1' | 'typing' | 'holding' | 'erasing'>('holding');
  const initializedRef = useRef(false);

  // Kick off editorial typewriter entrance on mount (skipped if reduced motion)
  useEffect(() => {
    if (prefersReduced) {
      setLine1Count(HEADLINE_STATIC_LINE.length);
      setPhraseIdx(0);
      setLine2Count(ROTATING_ACCENT_PHRASES[0].length);
      setPhase('holding');
      return;
    }

    if (!initializedRef.current) {
      initializedRef.current = true;
      setLine1Count(0);
      setLine2Count(0);
      setPhraseIdx(0);
      setPhase('line1');
    }
  }, [prefersReduced]);

  useEffect(() => {
    if (prefersReduced || paused) return;

    const currentPhrase = ROTATING_ACCENT_PHRASES[phraseIdx];
    let timerId = 0;

    if (phase === 'line1') {
      if (line1Count < HEADLINE_STATIC_LINE.length) {
        const ch = HEADLINE_STATIC_LINE[line1Count];
        timerId = window.setTimeout(
          () => setLine1Count((c) => c + 1),
          ch === ' ' ? 45 : 30
        );
      } else {
        timerId = window.setTimeout(() => setPhase('typing'), 140);
      }
    } else if (phase === 'typing') {
      if (line2Count < currentPhrase.length) {
        const ch = currentPhrase[line2Count];
        timerId = window.setTimeout(
          () => setLine2Count((c) => c + 1),
          ch === ' ' ? 50 : 34
        );
      } else {
        setPhase('holding');
      }
    } else if (phase === 'holding') {
      timerId = window.setTimeout(() => setPhase('erasing'), 3600);
    } else if (phase === 'erasing') {
      if (line2Count > 0) {
        timerId = window.setTimeout(() => setLine2Count((c) => c - 1), 20);
      } else {
        setPhraseIdx((idx) => (idx + 1) % ROTATING_ACCENT_PHRASES.length);
        setPhase('typing');
      }
    }

    return () => window.clearTimeout(timerId);
  }, [prefersReduced, paused, phase, line1Count, line2Count, phraseIdx]);

  const activePhrase = ROTATING_ACCENT_PHRASES[phraseIdx];
  const visibleLine1 = prefersReduced
    ? HEADLINE_STATIC_LINE
    : HEADLINE_STATIC_LINE.slice(0, line1Count);
  const visibleLine2 = prefersReduced
    ? ROTATING_ACCENT_PHRASES[0]
    : activePhrase.slice(0, line2Count);
  const showCaretOnLine1 = !prefersReduced && phase === 'line1';
  const showCaretOnLine2 = !prefersReduced && phase !== 'line1';

  return (
    <section
      ref={heroRef}
      id="beranda"
      className="relative w-full min-h-[640px] sm:min-h-[700px] lg:min-h-[100dvh] bg-navy-dark overflow-hidden flex items-center"
    >
      {/* Fullscreen Hero Artwork with Subtle Background-Only Parallax */}
      <motion.div
        style={prefersReduced ? undefined : { y: bgY, scale: bgScale }}
        className="absolute inset-0 will-change-transform"
      >
        <Image
          src="/images/hero-pbd-senayan-v2.jpg"
          alt="Lanskap Papua Barat Daya, empat burung cenderawasih, dan Gedung Nusantara DPD RI"
          fill
          sizes="100vw"
          quality={95}
          priority
          className="object-cover object-center"
        />
      </motion.div>

      {/* Subtle Top Navbar Legibility Scrim (preserves sky & cenderawasih clarity) */}
      <div
        className="absolute inset-x-0 top-0 h-40 pointer-events-none"
        aria-hidden="true"
        style={{
          background:
            'linear-gradient(to bottom, rgba(9, 38, 48, 0.56) 0%, rgba(9, 38, 48, 0.22) 55%, transparent 100%)',
        }}
      />

      {/* Directional Left Scrim (guarantees WCAG AA contrast while keeping right artwork crystal clear) */}
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          background:
            'linear-gradient(102deg, rgba(9, 38, 48, 0.80) 0%, rgba(9, 38, 48, 0.60) 40%, rgba(9, 38, 48, 0.20) 68%, rgba(9, 38, 48, 0.08) 100%)',
        }}
      />

      {/* Grounding Bottom Scrim */}
      <div
        className="absolute inset-x-0 bottom-0 h-44 pointer-events-none"
        aria-hidden="true"
        style={{
          background:
            'linear-gradient(to top, rgba(9, 38, 48, 0.78) 0%, rgba(9, 38, 48, 0.28) 55%, transparent 100%)',
        }}
      />

      {/* Foreground Editorial Content */}
      <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-32 pb-20 sm:pt-36 sm:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-end">
          <div className="lg:col-span-8 space-y-5">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE_EXECUTIVE }}
              className="flex flex-wrap items-center gap-3 text-xs font-semibold text-gold-warm"
            >
              <span className="inline-flex items-center gap-3">
                <span className="w-7 h-[2px] bg-gold" aria-hidden="true" />
                <span>Dewan Perwakilan Daerah Republik Indonesia</span>
              </span>
              {!prefersReduced && (
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  aria-pressed={paused}
                  aria-label={paused ? 'Lanjutkan animasi teks judul' : 'Jeda animasi teks judul'}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-white/25 bg-navy-dark/45 hover:bg-navy-dark/70 text-[11px] font-medium text-stone-100 transition-colors"
                >
                  {paused ? (
                    <>
                      <Play className="w-3 h-3 text-gold-warm" strokeWidth={2} aria-hidden="true" />
                      <span>Putar teks</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-3 h-3 text-gold-warm" strokeWidth={2} aria-hidden="true" />
                      <span>Jeda teks</span>
                    </>
                  )}
                </button>
              )}
            </motion.div>

            {/* Kinetic Editorial Typewriter H1 (normal flow, zero caret orphan-wrap overlap) */}
            <h1
              aria-label="Kantor Perwakilan DPD RI Provinsi Papua Barat Daya"
              className="font-serif text-[clamp(1.95rem,4.6vw,3.75rem)] font-semibold text-white tracking-[-0.02em] leading-[1.12] [text-shadow:0_2px_18px_rgba(9,38,48,0.45)]"
            >
              <span className="block min-h-[1.12em]">
                {visibleLine1.slice(0, -1)}
                <span className="whitespace-nowrap">
                  {visibleLine1.slice(-1)}
                  {showCaretOnLine1 && (
                    <span className="inline-block w-[3px] h-[0.8em] bg-gold-warm align-[-0.08em] ml-1 rounded-sm" />
                  )}
                </span>
              </span>
              <span className="block text-gold-warm mt-1 min-h-[1.16em]">
                {visibleLine2.length > 0 ? (
                  <>
                    {visibleLine2.slice(0, -1)}
                    <span className="whitespace-nowrap">
                      {visibleLine2.slice(-1)}
                      {showCaretOnLine2 && (
                        <motion.span
                          animate={paused ? { opacity: 1 } : { opacity: [1, 1, 0, 0] }}
                          transition={{
                            duration: phase === 'holding' ? 0.9 : 0.55,
                            repeat: paused ? 0 : Infinity,
                            times: [0, 0.49, 0.5, 1],
                          }}
                          className="inline-block w-[3px] h-[0.8em] bg-gold-warm align-[-0.08em] ml-1 rounded-sm"
                        />
                      )}
                    </span>
                  </>
                ) : (
                  showCaretOnLine2 && (
                    <motion.span
                      animate={paused ? { opacity: 1 } : { opacity: [1, 1, 0, 0] }}
                      transition={{
                        duration: 0.55,
                        repeat: paused ? 0 : Infinity,
                        times: [0, 0.49, 0.5, 1],
                      }}
                      className="inline-block w-[3px] h-[0.8em] bg-gold-warm align-[-0.08em] rounded-sm"
                    />
                  )
                )}
              </span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16, ease: EASE_EXECUTIVE }}
              className="text-sm sm:text-base lg:text-[17px] text-stone-100 leading-relaxed max-w-2xl [text-shadow:0_1px_10px_rgba(9,38,48,0.5)]"
            >
              Pusat informasi kelembagaan dan layanan publik di Kota Sorong yang menghubungkan
              masyarakat dari 6 kabupaten dan kota secara terbuka bersama 4 Anggota DPD RI Daerah
              Pemilihan Papua Barat Daya.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.24, ease: EASE_EXECUTIVE }}
              className="flex flex-wrap items-center gap-3 sm:gap-4 pt-2"
            >
              <Link
                href="/#senator"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('senator');
                }}
                className="min-h-[44px] inline-flex items-center justify-center px-5 sm:px-6 py-3 bg-gold-warm hover:bg-gold active:bg-gold text-navy-dark text-sm font-bold rounded-lg transition-colors duration-200"
              >
                Lihat 4 Senator Dapil PBD
              </Link>

              <Link
                href="/#profil"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('profil');
                }}
                className="min-h-[44px] inline-flex items-center justify-center px-5 py-3 border border-white/45 hover:border-white hover:bg-white/10 text-white text-sm font-semibold rounded-lg transition-colors duration-200"
              >
                Profil Kantor &amp; Tugas
              </Link>
            </motion.div>
          </div>

          {/* Grounded Editorial Location Block */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.3, ease: EASE_EXECUTIVE }}
            className="lg:col-span-4 lg:justify-self-end w-full lg:max-w-xs"
          >
            <div className="border-l-2 border-gold pl-4 space-y-2 [text-shadow:0_1px_10px_rgba(9,38,48,0.65)]">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-gold-warm">
                <MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>Kota Sorong, Papua Barat Daya</span>
              </div>
              <p className="text-xs sm:text-[13px] text-stone-100 leading-relaxed">
                Melayani 6 wilayah administrasi: Kota Sorong, Kab. Sorong, Sorong Selatan, Raja
                Ampat, Tambrauw, dan Maybrat.
              </p>
              <a
                href={OFFICE_INFO.mapsDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 py-1 text-xs font-semibold text-gold-warm hover:text-white underline underline-offset-4 transition-colors"
              >
                <span>Buka Peta Lokasi Kantor</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              </a>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Functional Bottom Scroll Cue */}
      <div className="hidden sm:flex absolute bottom-6 inset-x-0 z-10 justify-center pointer-events-none">
        <button
          type="button"
          onClick={() => scrollToSection('ringkasan-fakta')}
          className="pointer-events-auto inline-flex items-center gap-2 min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-semibold text-stone-100 hover:text-gold-warm transition-colors [text-shadow:0_1px_8px_rgba(9,38,48,0.7)]"
        >
          <span>Gulir ke Ringkasan Portal</span>
          <ChevronDown className="w-4 h-4 text-gold-warm" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
