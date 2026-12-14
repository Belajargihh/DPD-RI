'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { MapPin, Mail, Phone, Clock, ShieldCheck, ArrowUpRight } from 'lucide-react';
import { OFFICE_INFO, PBD_REGENCIES } from '@/lib/constants';
import { SocialLinks } from '@/components/ui/SocialLinks';
import { scrollToSection } from '@/lib/scroll';

export function SiteFooter() {
  const pathname = usePathname();
  const isHome = pathname === '/';

  if (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/cek-inventaris') ||
    pathname.startsWith('/cek-kebersihan') ||
    pathname.startsWith('/tv')
  )
    return null;

  function handleSectionClick(e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) {
    if (isHome) {
      e.preventDefault();
      scrollToSection(sectionId);
    }
  }

  return (
    <footer className="bg-navy-dark text-white border-t-2 border-gold mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-10 border-b border-white/15">
          {/* Identitas & Kontak */}
          <div className="lg:col-span-5 space-y-5">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-lg bg-white p-1.5 shrink-0 flex items-center justify-center">
                <Image
                  src="/images/logo-dpd.png"
                  alt="Logo DPD RI"
                  width={40}
                  height={40}
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h2 className="font-serif text-base sm:text-lg font-semibold tracking-tight text-white">
                  {OFFICE_INFO.name}
                </h2>
                <p className="text-xs text-stone-300">
                  Dewan Perwakilan Daerah Republik Indonesia
                </p>
              </div>
            </div>
            <p className="text-sm text-stone-200 leading-relaxed max-w-md">
              Saluran informasi publik resmi bagi masyarakat di 6 kabupaten dan kota di Provinsi
              Papua Barat Daya untuk mengakses profil senator, agenda kelembagaan, dan dokumentasi
              kegiatan kantor perwakilan.
            </p>
            <div className="space-y-2.5 text-xs text-stone-200 pt-1">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gold-warm shrink-0 mt-0.5" strokeWidth={1.5} aria-hidden="true" />
                <a
                  href={OFFICE_INFO.mapsDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-gold-warm underline-offset-4 hover:underline"
                >
                  <span>{OFFICE_INFO.address}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                </a>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                <a
                  href={`mailto:${OFFICE_INFO.email}`}
                  className="inline-flex items-center gap-2 hover:text-gold-warm transition-colors"
                >
                  <Mail className="w-4 h-4 text-gold-warm shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <span>{OFFICE_INFO.email}</span>
                </a>
                <span className="inline-flex items-center gap-2">
                  <Phone className="w-4 h-4 text-gold-warm shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <span>{OFFICE_INFO.phone}</span>
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-gold-warm shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <span>{OFFICE_INFO.hours}</span>
              </div>
            </div>

            <div className="pt-2 space-y-2">
              <div className="text-xs font-semibold text-gold-warm">
                Media Sosial Resmi ({OFFICE_INFO.socialHandle})
              </div>
              <SocialLinks variant="dark" />
            </div>
          </div>

          {/* Navigasi Portal */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-xs font-semibold text-gold-warm">Navigasi Portal</h3>
            <ul className="space-y-2 text-sm text-stone-200">
              {[
                { id: 'beranda', href: '/#beranda', label: 'Beranda Utama' },
                { id: 'profil', href: '/#profil', label: 'Profil Kantor & Tugas' },
                { id: 'senator', href: '/#senator', label: '4 Senator Dapil PBD' },
                { id: 'berita', href: '/#berita', label: 'Berita & Galeri Foto' },
                { id: 'kontak', href: '/#kontak', label: 'Lokasi & Jam Layanan' },
              ].map((link) => (
                <li key={link.id}>
                  <Link
                    href={link.href}
                    onClick={(e) => handleSectionClick(e, link.id)}
                    className="inline-flex items-center py-1 hover:text-gold-warm transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/admin"
                  className="inline-flex items-center py-1 text-stone-300 hover:text-gold-warm transition-colors"
                >
                  Portal Staf &amp; Admin
                </Link>
              </li>
            </ul>
          </div>

          {/* Cakupan 6 Wilayah */}
          <div className="lg:col-span-4 space-y-4">
            <h3 className="text-xs font-semibold text-gold-warm">
              Cakupan 6 Wilayah Daerah Pemilihan
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {PBD_REGENCIES.map((regency) => (
                <div
                  key={regency}
                  className="px-3 py-2 rounded-md bg-navy border border-white/10 text-xs text-stone-100 font-medium"
                >
                  {regency}
                </div>
              ))}
            </div>
            <div className="pt-2">
              <Link
                href="/admin"
                className="w-full min-h-[44px] inline-flex items-center justify-between px-4 py-3 rounded-lg bg-gold-warm hover:bg-gold active:bg-gold text-xs font-bold text-navy-dark transition-colors"
              >
                <span>Akses Internal Sekretariat</span>
                <span className="inline-flex items-center gap-1.5">
                  <span>Portal Staf</span>
                  <ShieldCheck className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
                </span>
              </Link>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-300">
          <p>
            &copy; {new Date().getFullYear()} Kantor Perwakilan DPD RI Provinsi Papua Barat Daya.
          </p>
          <p>Kanal Resmi: Instagram, TikTok, Facebook ({OFFICE_INFO.socialHandle})</p>
        </div>
      </div>
    </footer>
  );
}
