'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { MapPin, Mail, Phone, Clock, ArrowUpRight } from 'lucide-react';
import { OFFICE_INFO, PBD_REGENCIES } from '@/lib/constants';
import { SocialLinks } from '@/components/ui/SocialLinks';
import { scrollToSection } from '@/lib/scroll';
import { useAspirationModal } from '@/components/aspirations/AspirationModalProvider';

export function SiteFooter() {
  const pathname = usePathname();
  const isHome = pathname === '/';
  const { openAspirationModal } = useAspirationModal();

  if (pathname.startsWith('/admin')) return null;

  function handleSectionClick(e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) {
    if (isHome) {
      e.preventDefault();
      scrollToSection(sectionId);
    }
  }

  return (
    <footer className="bg-navy-dark text-white border-t-2 border-gold mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          <div className="lg:col-span-5 space-y-5">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-white p-1.5 shrink-0 flex items-center justify-center">
                <Image
                  src="/images/logo-dpd.png"
                  alt="Logo DPD RI"
                  width={42}
                  height={42}
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-extrabold tracking-tight text-white">
                  {OFFICE_INFO.name}
                </h2>
                <p className="text-xs text-stone-400">
                  Dewan Perwakilan Daerah Republik Indonesia
                </p>
              </div>
            </div>
            <p className="text-sm text-stone-300 leading-relaxed max-w-md">
              Jembatan layanan publik digital bagi seluruh masyarakat di 6 wilayah administrasi
              Provinsi Papua Barat Daya untuk mengakses informasi resmi dan menyampaikan aspirasi
              secara transparan.
            </p>
            <div className="space-y-2.5 text-xs text-stone-300 pt-1">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-gold shrink-0 mt-0.5" strokeWidth={1.5} />
                <a
                  href={OFFICE_INFO.mapsDirectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white underline-offset-2 hover:underline"
                >
                  {OFFICE_INFO.address} (Lihat Peta Lokasi)
                </a>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                <span className="inline-flex items-center gap-2">
                  <Mail className="w-4 h-4 text-gold shrink-0" strokeWidth={1.5} />
                  {OFFICE_INFO.email}
                </span>
                <span className="inline-flex items-center gap-2">
                  <Phone className="w-4 h-4 text-gold shrink-0" strokeWidth={1.5} />
                  {OFFICE_INFO.phone}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-gold shrink-0" strokeWidth={1.5} />
                <span>{OFFICE_INFO.hours}</span>
              </div>
            </div>

            {/* Sosial Media Resmi */}
            <div className="pt-2 space-y-2.5">
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-gold">
                Media Sosial Resmi ({OFFICE_INFO.socialHandle})
              </div>
              <SocialLinks variant="dark" />
            </div>
          </div>

          <div className="lg:col-span-3 space-y-4">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-gold">
              Navigasi Utama
            </h3>
            <ul className="space-y-2.5 text-sm text-stone-300">
              {[
                { id: 'beranda', href: '/#beranda', label: 'Beranda Utama' },
                { id: 'profil', href: '/#profil', label: 'Profil Kantor & Peta' },
                { id: 'senator', href: '/#senator', label: '4 Senator Dapil PBD' },
                { id: 'berita', href: '/#berita', label: 'Berita & Galeri Foto' },
                { id: 'kontak', href: '/#kontak', label: 'Lokasi Kantor' },
              ].map((link) => (
                <li key={link.id}>
                  <Link
                    href={link.href}
                    onClick={(e) => handleSectionClick(e, link.id)}
                    className="inline-flex items-center gap-1 hover:text-white transition-colors"
                  >
                    <span>{link.label}</span>
                  </Link>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={openAspirationModal}
                  className="inline-flex items-center gap-1 hover:text-white transition-colors"
                >
                  <span>Kirim Aspirasi Online</span>
                </button>
              </li>
              <li>
                <Link
                  href="/admin"
                  className="inline-flex items-center gap-1 text-stone-400 hover:text-white transition-colors"
                >
                  <span>Portal Admin / Humas</span>
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-gold">
              Cakupan Daerah Pemilihan
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {PBD_REGENCIES.map((regency) => (
                <div
                  key={regency}
                  className="px-3 py-2 rounded-lg bg-navy text-xs text-stone-200 font-medium"
                >
                  {regency}
                </div>
              ))}
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={openAspirationModal}
                className="w-full inline-flex items-center justify-between px-4 py-3 rounded-lg bg-gold hover:bg-gold-dark text-xs font-bold text-white transition-colors"
              >
                <span>Punya usulan untuk daerah Anda?</span>
                <span className="inline-flex items-center gap-1">
                  Kirim Sekarang
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
                </span>
              </button>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-400">
          <p>
            &copy; {new Date().getFullYear()} Kantor Perwakilan DPD RI Provinsi Papua Barat Daya.
            Hak cipta dilindungi.
          </p>
          <p>Instagram &bull; TikTok &bull; Facebook: {OFFICE_INFO.socialHandle}</p>
        </div>
      </div>
    </footer>
  );
}
