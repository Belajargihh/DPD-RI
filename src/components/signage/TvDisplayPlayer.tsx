'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Maximize2,
  Minimize2,
  CheckSquare,
  Clock,
  Newspaper,
  QrCode,
  Megaphone,
} from 'lucide-react';
import { createSupabaseBrowserClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type { SignageItem, SignagePublicPayload } from '@/types/portal';

const POLL_INTERVAL_MS = 5_000;
const CURSOR_HIDE_MS = 3_000;

const STANDBY_SLIDES = [
  { prefix: 'Kantor DPD RI Provinsi ', accent: 'Papua Barat Daya' },
  { prefix: 'Dewan Perwakilan Daerah ', accent: 'Republik Indonesia' },
];

function formatWitClock(now: Date): { time: string; date: string } {
  const time = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jayapura',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(now);

  const date = new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jayapura',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);

  return { time, date };
}

function formatShortDate(dateStr: string | null): string {
  if (!dateStr) return 'Terbaru';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return 'Terbaru';
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function TvDisplayPlayer({ initialData }: { initialData: SignagePublicPayload }) {
  const [items, setItems] = useState<SignageItem[]>(initialData.items);
  const [settings, setSettings] = useState(initialData.settings);
  const [todayPiket, setTodayPiket] = useState(initialData.todayPiket);
  const [latestPosts, setLatestPosts] = useState(initialData.latestPosts ?? []);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [playNonce, setPlayNonce] = useState(0);
  const [consecutiveErrors, setConsecutiveErrors] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [controlsVisible, setControlsVisible] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [portraitMap, setPortraitMap] = useState<Record<string, boolean>>({});
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [clock, setClock] = useState<{ time: string; date: string }>(() =>
    formatWitClock(new Date())
  );
  const [standbySlideIdx, setStandbySlideIdx] = useState(0);
  const [typedCount, setTypedCount] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cursorTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const lastCommandSeqRef = useRef<number>(initialData.settings.commandSeq || 0);

  const itemsRef = useRef<SignageItem[]>(items);
  const currentIndexRef = useRef<number>(currentIndex);
  const currentItemIdRef = useRef<string | null>(
    items.length > 0 ? items[0].id : null
  );

  itemsRef.current = items;
  currentIndexRef.current = currentIndex;

  const currentItem = items.length > 0 ? items[currentIndex % items.length] : null;
  currentItemIdRef.current = currentItem ? currentItem.id : null;

  const isStandby = !currentItem || (items.length > 0 && consecutiveErrors >= items.length);

  // Generate QR code once on client pointing to portal root
  useEffect(() => {
    let active = true;
    const portalUrl =
      typeof window !== 'undefined' ? window.location.origin : 'https://dpd-ri-pbd.vercel.app';
    QRCode.toDataURL(portalUrl, {
      width: 180,
      margin: 1,
      color: { dark: '#0B1528', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        // Ignore QR generation errors
      });
    return () => {
      active = false;
    };
  }, []);

  // Real-time WIT clock (1s tick)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setClock(formatWitClock(new Date()));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Track browser fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Auto-hide cursor & fullscreen button after 3s idle
  const revealControlsTemporarily = useCallback(() => {
    setControlsVisible(true);
    if (cursorTimerRef.current !== null) {
      window.clearTimeout(cursorTimerRef.current);
    }
    cursorTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
    }, CURSOR_HIDE_MS);
  }, []);

  useEffect(() => {
    return () => {
      if (cursorTimerRef.current !== null) {
        window.clearTimeout(cursorTimerRef.current);
      }
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
    };
  }, []);

  // Typewriter typography animation for Standby Screen
  useEffect(() => {
    if (!isStandby) return;

    let slideIdx = 0;
    let count = 0;
    let phase: 'typing' | 'pausing' | 'erasing' = 'typing';
    let timerId = 0;

    setStandbySlideIdx(0);
    setTypedCount(0);

    const runStep = () => {
      const slide = STANDBY_SLIDES[slideIdx];
      const fullLen = slide.prefix.length + slide.accent.length;

      if (phase === 'typing') {
        count += 1;
        setTypedCount(count);
        if (count < fullLen) {
          const ch = (slide.prefix + slide.accent)[count - 1];
          timerId = window.setTimeout(runStep, ch === ' ' ? 45 : 32);
        } else {
          phase = 'pausing';
          timerId = window.setTimeout(() => {
            phase = 'erasing';
            runStep();
          }, 4200);
        }
      } else if (phase === 'erasing') {
        count -= 1;
        setTypedCount(count);
        if (count > 0) {
          timerId = window.setTimeout(runStep, 18);
        } else {
          slideIdx = (slideIdx + 1) % STANDBY_SLIDES.length;
          setStandbySlideIdx(slideIdx);
          phase = 'typing';
          timerId = window.setTimeout(runStep, 360);
        }
      }
    };

    const startTimer = window.setTimeout(runStep, 200);
    return () => {
      window.clearTimeout(startTimer);
      window.clearTimeout(timerId);
    };
  }, [isStandby]);

  const fadeTo = useCallback((fn: () => void) => {
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
    }
    setIsVisible(false);
    fadeTimerRef.current = window.setTimeout(() => {
      fn();
      setIsVisible(true);
    }, 180);
  }, []);

  // Advance cleanly to next playlist item (increments playNonce if 1-item loop)
  const advanceNext = useCallback(
    (overrideList?: SignageItem[]) => {
      const list = overrideList ?? itemsRef.current;
      fadeTo(() => {
        if (list.length === 0) {
          setCurrentIndex(0);
          return;
        }
        const nextIdx = (currentIndexRef.current + 1) % list.length;
        setCurrentIndex(nextIdx);
        if (list.length === 1) {
          setPlayNonce((n) => n + 1);
        }
      });
    },
    [fadeTo]
  );

  const handleMediaError = useCallback(() => {
    setConsecutiveErrors((prev) => prev + 1);
    advanceNext();
  }, [advanceNext]);

  // If all items failed, retry automatically after 15 seconds
  useEffect(() => {
    if (!isStandby || items.length === 0) return;
    const retryTimer = window.setTimeout(() => {
      setConsecutiveErrors(0);
      setCurrentIndex(0);
      setPlayNonce((n) => n + 1);
    }, 15_000);
    return () => window.clearTimeout(retryTimer);
  }, [isStandby, items.length]);

  // If current item is 'news' and there are no published posts, auto-skip if other items exist
  useEffect(() => {
    if (isStandby || !currentItem) return;
    if (currentItem.type === 'news' && latestPosts.length === 0 && items.length > 1) {
      const t = window.setTimeout(() => advanceNext(), 250);
      return () => window.clearTimeout(t);
    }
  }, [currentItem, isStandby, latestPosts.length, items.length, advanceNext]);

  // Timer for non-video items (image, embed, banner, news)
  useEffect(() => {
    if (isStandby || !currentItem) return;
    if (currentItem.type === 'video') return;

    const ms = Math.max(3, currentItem.durationSeconds || 10) * 1000;
    const timer = window.setTimeout(() => {
      setConsecutiveErrors(0);
      advanceNext();
    }, ms);
    return () => window.clearTimeout(timer);
  }, [currentItem, currentIndex, playNonce, isStandby, advanceNext]);

  // Explicit video memory cleanup on unmount/item switch (prevents Smart TV RAM leaks)
  useEffect(() => {
    const vid = videoRef.current;
    return () => {
      if (vid) {
        try {
          vid.pause();
          vid.removeAttribute('src');
          vid.load();
        } catch {
          // ignore cleanup errors on older TV browsers
        }
      }
    };
  }, [currentItem?.id, currentItem?.mediaUrl, playNonce]);

  // Immediate reconciliation of synced payload (Instant Sync + Auto-Skip + Remote Control)
  const applySyncedData = useCallback(
    (data: SignagePublicPayload) => {
      setSettings(data.settings);
      setTodayPiket(data.todayPiket);
      setLatestPosts(data.latestPosts ?? []);

      // 1. Handle remote commands from Admin Control Room
      if ((data.settings.commandSeq || 0) > lastCommandSeqRef.current) {
        lastCommandSeqRef.current = data.settings.commandSeq;

        if (data.settings.commandAction === 'reload') {
          window.location.reload();
          return;
        }

        if (data.settings.commandAction === 'play_item' && data.settings.activeItemId) {
          const targetIdx = data.items.findIndex((i) => i.id === data.settings.activeItemId);
          if (targetIdx !== -1) {
            setItems(data.items);
            setConsecutiveErrors(0);
            fadeTo(() => {
              setCurrentIndex(targetIdx);
              setPlayNonce((n) => n + 1);
            });
            return;
          }
        }

        if (data.settings.commandAction === 'next') {
          setItems(data.items);
          setConsecutiveErrors(0);
          advanceNext(data.items);
          return;
        }
      }

      // 2. Reconcile playlist items immediately
      const prevItems = itemsRef.current;
      if (data.items.length === 0) {
        setItems([]);
        setCurrentIndex(0);
        return;
      }

      if (prevItems.length === 0) {
        setItems(data.items);
        setCurrentIndex(0);
        setConsecutiveErrors(0);
        return;
      }

      const activeId = currentItemIdRef.current;
      const foundIdx = activeId ? data.items.findIndex((i) => i.id === activeId) : -1;

      if (foundIdx === -1) {
        // Currently playing item was disabled or deleted -> auto-skip immediately!
        setItems(data.items);
        setConsecutiveErrors(0);
        fadeTo(() => {
          setCurrentIndex(currentIndexRef.current % data.items.length);
        });
      } else {
        // Keep playing item uninterrupted; only update list & its new index
        setItems(data.items);
        if (foundIdx !== currentIndexRef.current) {
          setCurrentIndex(foundIdx);
        }
      }
    },
    [advanceNext, fadeTo]
  );

  // Background fetch + Supabase Realtime (<1s) + 5s fallback polling
  useEffect(() => {
    let active = true;
    let debounceTimer: number | null = null;

    async function syncSignage() {
      try {
        const res = await fetch('/api/signage/public', { cache: 'no-store' });
        if (!res.ok || !active) return;
        const json = await res.json();
        const data = json.data as SignagePublicPayload | undefined;
        if (!data || !active) return;
        applySyncedData(data);
      } catch {
        // Silent retry on next tick
      }
    }

    function scheduleSync() {
      if (debounceTimer !== null) {
        window.clearTimeout(debounceTimer);
      }
      debounceTimer = window.setTimeout(() => {
        if (active) syncSignage();
      }, 150);
    }

    let channel: ReturnType<NonNullable<ReturnType<typeof createSupabaseBrowserClient>>['channel']> | null =
      null;
    const supabase = isSupabaseConfigured() ? createSupabaseBrowserClient() : null;

    if (supabase) {
      channel = supabase
        .channel('tv-signage-realtime')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'signage_items' },
          scheduleSync
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'signage_settings' },
          scheduleSync
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'cleaning_check_reports' },
          scheduleSync
        )
        .subscribe((status) => {
          if (active) {
            setRealtimeConnected(status === 'SUBSCRIBED');
          }
        });
    }

    const interval = window.setInterval(syncSignage, POLL_INTERVAL_MS);

    return () => {
      active = false;
      if (debounceTimer !== null) window.clearTimeout(debounceTimer);
      window.clearInterval(interval);
      if (channel && supabase) {
        supabase.removeChannel(channel);
      }
    };
  }, [applySyncedData]);

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore if TV browser restricts programmatic fullscreen
    }
  }

  const runningItems = useMemo(() => {
    if (!settings.runningText) return [];
    return settings.runningText
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);
  }, [settings.runningText]);

  const hasRunningText = runningItems.length > 0;
  const marqueeDurationSec = Math.max(
    18,
    Math.min(70, Math.round((settings.runningText?.length || 60) * 0.28))
  );

  const activeSlide = STANDBY_SLIDES[standbySlideIdx] ?? STANDBY_SLIDES[0];
  const typedPrefix = activeSlide.prefix.slice(
    0,
    Math.min(typedCount, activeSlide.prefix.length)
  );
  const typedAccent =
    typedCount > activeSlide.prefix.length
      ? activeSlide.accent.slice(0, typedCount - activeSlide.prefix.length)
      : '';

  const isPortraitContent = Boolean(
    currentItem &&
      ((currentItem.type === 'embed' && currentItem.mediaUrl.includes('/explainer/senators/')) ||
        (currentItem.type === 'image' && portraitMap[currentItem.id]))
  );

  const showSplitSidebar =
    isPortraitContent && (settings.showNewsSidebar || settings.showPiketWidget);

  return (
    <div
      onMouseMove={revealControlsTemporarily}
      onClick={revealControlsTemporarily}
      onTouchStart={revealControlsTemporarily}
      className={`fixed inset-0 w-screen h-screen overflow-hidden bg-[#060C18] text-white select-none flex flex-col ${
        controlsVisible ? 'cursor-default' : 'cursor-none'
      }`}
    >
      {/* Top Institutional Header Bar */}
      {settings.showHeaderBar && !isStandby && (
        <header className="h-14 shrink-0 bg-[#091529] border-b border-[#C8A46B]/45 px-5 flex items-center justify-between gap-4 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-white p-1 flex items-center justify-center shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-dpd.png"
                alt="Logo DPD RI"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-extrabold tracking-wide text-white truncate">
                KANTOR PERWAKILAN DPD RI
              </div>
              <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] text-[#E6CAA8] truncate">
                Provinsi Papua Barat Daya
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {currentItem && (
              <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 max-w-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                <span className="text-[11px] font-semibold text-white/85 truncate">
                  {currentItem.title}
                </span>
              </div>
            )}

            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
                {realtimeConnected ? 'LIVE' : 'SYNC'}
              </span>
            </div>

            <div className="text-right leading-tight">
              <div className="text-lg sm:text-xl font-extrabold tabular-nums text-[#E6CAA8]">
                {clock.time}{' '}
                <span className="text-[11px] font-bold text-white/75">WIT</span>
              </div>
              <div className="text-[10px] text-white/70 hidden sm:block">{clock.date}</div>
            </div>
          </div>
        </header>
      )}

      {/* Main Stage (fills exact area between header bar and running text) */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <div
          className={`w-full h-full transition-opacity duration-200 ${
            isVisible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {isStandby ? (
            <div className="relative w-full h-full flex flex-col items-center justify-center bg-[#092630] px-10 text-center overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero-pbd-senayan-v2.jpg"
                alt="Lanskap Papua Barat Daya dan Gedung Nusantara DPD RI"
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(9, 28, 42, 0.72) 0%, rgba(9, 28, 42, 0.58) 50%, rgba(9, 28, 42, 0.84) 100%)',
                }}
              />

              <div className="relative z-10 flex flex-col items-center max-w-5xl pb-4">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-white p-3.5 flex items-center justify-center shadow-2xl mb-7 signage-fade-up">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/logo-dpd.png"
                    alt="Logo DPD RI"
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="inline-flex items-center gap-3 text-xs sm:text-sm font-bold uppercase tracking-[0.26em] text-[#F3D7B4] [text-shadow:0_2px_10px_rgba(0,0,0,0.65)] mb-4 signage-fade-up">
                  <span className="w-8 h-[2px] bg-[#D9B182]" />
                  <span>Kantor Perwakilan Provinsi Papua Barat Daya</span>
                  <span className="w-8 h-[2px] bg-[#D9B182]" />
                </div>

                <h1
                  aria-label={activeSlide.prefix + activeSlide.accent}
                  className="relative text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.12] [text-shadow:0_4px_24px_rgba(0,0,0,0.55)] min-h-[2.4em] flex items-center justify-center"
                >
                  <span>
                    {typedPrefix}
                    <span className="text-[#F3D7B4]">{typedAccent}</span>
                    <span className="inline-block w-[4px] h-[0.86em] bg-[#F3D7B4] align-[-0.08em] ml-1.5 rounded-sm signage-caret" />
                  </span>
                </h1>

                <div className="mt-8 text-6xl sm:text-7xl font-extrabold tabular-nums text-[#F3D7B4] tracking-tight [text-shadow:0_4px_20px_rgba(0,0,0,0.55)]">
                  {clock.time}{' '}
                  <span className="text-2xl font-bold text-white/85 align-middle">WIT</span>
                </div>
                <div className="mt-2 text-lg sm:text-xl font-semibold text-white/95 [text-shadow:0_2px_12px_rgba(0,0,0,0.6)]">
                  {clock.date}
                </div>

                <p className="mt-6 text-sm sm:text-base font-medium text-white/85 max-w-2xl [text-shadow:0_2px_10px_rgba(0,0,0,0.65)] signage-fade-up">
                  Selamat Datang di Ruang Tamu Kantor Perwakilan DPD RI Provinsi Papua Barat Daya.
                </p>
              </div>
            </div>
          ) : currentItem.type === 'banner' ? (
            /* BUILT-IN VIP WELCOME / ANNOUNCEMENT BANNER SLIDE */
            <div className="relative w-full h-full flex flex-col items-center justify-center px-10 text-center overflow-hidden bg-[#091C2A]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero-pbd-senayan-v2.jpg"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(135deg, rgba(9, 21, 41, 0.86) 0%, rgba(19, 34, 65, 0.72) 50%, rgba(9, 21, 41, 0.88) 100%)',
                }}
              />

              <div className="relative z-10 max-w-5xl mx-auto flex flex-col items-center signage-fade-up">
                <div className="w-20 h-20 rounded-2xl bg-white p-2.5 shadow-2xl mb-6 flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/logo-dpd.png"
                    alt="Logo DPD RI"
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#C8A46B] text-[#0B1528] text-xs sm:text-sm font-extrabold uppercase tracking-[0.2em] shadow-lg mb-6">
                  <Megaphone className="w-4 h-4" />
                  <span>{currentItem.badgeText || 'PENGUMUMAN RESMI'}</span>
                </div>

                <h1 className="text-4xl sm:text-5xl xl:text-6xl font-extrabold text-white tracking-tight leading-[1.14] [text-shadow:0_4px_24px_rgba(0,0,0,0.5)]">
                  {currentItem.title}
                </h1>

                <div className="w-28 h-1 rounded-full bg-[#C8A46B] my-6" />

                {currentItem.subtitle && (
                  <p className="text-lg sm:text-2xl font-medium text-[#F3E5D0] max-w-3xl leading-relaxed [text-shadow:0_2px_12px_rgba(0,0,0,0.55)]">
                    {currentItem.subtitle}
                  </p>
                )}
              </div>
            </div>
          ) : currentItem.type === 'news' ? (
            /* BUILT-IN LATEST NEWS BROADCAST SLIDE */
            <div className="relative w-full h-full bg-[#081426] p-6 xl:p-8 flex flex-col overflow-hidden">
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#C8A46B]/30 shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#C8A46B] text-[#0B1528] flex items-center justify-center">
                    <Newspaper className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#E6CAA8]">
                      Portal Informasi Kelembagaan
                    </div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-white">
                      KABAR &amp; KEGIATAN TERBARU DPD RI PAPUA BARAT DAYA
                    </h2>
                  </div>
                </div>
                <div className="hidden md:block text-xs font-semibold text-white/70">
                  Update Otomatis dari CMS Berita
                </div>
              </div>

              {latestPosts.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-white/70 text-lg">
                  Belum ada berita yang diterbitkan.
                </div>
              ) : (
                <div className="flex-1 min-h-0 grid grid-cols-12 gap-6 pt-5">
                  {/* Left 7 Cols: Featured Headline */}
                  <div className="col-span-12 lg:col-span-7 flex flex-col bg-[#0E1E38] border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
                    <div className="relative flex-1 min-h-0 bg-black/40">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={latestPosts[0].thumbnailUrl}
                        alt={latestPosts[0].title}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-4 left-4 px-3.5 py-1.5 rounded-full bg-[#C8A46B] text-[#0B1528] text-xs font-extrabold uppercase tracking-wider">
                        {latestPosts[0].category}
                      </div>
                    </div>
                    <div className="p-6 shrink-0 space-y-2.5">
                      <div className="text-xs font-semibold text-[#E6CAA8]">
                        {formatShortDate(latestPosts[0].publishedAt)}
                      </div>
                      <h3 className="text-2xl xl:text-3xl font-extrabold text-white leading-snug line-clamp-2">
                        {latestPosts[0].title}
                      </h3>
                      <p className="text-sm text-white/80 line-clamp-2 leading-relaxed">
                        {latestPosts[0].excerpt}
                      </p>
                    </div>
                  </div>

                  {/* Right 5 Cols: Next 3 Posts + QR Portal Card */}
                  <div className="col-span-12 lg:col-span-5 flex flex-col justify-between gap-3.5 min-h-0">
                    <div className="space-y-3 overflow-hidden">
                      {latestPosts.slice(1, 4).map((post) => (
                        <div
                          key={post.id}
                          className="flex items-center gap-3.5 p-3 rounded-2xl bg-[#0E1E38] border border-white/10"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={post.thumbnailUrl}
                            alt={post.title}
                            className="w-24 h-16 rounded-xl object-cover shrink-0 bg-black/30"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 text-[10.5px] font-bold text-[#E6CAA8] uppercase tracking-wider">
                              <span>{post.category}</span>
                              <span>•</span>
                              <span className="text-white/60">
                                {formatShortDate(post.publishedAt)}
                              </span>
                            </div>
                            <div className="text-sm font-bold text-white line-clamp-2 mt-0.5 leading-snug">
                              {post.title}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {qrDataUrl && (
                      <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-[#102442] border border-[#C8A46B]/40 shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={qrDataUrl}
                          alt="QR Portal DPD RI PBD"
                          className="w-16 h-16 rounded-lg bg-white p-1 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold uppercase tracking-wider text-[#E6CAA8]">
                            Baca Selengkapnya di HP
                          </div>
                          <div className="text-xs text-white/85 mt-0.5 leading-snug">
                            Scan QR untuk membuka Portal Berita &amp; Layanan Aspirasi DPD RI Papua Barat Daya.
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* VIDEO / IMAGE / EMBED STAGE (with Smart Split-Screen for Portrait) */
            <div className="relative w-full h-full overflow-hidden">
              {/* Blurred Landing Page Hero Background */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero-pbd-senayan-v2.jpg"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center scale-110 pointer-events-none"
                style={{ filter: 'blur(14px)' }}
              />
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: 'rgba(9, 28, 42, 0.40)' }}
              />

              {showSplitSidebar ? (
                /* SMART SPLIT-SCREEN FOR PORTRAIT (9:16 SENATORS & PORTRAIT POSTERS) */
                <div className="relative z-10 max-w-[1600px] mx-auto w-full h-full px-5 py-4 flex items-center justify-center gap-6">
                  <div className="relative h-full aspect-[9/16] max-w-full rounded-2xl overflow-hidden border border-[#C8A46B]/45 shadow-2xl bg-black/30">
                    {currentItem.type === 'image' ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={`${currentItem.id}-${currentItem.mediaUrl}-${playNonce}`}
                        src={currentItem.mediaUrl}
                        alt={currentItem.title}
                        onLoad={(e) => {
                          setConsecutiveErrors(0);
                          const isPort =
                            e.currentTarget.naturalHeight > e.currentTarget.naturalWidth;
                          setPortraitMap((prev) =>
                            prev[currentItem.id] === isPort
                              ? prev
                              : { ...prev, [currentItem.id]: isPort }
                          );
                        }}
                        onError={handleMediaError}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <iframe
                        key={`${currentItem.id}-${currentItem.mediaUrl}-${playNonce}`}
                        src={currentItem.mediaUrl}
                        title={currentItem.title}
                        allow="autoplay; fullscreen"
                        className="w-full h-full border-0 bg-transparent"
                      />
                    )}
                  </div>

                  {/* Right Pro Info Sidebar */}
                  <aside className="hidden md:flex w-[340px] xl:w-[410px] h-full flex-col justify-between gap-3.5 shrink-0">
                    {settings.showNewsSidebar && latestPosts.length > 0 && (
                      <div className="rounded-2xl bg-[#0B1528]/92 border border-[#C8A46B]/35 p-4 space-y-3 overflow-hidden flex-1 min-h-0 flex flex-col">
                        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#E6CAA8] shrink-0">
                          <Newspaper className="w-4 h-4" />
                          <span>Berita &amp; Kegiatan Terbaru</span>
                        </div>
                        <div className="space-y-2.5 overflow-hidden">
                          {latestPosts.slice(0, 3).map((post) => (
                            <div
                              key={post.id}
                              className="flex items-center gap-3 p-2.5 rounded-xl bg-white/5 border border-white/10"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={post.thumbnailUrl}
                                alt={post.title}
                                className="w-16 h-12 rounded-lg object-cover shrink-0 bg-black/30"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-[#E6CAA8]">
                                  {post.category}
                                </div>
                                <div className="text-xs font-bold text-white line-clamp-2 leading-snug mt-0.5">
                                  {post.title}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {settings.showPiketWidget && (
                      <div className="rounded-2xl bg-[#0B1528]/92 border border-[#C8A46B]/35 p-4 shrink-0">
                        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#E6CAA8]">
                          <CheckSquare className="w-4 h-4" aria-hidden="true" />
                          <span>Petugas Piket Hari Ini</span>
                        </div>
                        {todayPiket.length > 0 ? (
                          <ul className="mt-2.5 space-y-1.5">
                            {todayPiket.slice(0, 3).map((p, idx) => (
                              <li
                                key={`${p.officerName}-${p.shift}-${idx}`}
                                className="flex items-center justify-between gap-2 text-xs"
                              >
                                <span className="font-bold text-white truncate">
                                  {p.officerName}
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-emerald-600/30 border border-emerald-400/40 text-emerald-200 text-[10px] font-bold shrink-0">
                                  Shift {p.shift}
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-1.5 text-xs text-white/65">
                            Belum ada laporan piket masuk hari ini.
                          </p>
                        )}
                      </div>
                    )}

                    {qrDataUrl && (
                      <div className="rounded-2xl bg-[#0B1528]/92 border border-[#C8A46B]/35 p-3.5 flex items-center gap-3.5 shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={qrDataUrl}
                          alt="QR Portal DPD RI PBD"
                          className="w-14 h-14 rounded-lg bg-white p-1 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#E6CAA8]">
                            <QrCode className="w-3.5 h-3.5" />
                            <span>Portal Resmi DPD RI PBD</span>
                          </div>
                          <p className="text-[11px] text-white/80 mt-0.5 leading-snug">
                            Scan QR untuk informasi senator &amp; kirim aspirasi masyarakat.
                          </p>
                        </div>
                      </div>
                    )}
                  </aside>
                </div>
              ) : (
                /* FULLSCREEN CINEMA MODE FOR LANDSCAPE VIDEO / IMAGE / 16:9 EMBED */
                <>
                  {currentItem.type === 'video' ? (
                    <video
                      key={`${currentItem.id}-${currentItem.mediaUrl}-${playNonce}`}
                      ref={videoRef}
                      src={currentItem.mediaUrl}
                      autoPlay
                      muted
                      playsInline
                      preload="auto"
                      onPlaying={() => setConsecutiveErrors(0)}
                      onEnded={() => advanceNext()}
                      onError={handleMediaError}
                      className="relative z-10 w-full h-full object-contain bg-transparent"
                    />
                  ) : currentItem.type === 'image' ? (
                    <div className="relative z-10 w-full h-full flex items-center justify-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        key={`${currentItem.id}-${currentItem.mediaUrl}-${playNonce}`}
                        src={currentItem.mediaUrl}
                        alt={currentItem.title}
                        onLoad={(e) => {
                          setConsecutiveErrors(0);
                          const isPort =
                            e.currentTarget.naturalHeight > e.currentTarget.naturalWidth;
                          setPortraitMap((prev) =>
                            prev[currentItem.id] === isPort
                              ? prev
                              : { ...prev, [currentItem.id]: isPort }
                          );
                        }}
                        onError={handleMediaError}
                        className="max-w-full max-h-full object-contain shadow-2xl"
                      />
                    </div>
                  ) : (
                    <iframe
                      key={`${currentItem.id}-${currentItem.mediaUrl}-${playNonce}`}
                      src={currentItem.mediaUrl}
                      title={currentItem.title}
                      allow="autoplay; fullscreen"
                      className="relative z-10 w-full h-full border-0 bg-transparent"
                    />
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Corner Piket Widget for Landscape/Fullscreen Items */}
        {settings.showPiketWidget && !isStandby && !showSplitSidebar && (
          <div className="fixed top-[72px] right-5 z-20 w-68 rounded-2xl bg-[#0B1528]/90 border border-[#C8A46B]/45 px-4 py-3 shadow-lg pointer-events-none">
            {!settings.showHeaderBar && (
              <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-white/15">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#E6CAA8]">
                  <Clock className="w-3.5 h-3.5" />
                  <span>WIT</span>
                </div>
                <div className="text-base font-extrabold tabular-nums text-white leading-none">
                  {clock.time}
                </div>
              </div>
            )}
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#E6CAA8]">
              <CheckSquare className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Petugas Piket Hari Ini</span>
            </div>
            {todayPiket.length > 0 ? (
              <ul className="mt-1.5 space-y-1">
                {todayPiket.slice(0, 3).map((p, idx) => (
                  <li
                    key={`${p.officerName}-${p.shift}-${idx}`}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-bold text-white truncate">{p.officerName}</span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-600/30 border border-emerald-400/40 text-emerald-200 text-[10px] font-bold shrink-0">
                      Shift {p.shift}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-[11px] text-white/65">
                Belum ada laporan piket hari ini.
              </p>
            )}
          </div>
        )}

        {/* Timed Slide Gold Progress Bar */}
        {!isStandby && currentItem && currentItem.type !== 'video' && (
          <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/10 z-20 pointer-events-none">
            <div
              key={`prog-${currentItem.id}-${currentIndex}-${playNonce}`}
              className="h-full bg-[#C8A46B]"
              style={{
                animation: `signage-progress ${Math.max(
                  3,
                  currentItem.durationSeconds || 10
                )}s linear forwards`,
              }}
            />
          </div>
        )}
      </div>

      {/* Subtle Fullscreen Toggle Button (only shown on click/mouse move) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          toggleFullscreen();
        }}
        className={`fixed bottom-16 left-5 z-30 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0B1528]/90 hover:bg-[#132241] border border-white/25 text-xs font-bold text-white transition-opacity duration-200 ${
          controlsVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        <span>{isFullscreen ? 'Keluar Fullscreen' : 'Fullscreen'}</span>
      </button>

      {/* Bottom Multi-Announcement Running Text Bar */}
      {hasRunningText && (
        <footer className="h-14 shrink-0 z-20 bg-[#0E1B33] border-t-2 border-[#C8A46B] flex items-center overflow-hidden">
          <div className="px-4 h-full bg-[#C8A46B] text-[#0B1528] font-extrabold text-xs sm:text-sm uppercase tracking-wider flex items-center gap-2 shrink-0 z-10">
            <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
            <span>INFO DPD RI PBD</span>
          </div>
          <div className="flex-1 overflow-hidden whitespace-nowrap">
            <div
              className="inline-flex items-center pl-[100%] text-lg sm:text-xl font-bold text-white tracking-wide"
              style={{
                animation: `signage-marquee ${marqueeDurationSec}s linear infinite`,
                willChange: 'transform',
              }}
            >
              {runningItems.map((msg, idx) => (
                <span key={idx} className="inline-flex items-center">
                  <span>{msg}</span>
                  {idx < runningItems.length - 1 && (
                    <span className="mx-6 text-[#C8A46B] text-sm">◆</span>
                  )}
                </span>
              ))}
            </div>
          </div>
        </footer>
      )}

      <style jsx global>{`
        @keyframes signage-marquee {
          0% {
            transform: translate3d(0%, 0, 0);
          }
          100% {
            transform: translate3d(-100%, 0, 0);
          }
        }
        @keyframes signage-progress {
          0% {
            width: 0%;
          }
          100% {
            width: 100%;
          }
        }
        @keyframes signage-caret-blink {
          0%, 49% {
            opacity: 1;
          }
          50%, 100% {
            opacity: 0;
          }
        }
        @keyframes signage-fade-up {
          0% {
            opacity: 0;
            transform: translate3d(0, 12px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }
        .signage-caret {
          animation: signage-caret-blink 0.85s infinite;
        }
        .signage-fade-up {
          animation: signage-fade-up 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
      `}</style>
    </div>
  );
}
