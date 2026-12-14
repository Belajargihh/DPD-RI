'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Maximize2, Minimize2, CheckSquare, Clock } from 'lucide-react';
import { createSupabaseBrowserClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type { SignageItem, SignagePublicPayload } from '@/types/portal';

const POLL_INTERVAL_MS = 5_000;
const CURSOR_HIDE_MS = 3_000;

const STANDBY_PHRASES = [
  'Provinsi Papua Barat Daya',
  'Aspirasi 6 Kabupaten & Kota',
  'Mandat 4 Senator Daerah',
] as const;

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
    month: 'long',
    year: 'numeric',
  });
}

export function TvDisplayPlayer({ initialData }: { initialData: SignagePublicPayload }) {
  const [items, setItems] = useState<SignageItem[]>(initialData.items);
  const [settings, setSettings] = useState<SignageSettingsState>(initialData.settings);
  const [todayPiket, setTodayPiket] = useState(initialData.todayPiket);
  const [latestPosts, setLatestPosts] = useState(initialData.latestPosts ?? []);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [playNonce, setPlayNonce] = useState(0);
  const [consecutiveErrors, setConsecutiveErrors] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [controlsVisible, setControlsVisible] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [portraitMap, setPortraitMap] = useState<Record<string, boolean>>({});
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [clock, setClock] = useState<{ time: string; date: string }>(() =>
    formatWitClock(new Date())
  );

  // Auto-rotating broadcast story index for 'news' slide (true 10-foot TV broadcast, not clickable web cards)
  const [newsStoryIdx, setNewsStoryIdx] = useState(0);

  // Editorial typewriter state for Standby screen
  const [standbyPhraseIdx, setStandbyPhraseIdx] = useState(0);
  const [typedCount, setTypedCount] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cursorTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const lastCommandSeqRef = useRef<number>(initialData.settings.commandSeq || 0);

  const itemsRef = useRef<SignageItem[]>(items);
  const currentIndexRef = useRef<number>(currentIndex);
  const currentItemIdRef = useRef<string | null>(items.length > 0 ? items[0].id : null);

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
      color: { dark: '#0E2229', light: '#FFFFFF' },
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

  // Auto-cycle broadcast news stories smoothly while on the 'news' slide
  const broadcastPosts = useMemo(() => latestPosts.slice(0, 4), [latestPosts]);
  const newsStoryDurationSec = useMemo(() => {
    const total = Math.max(8, currentItem?.durationSeconds || 24);
    const count = Math.max(1, broadcastPosts.length);
    return Math.max(6, Math.round(total / count));
  }, [currentItem?.durationSeconds, broadcastPosts.length]);

  useEffect(() => {
    if (isStandby || currentItem?.type !== 'news' || broadcastPosts.length <= 1) {
      setNewsStoryIdx(0);
      return;
    }

    setNewsStoryIdx(0);
    const interval = window.setInterval(() => {
      setNewsStoryIdx((prev) => (prev + 1) % broadcastPosts.length);
    }, newsStoryDurationSec * 1000);

    return () => window.clearInterval(interval);
  }, [isStandby, currentItem?.id, currentItem?.type, playNonce, broadcastPosts.length, newsStoryDurationSec]);

  // Typewriter typography animation for Standby Screen (anchored first line + rotating accent)
  useEffect(() => {
    if (!isStandby) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setStandbyPhraseIdx(0);
      setTypedCount(STANDBY_PHRASES[0].length);
      return;
    }

    let phraseIdx = 0;
    let count = 0;
    let phase: 'typing' | 'pausing' | 'erasing' = 'typing';
    let timerId = 0;

    setStandbyPhraseIdx(0);
    setTypedCount(0);

    const runStep = () => {
      const phrase = STANDBY_PHRASES[phraseIdx];
      if (phase === 'typing') {
        count += 1;
        setTypedCount(count);
        if (count < phrase.length) {
          const ch = phrase[count - 1];
          timerId = window.setTimeout(runStep, ch === ' ' ? 50 : 34);
        } else {
          phase = 'pausing';
          timerId = window.setTimeout(() => {
            phase = 'erasing';
            runStep();
          }, 3800);
        }
      } else if (phase === 'erasing') {
        count -= 1;
        setTypedCount(count);
        if (count > 0) {
          timerId = window.setTimeout(runStep, 20);
        } else {
          phraseIdx = (phraseIdx + 1) % STANDBY_PHRASES.length;
          setStandbyPhraseIdx(phraseIdx);
          phase = 'typing';
          timerId = window.setTimeout(runStep, 300);
        }
      }
    };

    const startTimer = window.setTimeout(runStep, 220);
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
    }, 220);
  }, []);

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

  const applySyncedData = useCallback(
    (data: SignagePublicPayload) => {
      setSettings(data.settings);
      setTodayPiket(data.todayPiket);
      setLatestPosts(data.latestPosts ?? []);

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
        setItems(data.items);
        setConsecutiveErrors(0);
        fadeTo(() => {
          setCurrentIndex(currentIndexRef.current % data.items.length);
        });
      } else {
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

    let channel: ReturnType<
      NonNullable<ReturnType<typeof createSupabaseBrowserClient>>['channel']
    > | null = null;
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
        .subscribe();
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
    20,
    Math.min(72, Math.round((settings.runningText?.length || 60) * 0.3))
  );

  const activeStandbyPhrase = STANDBY_PHRASES[standbyPhraseIdx] ?? STANDBY_PHRASES[0];
  const visibleStandbyAccent = activeStandbyPhrase.slice(0, typedCount);

  const isPortraitContent = Boolean(
    currentItem &&
      ((currentItem.type === 'embed' && currentItem.mediaUrl.includes('/explainer/senators/')) ||
        (currentItem.type === 'image' && portraitMap[currentItem.id]))
  );

  const showSplitSidebar =
    isPortraitContent && (settings.showNewsSidebar || settings.showPiketWidget);

  const activeNewsPost = broadcastPosts[newsStoryIdx % Math.max(1, broadcastPosts.length)] ?? null;
  const nextNewsPost =
    broadcastPosts.length > 1
      ? broadcastPosts[(newsStoryIdx + 1) % broadcastPosts.length]
      : null;

  return (
    <div
      onMouseMove={revealControlsTemporarily}
      onClick={revealControlsTemporarily}
      onTouchStart={revealControlsTemporarily}
      className={`fixed inset-0 w-screen h-screen overflow-hidden bg-[#FAF9F5] text-[#0E2229] select-none flex flex-col ${
        controlsVisible ? 'cursor-default' : 'cursor-none'
      }`}
    >
      {/* Top Broadcast Masthead (Clean White + Soft Muted Gold Hairline, Zero Blinking Pills) */}
      {settings.showHeaderBar && !isStandby && (
        <header className="h-16 shrink-0 bg-white border-b border-[#DFD1B8] px-6 lg:px-8 flex items-center justify-between gap-6 z-20">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 flex items-center justify-center shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-dpd.png"
                alt="Logo DPD RI"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="font-serif text-base sm:text-lg font-semibold text-[#0E2229] truncate">
                Kantor Perwakilan DPD RI
              </div>
              <div className="text-xs font-semibold text-[#855B1E] truncate">
                Provinsi Papua Barat Daya
              </div>
            </div>
          </div>

          <div className="flex items-center gap-6 shrink-0">
            {currentItem && (
              <div className="hidden lg:flex items-center gap-3 pr-6 border-r border-[#DFD1B8] max-w-md">
                <span className="w-5 h-[2px] bg-[#C4A572] shrink-0" aria-hidden="true" />
                <span className="text-xs font-semibold text-[#415A63] truncate">
                  {currentItem.title}
                </span>
              </div>
            )}

            <div className="text-right leading-tight">
              <div className="text-xl sm:text-2xl font-bold tabular-nums text-[#0E2229] tracking-tight">
                {clock.time}{' '}
                <span className="text-xs font-semibold text-[#855B1E] align-baseline">WIT</span>
              </div>
              <div className="text-xs text-[#526B74] hidden sm:block">{clock.date}</div>
            </div>
          </div>
        </header>
      )}

      {/* Main Broadcast Stage */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <div
          className={`w-full h-full transition-opacity duration-300 ${
            isVisible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          {isStandby ? (
            /* STANDBY BROADCAST SCREEN: Warm Ivory + Soft Muted Gold + Kinetic Serif Typography */
            <div className="relative w-full h-full flex flex-col items-center justify-center bg-[#FAF9F5] px-10 text-center overflow-hidden">
              {/* Soft Pale Architectural Wash of Papua Barat Daya Artwork */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero-pbd-senayan-v2.jpg"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center opacity-[0.11] tv-ken-burns pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute inset-5 sm:inset-8 border border-[#DFD1B8] pointer-events-none"
              />

              <div className="relative z-10 flex flex-col items-center max-w-5xl tv-fade-up">
                <div className="w-24 h-24 sm:w-28 sm:h-28 mb-7 flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/logo-dpd.png"
                    alt="Logo DPD RI"
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="inline-flex items-center gap-3 text-xs sm:text-sm font-semibold text-[#855B1E] mb-4">
                  <span className="w-8 h-[2px] bg-[#C4A572]" aria-hidden="true" />
                  <span>Dewan Perwakilan Daerah Republik Indonesia</span>
                  <span className="w-8 h-[2px] bg-[#C4A572]" aria-hidden="true" />
                </div>

                <h1
                  aria-label="Kantor Perwakilan DPD RI Provinsi Papua Barat Daya"
                  className="font-serif text-4xl sm:text-6xl xl:text-[64px] font-semibold text-[#0E2229] leading-[1.12] tracking-[-0.02em]"
                >
                  <span className="block">Kantor Perwakilan DPD RI</span>
                  <span className="block text-[#855B1E] mt-1 min-h-[1.2em]">
                    {visibleStandbyAccent}
                    <span
                      aria-hidden="true"
                      className="inline-block w-[3px] h-[0.82em] bg-[#C4A572] align-[-0.08em] ml-1.5 tv-caret"
                    />
                  </span>
                </h1>

                <div className="w-24 h-[2px] bg-[#C4A572] my-8 tv-rule-in" />

                <div className="text-5xl sm:text-7xl font-bold tabular-nums text-[#0E2229] tracking-tight">
                  {clock.time}{' '}
                  <span className="text-xl sm:text-2xl font-semibold text-[#855B1E] align-baseline">
                    WIT
                  </span>
                </div>
                <div className="mt-2 text-lg sm:text-xl font-medium text-[#415A63]">
                  {clock.date}
                </div>

                <p className="mt-6 text-sm sm:text-base text-[#526B74] max-w-2xl">
                  Selamat datang di Ruang Tamu Kantor Perwakilan DPD RI Provinsi Papua Barat Daya,
                  Kota Sorong.
                </p>
              </div>
            </div>
          ) : currentItem.type === 'banner' ? (
            /* EDITORIAL VIP ANNOUNCEMENT BANNER: Warm White + Soft Muted Gold */
            <div className="relative w-full h-full flex flex-col items-center justify-center px-12 text-center overflow-hidden bg-[#FAF9F5]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero-pbd-senayan-v2.jpg"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center opacity-[0.09] tv-ken-burns pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute inset-6 border border-[#DFD1B8] pointer-events-none"
              />

              <div className="relative z-10 max-w-5xl mx-auto flex flex-col items-center tv-fade-up">
                <div className="w-16 h-16 sm:w-20 sm:h-20 mb-6 flex items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/logo-dpd.png"
                    alt="Logo DPD RI"
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="inline-flex items-center gap-3 text-xs sm:text-sm font-semibold text-[#855B1E] mb-5">
                  <span className="w-8 h-[2px] bg-[#C4A572]" aria-hidden="true" />
                  <span>{currentItem.badgeText || 'Pengumuman Resmi'}</span>
                  <span className="w-8 h-[2px] bg-[#C4A572]" aria-hidden="true" />
                </div>

                <h1 className="font-serif text-4xl sm:text-5xl xl:text-6xl font-semibold text-[#0E2229] tracking-[-0.02em] leading-[1.14]">
                  {currentItem.title}
                </h1>

                <div className="w-24 h-[2px] bg-[#C4A572] my-7 tv-rule-in" />

                {currentItem.subtitle && (
                  <p className="text-lg sm:text-2xl font-normal text-[#415A63] max-w-3xl leading-relaxed">
                    {currentItem.subtitle}
                  </p>
                )}
              </div>
            </div>
          ) : currentItem.type === 'news' ? (
            /* 10-FOOT LOBBY TV BROADCAST NEWS SHOWCASE (Full-Bleed Photo + Warm White Editorial Deck, Auto-Rotating) */
            <div className="relative w-full h-full bg-[#FAF9F5] flex overflow-hidden">
              {!activeNewsPost ? (
                <div className="flex-1 flex items-center justify-center text-[#526B74] text-xl font-serif">
                  Belum ada berita yang diterbitkan.
                </div>
              ) : (
                <div
                  key={`broadcast-${activeNewsPost.id}-${newsStoryIdx}`}
                  className="w-full h-full grid grid-cols-12"
                >
                  {/* Left 7/12: Full-Bleed Animated Broadcast Photograph (Ken Burns) */}
                  <div className="col-span-12 lg:col-span-7 relative h-full overflow-hidden bg-[#EFE5D1]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeNewsPost.thumbnailUrl}
                      alt={activeNewsPost.title}
                      className="w-full h-full object-cover tv-ken-burns"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-28 pointer-events-none"
                      style={{
                        background:
                          'linear-gradient(to top, rgba(14, 34, 41, 0.55) 0%, transparent 100%)',
                      }}
                    />
                    <div className="absolute bottom-6 left-7 right-7 flex items-center justify-between text-white">
                      <span className="px-3.5 py-1.5 bg-[#FAF9F5]/95 text-[#0E2229] text-xs font-semibold">
                        {activeNewsPost.category}
                      </span>
                      <span className="font-serif text-base font-semibold tabular-nums text-white [text-shadow:0_1px_8px_rgba(0,0,0,0.6)]">
                        {String(newsStoryIdx + 1).padStart(2, '0')} /{' '}
                        {String(broadcastPosts.length).padStart(2, '0')}
                      </span>
                    </div>
                  </div>

                  {/* Right 5/12: Luminous Warm-White & Soft-Gold Editorial Broadcast Column */}
                  <div className="col-span-12 lg:col-span-5 h-full bg-[#FAF9F5] border-l border-[#DFD1B8] px-8 xl:px-12 py-8 xl:py-10 flex flex-col justify-between">
                    {/* Top: Broadcast Story Progress Indicators (Non-Interactive Broadcast Bars) */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-xs font-semibold text-[#855B1E]">
                          Kabar Kelembagaan DPD RI PBD
                        </span>
                        <span className="text-xs font-medium text-[#526B74]">
                          {formatShortDate(activeNewsPost.publishedAt)}
                        </span>
                      </div>

                      {broadcastPosts.length > 1 && (
                        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${broadcastPosts.length}, minmax(0, 1fr))` }}>
                          {broadcastPosts.map((p, idx) => (
                            <div
                              key={p.id}
                              className="h-[3px] bg-[#E8DEC9] overflow-hidden"
                            >
                              {idx < newsStoryIdx ? (
                                <div className="w-full h-full bg-[#C4A572]" />
                              ) : idx === newsStoryIdx ? (
                                <div
                                  className="h-full bg-[#855B1E]"
                                  style={{
                                    animation: `tv-progress ${newsStoryDurationSec}s linear forwards`,
                                  }}
                                />
                              ) : null}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Center: Oversized 10-Foot Readable Serif Broadcast Headline & Deck */}
                    <div className="my-auto py-6 space-y-5">
                      <div className="overflow-hidden">
                        <h2 className="font-serif text-3xl xl:text-[42px] font-semibold text-[#0E2229] leading-[1.14] tracking-[-0.02em] tv-headline-in">
                          {activeNewsPost.title}
                        </h2>
                      </div>

                      <div className="w-16 h-[2px] bg-[#C4A572] tv-rule-in" />

                      <p className="text-base xl:text-lg text-[#415A63] leading-relaxed line-clamp-4 tv-fade-up">
                        {activeNewsPost.excerpt}
                      </p>
                    </div>

                    {/* Bottom: Quiet Up-Next Line + Compact QR (No Clickable Web Card List) */}
                    <div className="pt-5 border-t border-[#DFD1B8] space-y-4">
                      {nextNewsPost && (
                        <div className="space-y-0.5">
                          <div className="text-[11px] font-semibold text-[#855B1E]">
                            Tayangan Berikutnya
                          </div>
                          <div className="font-serif text-sm xl:text-base font-medium text-[#0E2229] line-clamp-1">
                            {nextNewsPost.title}
                          </div>
                        </div>
                      )}

                      {qrDataUrl && (
                        <div className="flex items-center gap-4 px-4 py-3 bg-[#F5EFE3] border border-[#DFD1B8]">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={qrDataUrl}
                            alt="QR Portal DPD RI PBD"
                            className="w-14 h-14 bg-white p-1 shrink-0 border border-[#DFD1B8]"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#0E2229]">
                              Portal Resmi DPD RI Papua Barat Daya
                            </div>
                            <div className="text-xs text-[#526B74] mt-0.5 leading-snug">
                              Pindai kode QR untuk membaca laporan lengkap di ponsel Anda.
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* VIDEO / IMAGE / EMBED STAGE (Warm Ivory & Soft Gold Frame) */
            <div className="relative w-full h-full overflow-hidden bg-[#F5EFE3]">
              {/* Soft Pale Ambient Background for Portrait Framing */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/hero-pbd-senayan-v2.jpg"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-center opacity-[0.14] scale-105 pointer-events-none"
                style={{ filter: 'blur(12px)' }}
              />

              {showSplitSidebar ? (
                /* SMART BROADCAST SPLIT-SCREEN FOR PORTRAIT (9:16 SENATOR EXPLAINERS) */
                <div className="relative z-10 max-w-[1600px] mx-auto w-full h-full px-6 py-5 flex items-center justify-center gap-8">
                  <div className="relative h-full aspect-[9/16] max-w-full overflow-hidden border border-[#DFD1B8] shadow-elevated bg-white">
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

                  {/* Right Luminous White-Gold Broadcast Companion Panel */}
                  <aside className="hidden md:flex w-[360px] xl:w-[420px] h-full flex-col justify-between gap-4 shrink-0 bg-[#FAF9F5]/95 border border-[#DFD1B8] p-6">
                    {settings.showNewsSidebar && latestPosts.length > 0 && (
                      <div className="space-y-3 overflow-hidden flex-1 min-h-0 flex flex-col">
                        <div className="pb-2.5 border-b border-[#DFD1B8]">
                          <div className="text-xs font-semibold text-[#855B1E]">
                            Kabar Kelembagaan
                          </div>
                          <div className="font-serif text-lg font-semibold text-[#0E2229]">
                            Agenda &amp; Berita Terkini
                          </div>
                        </div>
                        <ul className="divide-y divide-[#E8DEC9] overflow-hidden">
                          {latestPosts.slice(0, 3).map((post, idx) => (
                            <li key={post.id} className="py-3 flex items-start gap-3">
                              <span className="font-serif text-base font-semibold text-[#855B1E] tabular-nums shrink-0 leading-snug">
                                0{idx + 1}
                              </span>
                              <div className="min-w-0">
                                <div className="text-[11px] font-semibold text-[#526B74]">
                                  {post.category} &middot; {formatShortDate(post.publishedAt)}
                                </div>
                                <div className="font-serif text-sm font-semibold text-[#0E2229] line-clamp-2 leading-snug mt-0.5">
                                  {post.title}
                                </div>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {settings.showPiketWidget && (
                      <div className="pt-4 border-t border-[#DFD1B8] shrink-0">
                        <div className="flex items-center gap-2 text-xs font-semibold text-[#855B1E]">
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
                                <span className="font-semibold text-[#0E2229] truncate">
                                  {p.officerName}
                                </span>
                                <span className="px-2 py-0.5 bg-[#EFE5D1] text-[#0E2229] text-[11px] font-semibold shrink-0">
                                  Shift {p.shift}
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-1.5 text-xs text-[#526B74]">
                            Belum ada laporan piket hari ini.
                          </p>
                        )}
                      </div>
                    )}

                    {qrDataUrl && (
                      <div className="pt-4 border-t border-[#DFD1B8] flex items-center gap-3.5 shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={qrDataUrl}
                          alt="QR Portal DPD RI PBD"
                          className="w-14 h-14 bg-white p-1 border border-[#DFD1B8] shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#0E2229]">
                            Portal Resmi DPD RI PBD
                          </div>
                          <p className="text-[11px] text-[#526B74] mt-0.5 leading-snug">
                            Pindai QR untuk informasi senator &amp; berita terbaru.
                          </p>
                        </div>
                      </div>
                    )}
                  </aside>
                </div>
              ) : (
                /* FULLSCREEN STAGE FOR LANDSCAPE VIDEO / IMAGE / 16:9 EMBED */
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
                    <div className="relative z-10 w-full h-full flex items-center justify-center overflow-hidden">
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
                        className="max-w-full max-h-full object-contain tv-ken-burns"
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

        {/* Corner Piket Overlay (White + Soft Gold Hairline, only on Landscape/Fullscreen Items) */}
        {settings.showPiketWidget && !isStandby && !showSplitSidebar && currentItem?.type !== 'news' && (
          <div className="fixed top-20 right-6 z-20 w-64 bg-[#FAF9F5]/95 border border-[#DFD1B8] px-4 py-3 shadow-card pointer-events-none">
            {!settings.showHeaderBar && (
              <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-[#DFD1B8]">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#855B1E]">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>WIT</span>
                </div>
                <div className="text-base font-bold tabular-nums text-[#0E2229] leading-none">
                  {clock.time}
                </div>
              </div>
            )}
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#855B1E]">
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
                    <span className="font-semibold text-[#0E2229] truncate">{p.officerName}</span>
                    <span className="px-2 py-0.5 bg-[#EFE5D1] text-[#0E2229] text-[10.5px] font-semibold shrink-0">
                      Shift {p.shift}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-xs text-[#526B74]">Belum ada laporan piket hari ini.</p>
            )}
          </div>
        )}

        {/* Fine Muted-Gold Slide Progress Hairline */}
        {!isStandby && currentItem && currentItem.type !== 'video' && (
          <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#E8DEC9] z-20 pointer-events-none">
            <div
              key={`prog-${currentItem.id}-${currentIndex}-${playNonce}`}
              className="h-full bg-[#C4A572]"
              style={{
                animation: `tv-progress ${Math.max(
                  3,
                  currentItem.durationSeconds || 10
                )}s linear forwards`,
              }}
            />
          </div>
        )}
      </div>

      {/* Subtle Fullscreen Toggle (Only visible on pointer activity) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          toggleFullscreen();
        }}
        className={`fixed top-20 left-6 z-30 min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 bg-white/95 hover:bg-[#F5EFE3] border border-[#DFD1B8] text-xs font-semibold text-[#0E2229] shadow-card transition-opacity duration-200 ${
          controlsVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        {isFullscreen ? (
          <Minimize2 className="w-4 h-4 text-[#855B1E]" aria-hidden="true" />
        ) : (
          <Maximize2 className="w-4 h-4 text-[#855B1E]" aria-hidden="true" />
        )}
        <span>{isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}</span>
      </button>

      {/* Bottom Broadcast Running Text Bar (Warm Champagne Label + Crisp White Rail, Zero Blinking Dots) */}
      {hasRunningText && (
        <footer className="h-14 shrink-0 z-20 bg-white border-t-2 border-[#C4A572] flex items-center overflow-hidden">
          <div className="px-6 h-full bg-[#EFE5D1] border-r border-[#DFD1B8] text-[#0E2229] font-serif font-semibold text-sm sm:text-base flex items-center shrink-0 z-10">
            Info DPD RI PBD
          </div>
          <div className="flex-1 overflow-hidden whitespace-nowrap">
            <div
              className="inline-flex items-center pl-[100%] text-base sm:text-lg font-medium text-[#0E2229]"
              style={{
                animation: `tv-ticker ${marqueeDurationSec}s linear infinite`,
                willChange: 'transform',
              }}
            >
              {runningItems.map((msg, idx) => (
                <span key={idx} className="inline-flex items-center">
                  <span>{msg}</span>
                  {idx < runningItems.length - 1 && (
                    <span className="mx-7 text-[#C4A572] font-light" aria-hidden="true">
                      |
                    </span>
                  )}
                </span>
              ))}
            </div>
          </div>
        </footer>
      )}

      <style jsx global>{`
        @keyframes tv-ticker {
          0% {
            transform: translate3d(0%, 0, 0);
          }
          100% {
            transform: translate3d(-100%, 0, 0);
          }
        }
        @keyframes tv-progress {
          0% {
            width: 0%;
          }
          100% {
            width: 100%;
          }
        }
        @keyframes tv-ken-burns {
          0% {
            transform: scale(1) translate3d(0, 0, 0);
          }
          100% {
            transform: scale(1.06) translate3d(-1%, -0.5%, 0);
          }
        }
        @keyframes tv-headline-in {
          0% {
            opacity: 0;
            transform: translate3d(0, 24px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }
        @keyframes tv-fade-up {
          0% {
            opacity: 0;
            transform: translate3d(0, 14px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }
        @keyframes tv-rule-in {
          0% {
            transform: scaleX(0);
          }
          100% {
            transform: scaleX(1);
          }
        }
        @keyframes tv-caret {
          0%, 49% {
            opacity: 1;
          }
          50%, 100% {
            opacity: 0;
          }
        }
        .tv-ken-burns {
          animation: tv-ken-burns 14s cubic-bezier(0.22, 1, 0.36, 1) forwards;
          will-change: transform;
        }
        .tv-headline-in {
          animation: tv-headline-in 0.7s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .tv-fade-up {
          animation: tv-fade-up 0.75s cubic-bezier(0.22, 1, 0.36, 1) 0.12s both;
        }
        .tv-rule-in {
          transform-origin: left center;
          animation: tv-rule-in 0.65s cubic-bezier(0.22, 1, 0.36, 1) 0.18s both;
        }
        .tv-caret {
          animation: tv-caret 0.85s infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .tv-ken-burns,
          .tv-headline-in,
          .tv-fade-up,
          .tv-rule-in,
          .tv-caret {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}

type SignageSettingsState = SignagePublicPayload['settings'];
