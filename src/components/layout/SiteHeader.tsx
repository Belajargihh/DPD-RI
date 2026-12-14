'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Menu, X, ShieldCheck } from 'lucide-react';
import { SocialLinks } from '@/components/ui/SocialLinks';
import { scrollToSection } from '@/lib/scroll';

const NAV_LINKS = [
  { id: 'beranda', href: '/#beranda', label: 'Beranda' },
  { id: 'profil', href: '/#profil', label: 'Profil Kantor' },
  { id: 'senator', href: '/#senator', label: 'Senator PBD' },
  { id: 'berita', href: '/#berita', label: 'Berita & Galeri' },
] as const;

const TRACKED_SECTIONS = ['beranda', 'profil', 'senator', 'berita'] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('beranda');
  const scrollLockUntilRef = useRef(0);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  const isHome = pathname === '/';
  const isStandaloneRoute =
    pathname.startsWith('/admin') ||
    pathname.startsWith('/cek-inventaris') ||
    pathname.startsWith('/cek-kebersihan') ||
    pathname.startsWith('/tv');

  useEffect(() => {
    if (isStandaloneRoute) return;

    let rafId = 0;

    const updateScrollState = () => {
      rafId = 0;
      const y = window.scrollY;
      setScrolled(y > 60);

      if (!isHome) return;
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
  }, [isHome, isStandaloneRoute]);

  useEffect(() => {
    if (!isHome || isStandaloneRoute) return;
    const hash = window.location.hash.replace('#', '');
    if (hash && TRACKED_SECTIONS.includes(hash as (typeof TRACKED_SECTIONS)[number])) {
      scrollLockUntilRef.current = performance.now() + 750;
      setActiveSection(hash);
      const timer = window.setTimeout(() => {
        scrollToSection(hash);
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, [isHome, isStandaloneRoute]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  if (isStandaloneRoute) return null;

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
          : 'bg-white/95 backdrop-blur-md border-b border-surface-border shadow-card'
      }`}
    >
      {/* Slim Official Republic Bar */}
      <div
        className={`text-[11px] transition-colors duration-200 ${
          isTransparent
            ? 'bg-transparent text-white/95 border-b border-white/15 [text-shadow:0_1px_4px_rgba(9,38,48,0.65)]'
            : 'bg-navy-dark text-stone-200 border-b border-white/10'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-4 h-[2px] bg-gold shrink-0" aria-hidden="true" />
            <span className="font-medium text-white truncate">
              Portal Resmi Kantor Perwakilan DPD RI Provinsi Papua Barat Daya
            </span>
          </div>
          <div className="hidden md:flex items-center gap-4 shrink-0">
            <SocialLinks compact />
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="h-16 flex items-center justify-between gap-4">
          {/* Brand Identity */}
          <Link
            href="/#beranda"
            onClick={(e) => handleSectionClick(e, 'beranda')}
            className="flex items-center gap-2.5 min-w-0 group rounded-md"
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
                className={`font-serif text-[15px] sm:text-base font-semibold tracking-[-0.01em] truncate transition-colors duration-200 ${
                  isTransparent ? 'text-white' : 'text-navy'
                }`}
              >
                DPD RI Papua Barat Daya
              </div>
              <div
                className={`text-[11px] font-medium truncate transition-colors duration-200 ${
                  isTransparent ? 'text-white/90' : 'text-ink-muted'
                }`}
              >
                Kantor Perwakilan Kota Sorong
              </div>
            </div>
          </Link>

          {/* Desktop Navigation */}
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
                  aria-current={active ? 'page' : undefined}
                  className={`relative px-3.5 py-2.5 text-[13.5px] font-semibold transition-colors duration-200 rounded-md ${
                    isTransparent
                      ? active
                        ? 'text-white'
                        : 'text-white/85 hover:text-white'
                      : active
                      ? 'text-navy'
                      : 'text-ink-secondary hover:text-navy'
                  }`}
                >
                  {item.label}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute bottom-1 left-3.5 right-3.5 h-[2px] origin-center transition-[transform,opacity] duration-200 ${
                      isTransparent ? 'bg-gold-warm' : 'bg-gold'
                    } ${active ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'}`}
                  />
                </Link>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-2 min-h-[44px] px-4 py-2 bg-navy hover:bg-navy-light active:bg-navy-dark text-white text-xs font-semibold rounded-lg transition-colors duration-200 whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4 text-gold-warm shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Portal Staf</span>
            </Link>

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className={`lg:hidden inline-flex items-center gap-1.5 min-h-[44px] px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                isTransparent
                  ? 'text-white border border-white/30 hover:bg-white/15'
                  : 'border border-surface-border text-navy hover:bg-surface-muted'
              }`}
              aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
            >
              {mobileOpen ? (
                <X className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Menu className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span>{mobileOpen ? 'Tutup' : 'Menu'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="lg:hidden border-t border-surface-border bg-white shadow-elevated"
        >
          <nav className="px-4 py-4 space-y-1" aria-label="Navigasi Seluler">
            {NAV_LINKS.map((item) => {
              const active = isHome
                ? activeSection === item.id
                : pathname.startsWith(`/${item.id}`);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={(e) => handleSectionClick(e, item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center justify-between min-h-[44px] px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-navy-subtle text-navy border-l-2 border-gold'
                      : 'text-ink-secondary hover:bg-surface-muted hover:text-navy'
                  }`}
                >
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <div className="pt-3 mt-3 border-t border-surface-border">
              <Link
                href="/admin"
                onClick={() => setMobileOpen(false)}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-3 bg-navy hover:bg-navy-light text-white text-sm font-semibold rounded-lg transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-gold-warm" strokeWidth={1.75} aria-hidden="true" />
                <span>Masuk Portal Staf</span>
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
