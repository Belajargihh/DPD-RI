'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Menu, X, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { SocialLinks } from '@/components/ui/SocialLinks';
import { scrollToSection } from '@/lib/scroll';
import { useAspirationModal } from '@/components/aspirations/AspirationModalProvider';

const NAV_LINKS = [
  { id: 'beranda', href: '/#beranda', label: 'Beranda' },
  { id: 'profil', href: '/#profil', label: 'Profil Kantor' },
  { id: 'senator', href: '/#senator', label: 'Senator PBD' },
  { id: 'berita', href: '/#berita', label: 'Berita & Galeri' },
] as const;

const TRACKED_SECTIONS = ['beranda', 'profil', 'senator', 'berita'] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const { openAspirationModal } = useAspirationModal();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('beranda');
  const scrollLockUntilRef = useRef(0);

  const isHome = pathname === '/';
  const isAdminRoute = pathname.startsWith('/admin');

  useEffect(() => {
    if (isAdminRoute) return;

    let rafId = 0;

    const updateScrollState = () => {
      rafId = 0;
      const y = window.scrollY;
      setScrolled(y > 60);

      if (!isHome) return;

      // Avoid flickering active underlines across intermediate sections during click-scroll
      if (performance.now() < scrollLockUntilRef.current) return;

      if (y < 140) {
        setActiveSection('beranda');
        return;
      }

      const probeY = y + 180;
      let current: string = 'beranda';
      for (const id of TRACKED_SECTIONS) {
        const el = document.getElementById(id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top + y;
        if (top <= probeY) {
          current = id;
        }
      }
      setActiveSection(current);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateScrollState);
      }
    };

    updateScrollState();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isHome, isAdminRoute]);

  // Smooth scroll if user arrived on `/` with a hash like `/#profil`
  useEffect(() => {
    if (!isHome || isAdminRoute) return;
    const hash = window.location.hash.replace('#', '');
    if (hash && TRACKED_SECTIONS.includes(hash as (typeof TRACKED_SECTIONS)[number])) {
      scrollLockUntilRef.current = performance.now() + 750;
      setActiveSection(hash);
      const timer = window.setTimeout(() => {
        scrollToSection(hash);
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, [isHome, isAdminRoute]);

  if (isAdminRoute) return null;

  function handleSectionClick(e: React.MouseEvent<HTMLAnchorElement>, sectionId: string) {
    if (isHome) {
      e.preventDefault();
      scrollLockUntilRef.current = performance.now() + 700;
      setActiveSection(sectionId);
      setMobileOpen(false);
      scrollToSection(sectionId);
    } else {
      setMobileOpen(false);
    }
  }

  const isTransparent = isHome && !scrolled && !mobileOpen;

  return (
    <header
      className={`${
        isHome ? 'fixed top-0 inset-x-0' : 'sticky top-0'
      } z-40 transition-[background-color,border-color,box-shadow] duration-200 ${
        isTransparent
          ? 'bg-transparent border-b border-transparent'
          : 'bg-white/95 backdrop-blur-md border-b border-surface-border/90 shadow-sm'
      }`}
    >
      {/* Slim Official Republic Bar */}
      <div
        className={`text-[11px] transition-colors duration-200 ${
          isTransparent
            ? 'bg-transparent text-white/90 border-b border-white/15 [text-shadow:0_1px_4px_rgba(0,0,0,0.45)]'
            : 'bg-navy-dark text-stone-300 border-b border-white/10'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-7 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-4 h-[1.5px] bg-[#E6CAA8] shrink-0" />
            <span className="font-medium text-white/95 truncate">
              Portal Resmi Kantor Perwakilan DPD RI Provinsi Papua Barat Daya
            </span>
          </div>
          <div className="hidden md:flex items-center gap-5 shrink-0">
            <SocialLinks compact />
            <span className="h-3 w-px bg-white/20" />
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-white/90 hover:text-white transition-colors font-medium"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#E6CAA8]" strokeWidth={1.6} />
              <span>Portal Staf</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Slim Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-[58px] flex items-center justify-between gap-4">
          {/* Brand Identity — Borderless & Stable */}
          <Link
            href="/#beranda"
            onClick={(e) => handleSectionClick(e, 'beranda')}
            className="flex items-center gap-2.5 min-w-0 group"
          >
            <div className="w-9 h-9 flex items-center justify-center shrink-0">
              <Image
                src="/images/logo-dpd.png"
                alt="Logo Resmi DPD RI"
                width={36}
                height={36}
                className="w-full h-full object-contain"
                priority
              />
            </div>
            <div className="leading-tight min-w-0">
              <div
                className={`text-[13.5px] sm:text-sm font-extrabold tracking-[-0.015em] truncate transition-colors duration-200 ${
                  isTransparent
                    ? 'text-white [text-shadow:0_1px_6px_rgba(0,0,0,0.45)]'
                    : 'text-navy'
                }`}
              >
                DPD RI Papua Barat Daya
              </div>
              <div
                className={`text-[10.5px] sm:text-[11px] font-medium truncate transition-colors duration-200 ${
                  isTransparent
                    ? 'text-white/85 [text-shadow:0_1px_4px_rgba(0,0,0,0.45)]'
                    : 'text-ink-muted'
                }`}
              >
                Informasi Kelembagaan &amp; Layanan Aspirasi
              </div>
            </div>
          </Link>

          {/* Desktop Navigation — Stable GPU ScaleX Underline */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Navigasi Utama">
            {NAV_LINKS.map((item) => {
              const active = isHome
                ? activeSection === item.id
                : pathname.startsWith(`/${item.id}`);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={(e) => handleSectionClick(e, item.id)}
                  className={`relative px-3.5 py-1.5 text-[13px] font-semibold transition-colors duration-200 ${
                    isTransparent
                      ? active
                        ? 'text-white [text-shadow:0_1px_6px_rgba(0,0,0,0.5)]'
                        : 'text-white/85 hover:text-white [text-shadow:0_1px_5px_rgba(0,0,0,0.45)]'
                      : active
                      ? 'text-navy'
                      : 'text-ink-secondary hover:text-navy'
                  }`}
                >
                  {item.label}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute bottom-0 left-3.5 right-3.5 h-[2px] origin-center transition-[transform,opacity] duration-200 ${
                      isTransparent ? 'bg-[#E6CAA8]' : 'bg-gold'
                    } ${active ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'}`}
                  />
                </Link>
              );
            })}
          </nav>

          {/* Actions — Only Primary CTA Button Has Solid Color */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={openAspirationModal}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 bg-navy hover:bg-navy-light text-white text-[12.5px] font-semibold rounded-lg shadow-sm transition-colors duration-200 group"
            >
              <span>Sampaikan Aspirasi</span>
              <ArrowUpRight
                className="w-3.5 h-3.5 text-[#E6CAA8] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                strokeWidth={1.75}
              />
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className={`lg:hidden p-2.5 rounded-lg transition-colors ${
                isTransparent
                  ? 'text-white hover:bg-white/10'
                  : 'border border-surface-border text-ink hover:bg-surface-muted'
              }`}
              aria-label={mobileOpen ? 'Tutup menu' : 'Buka menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? (
                <X className="w-5 h-5" strokeWidth={1.5} />
              ) : (
                <Menu className="w-5 h-5" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-surface-border bg-white shadow-elevated">
          <div className="px-4 py-4 space-y-1">
            {NAV_LINKS.map((item) => {
              const active = isHome
                ? activeSection === item.id
                : pathname.startsWith(`/${item.id}`);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={(e) => handleSectionClick(e, item.id)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                    active
                      ? 'bg-navy-subtle text-navy'
                      : 'text-ink-secondary hover:bg-surface-muted hover:text-navy'
                  }`}
                >
                  <span>{item.label}</span>
                  {active && <span className="w-4 h-[2px] bg-gold" />}
                </Link>
              );
            })}
            <div className="pt-3 mt-3 border-t border-surface-border flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openAspirationModal();
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 bg-navy text-white text-sm font-semibold rounded-xl"
              >
                <span>Sampaikan Aspirasi</span>
                <ArrowUpRight className="w-4 h-4 text-[#E6CAA8]" strokeWidth={1.75} />
              </button>
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-ink-muted hover:text-navy"
              >
                <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Masuk Portal Staf / Admin</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
