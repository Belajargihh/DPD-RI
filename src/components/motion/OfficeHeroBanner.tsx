'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ArrowUpRight, MapPin } from 'lucide-react';
import { OFFICE_INFO } from '@/lib/constants';
import { scrollToSection } from '@/lib/scroll';
import { EASE_EXECUTIVE } from '@/components/motion/MotionPrimitives';

export function OfficeHeroBanner() {
  return (
    <section
      id="beranda"
      className="relative w-full min-h-[560px] sm:min-h-[620px] lg:min-h-[76svh] max-h-[760px] bg-navy-dark overflow-hidden flex items-end lg:items-center"
    >
      {/* Editorial Hero Artwork: Papua Barat Daya & Gedung Nusantara */}
      <div className="absolute inset-0">
        <Image
          src="/images/hero-pbd-senayan-v2.jpg"
          alt="Lanskap Papua Barat Daya, empat burung cenderawasih, dan Gedung Nusantara DPD RI"
          fill
          sizes="100vw"
          quality={92}
          priority
          className="object-cover object-center"
        />
      </div>

      {/* High-Contrast Directional Scrim (WCAG AA across full foreground text region) */}
      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          background:
            'linear-gradient(105deg, rgba(9, 38, 48, 0.86) 0%, rgba(9, 38, 48, 0.72) 44%, rgba(9, 38, 48, 0.34) 74%, rgba(9, 38, 48, 0.22) 100%)',
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-44 pointer-events-none"
        aria-hidden="true"
        style={{
          background:
            'linear-gradient(to top, rgba(9, 38, 48, 0.82) 0%, rgba(9, 38, 48, 0.32) 55%, transparent 100%)',
        }}
      />

      {/* Foreground Editorial Content */}
      <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-28 pb-12 sm:pt-32 sm:pb-16 lg:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-end">
          <div className="lg:col-span-8 space-y-5">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EASE_EXECUTIVE }}
              className="inline-flex items-center gap-3 text-xs font-semibold text-gold-warm"
            >
              <span className="w-7 h-[2px] bg-gold" aria-hidden="true" />
              <span>Dewan Perwakilan Daerah Republik Indonesia</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.06, ease: EASE_EXECUTIVE }}
              className="font-serif text-[clamp(2rem,4.6vw,3.75rem)] font-semibold text-white tracking-[-0.02em] leading-[1.08]"
            >
              Kantor Perwakilan DPD RI Provinsi{' '}
              <span className="text-gold-warm">Papua Barat Daya</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.12, ease: EASE_EXECUTIVE }}
              className="text-sm sm:text-base lg:text-[17px] text-stone-100 leading-relaxed max-w-2xl"
            >
              Pusat informasi kelembagaan dan layanan publik di Kota Sorong yang menghubungkan
              masyarakat dari 6 kabupaten dan kota secara terbuka bersama 4 Anggota DPD RI Daerah
              Pemilihan Papua Barat Daya.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.18, ease: EASE_EXECUTIVE }}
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
                className="min-h-[44px] inline-flex items-center justify-center px-5 py-3 border border-white/40 hover:border-white hover:bg-white/10 text-white text-sm font-semibold rounded-lg transition-colors duration-200"
              >
                Profil Kantor &amp; Tugas
              </Link>
            </motion.div>
          </div>

          {/* Grounded Editorial Location Block */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.22, ease: EASE_EXECUTIVE }}
            className="lg:col-span-4 lg:justify-self-end w-full lg:max-w-xs"
          >
            <div className="border-l-2 border-gold pl-4 space-y-2">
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
    </section>
  );
}
