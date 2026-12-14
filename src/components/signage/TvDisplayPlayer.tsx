'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Sparkles, Clock } from 'lucide-react';
import type { SignageItem, SignagePublicPayload } from '@/types/portal';

const POLL_INTERVAL_MS = 60_000;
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

export function TvDisplayPlayer({ initialData }: { initialData: SignagePublicPayload }) {
  const [items, setItems] = useState<SignageItem[]>(initialData.items);
  const [settings, setSettings] = useState(initialData.settings);
  const [todayPiket, setTodayPiket] = useState(initialData.todayPiket);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [consecutiveErrors, setConsecutiveErrors] = useState(0);
  const [isVisible, setIsVisible] = useState(true);
  const [controlsVisible, setControlsVisible] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [clock, setClock] = useState<{ time: string; date: string }>(() =>
    formatWitClock(new Date())
  );
  const [standbySlideIdx, setStandbySlideIdx] = useState(0);
  const [typedCount, setTypedCount] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cursorTimerRef = useRef<number | null>(null);
  const pendingItemsRef = useRef<SignageItem[] | null>(null);

  const currentItem = items.length > 0 ? items[currentIndex % items.length] : null;
  const isStandby = !currentItem || (items.length > 0 && consecutiveErrors >= items.length);

  // Typewriter typography animation for Standby Screen (lightweight, Smart-TV friendly)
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
    };
  }, []);

  // Smoothly advance to the next playlist item (applying any queued playlist updates)
  const advanceNext = useCallback(() => {
    setIsVisible(false);
    window.setTimeout(() => {
      if (pendingItemsRef.current !== null) {
        const updated = pendingItemsRef.current;
        pendingItemsRef.current = null;
        setItems(updated);
        setCurrentIndex((prev) => (updated.length > 0 ? (prev + 1) % updated.length : 0));
      } else {
        setCurrentIndex((prev) => (items.length > 0 ? (prev + 1) % items.length : 0));
      }
      setIsVisible(true);
    }, 220);
  }, [items.length]);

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
    }, 15_000);
    return () => window.clearTimeout(retryTimer);
  }, [isStandby, items.length]);

  // Timer for image & embed items
  useEffect(() => {
    if (isStandby || !currentItem) return;
    if (currentItem.type === 'video') return;

    const ms = Math.max(3, currentItem.durationSeconds || 10) * 1000;
    const timer = window.setTimeout(() => {
      setConsecutiveErrors(0);
      advanceNext();
    }, ms);
    return () => window.clearTimeout(timer);
  }, [currentItem, currentIndex, isStandby, advanceNext]);

  // Explicit video memory cleanup on item switch / unmount (prevents Smart TV RAM leaks)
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
  }, [currentItem?.id, currentIndex]);

  // Background Auto-Sync every 60s without interrupting currently playing video
  useEffect(() => {
    let active = true;

    async function syncSignage() {
      try {
        const res = await fetch('/api/signage/public', { cache: 'no-store' });
        if (!res.ok || !active) return;
        const json = await res.json();
        const data = json.data as SignagePublicPayload | undefined;
        if (!data || !active) return;

        setSettings(data.settings);
        setTodayPiket(data.todayPiket);

        setItems((prevItems) => {
          const prevSig = prevItems
            .map((i) => `${i.id}:${i.mediaUrl}:${i.durationSeconds}:${i.orderIndex}`)
            .join('|');
          const nextSig = data.items
            .map((i) => `${i.id}:${i.mediaUrl}:${i.durationSeconds}:${i.orderIndex}`)
            .join('|');

          if (prevSig === nextSig) return prevItems;

          // If currently standby/empty, apply immediately; otherwise queue for smooth transition
          if (prevItems.length === 0 || data.items.length === 0) {
            setCurrentIndex(0);
            setConsecutiveErrors(0);
            return data.items;
          }
          pendingItemsRef.current = data.items;
          return prevItems;
        });
      } catch {
        // Silent retry on next 60s tick (keeps TV running offline/intermittently)
      }
    }

    const interval = window.setInterval(syncSignage, POLL_INTERVAL_MS);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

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

  const hasRunningText = Boolean(settings.runningText && settings.runningText.trim().length > 0);
  const marqueeDurationSec = Math.max(
    18,
    Math.min(60, Math.round((settings.runningText?.length || 60) * 0.28))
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

  return (
    <div
      onMouseMove={revealControlsTemporarily}
      onClick={revealControlsTemporarily}
      onTouchStart={revealControlsTemporarily}
      className={`fixed inset-0 w-screen h-screen overflow-hidden bg-[#060C18] text-white select-none ${
        controlsVisible ? 'cursor-default' : 'cursor-none'
      }`}
    >
      {/* Main Fullscreen Media Stage */}
      <div
        className={`w-full h-full transition-opacity duration-300 ${
          isVisible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {isStandby ? (
          <div className="relative w-full h-full flex flex-col items-center justify-center bg-[#092630] px-10 text-center overflow-hidden">
            {/* Background Landing Page Hero */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/hero-pbd-senayan-v2.jpg"
              alt="Lanskap Papua Barat Daya dan Gedung Nusantara DPD RI"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
            {/* Editorial Gradient Scrim for crisp TV readability */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(180deg, rgba(9, 28, 42, 0.72) 0%, rgba(9, 28, 42, 0.58) 50%, rgba(9, 28, 42, 0.82) 100%)',
              }}
            />

            <div className="relative z-10 flex flex-col items-center max-w-5xl pb-8">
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

              {/* Animated Typewriter Heading */}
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

              {/* Digital Clock */}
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
        ) : (
          <div className="relative w-full h-full overflow-hidden">
            {/* Blurred Landing Page Hero Background behind portrait/letterboxed media */}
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
              style={{ background: 'rgba(9, 28, 42, 0.30)' }}
            />

            {currentItem.type === 'video' ? (
              <video
                key={`${currentItem.id}-${currentIndex}`}
                ref={videoRef}
                src={currentItem.mediaUrl}
                autoPlay
                muted
                playsInline
                preload="auto"
                onPlaying={() => setConsecutiveErrors(0)}
                onEnded={advanceNext}
                onError={handleMediaError}
                className="relative z-10 w-full h-full object-contain bg-transparent"
              />
            ) : currentItem.type === 'image' ? (
              <div className="relative z-10 w-full h-full flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={`${currentItem.id}-${currentIndex}`}
                  src={currentItem.mediaUrl}
                  alt={currentItem.title}
                  onLoad={() => setConsecutiveErrors(0)}
                  onError={handleMediaError}
                  className="max-w-full max-h-full object-contain shadow-2xl"
                />
              </div>
            ) : currentItem.mediaUrl.includes('/explainer/senators/') ? (
              <div
                className={`relative z-10 w-full h-full flex items-center justify-center ${
                  hasRunningText ? 'pb-14' : ''
                }`}
              >
                <div className="relative h-full aspect-[9/16] max-w-full shadow-2xl overflow-hidden">
                  <iframe
                    key={`${currentItem.id}-${currentIndex}`}
                    src={currentItem.mediaUrl}
                    title={currentItem.title}
                    allow="autoplay; fullscreen"
                    className="w-full h-full border-0 bg-transparent"
                  />
                </div>
              </div>
            ) : (
              <iframe
                key={`${currentItem.id}-${currentIndex}`}
                src={currentItem.mediaUrl}
                title={currentItem.title}
                allow="autoplay; fullscreen"
                onLoad={(e) => {
                  try {
                    const doc = e.currentTarget.contentDocument;
                    if (doc) {
                      doc.documentElement.style.background = 'transparent';
                      if (doc.body) {
                        doc.body.style.background = 'transparent';
                      }
                    }
                  } catch {
                    // Cross-origin iframe; leave its own background intact
                  }
                }}
                className="relative z-10 w-full h-full border-0 bg-transparent"
              />
            )}
          </div>
        )}
      </div>

      {/* Top-Right Info Widget (Clock + Petugas Piket Hari Ini) */}
      {settings.showPiketWidget && !isStandby && (
        <div className="fixed top-5 right-5 z-20 w-72 rounded-2xl bg-[#0B1528]/90 border border-[#C8A46B]/45 px-4 py-3.5 shadow-lg pointer-events-none">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/15">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#E6CAA8]">
              <Clock className="w-3.5 h-3.5" />
              <span>Waktu Sorong</span>
            </div>
            <div className="text-lg font-extrabold tabular-nums text-white leading-none">
              {clock.time} <span className="text-[10px] font-bold text-[#E6CAA8]">WIT</span>
            </div>
          </div>
          <div className="text-[11px] text-white/75 mt-1.5 truncate">{clock.date}</div>

          <div className="mt-3 pt-2.5 border-t border-white/15">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#E6CAA8]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Petugas Piket Hari Ini</span>
            </div>
            {todayPiket.length > 0 ? (
              <ul className="mt-2 space-y-1.5">
                {todayPiket.slice(0, 4).map((p, idx) => (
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
              <p className="mt-1.5 text-xs text-white/65">
                Belum ada laporan piket masuk hari ini.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Subtle Fullscreen Toggle Button (only shown on click/mouse move) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          toggleFullscreen();
        }}
        className={`fixed top-5 left-5 z-30 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0B1528]/90 hover:bg-[#132241] border border-white/25 text-xs font-bold text-white transition-opacity duration-200 ${
          controlsVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        <span>{isFullscreen ? 'Keluar Fullscreen' : 'Fullscreen'}</span>
      </button>

      {/* Bottom Running Text Bar (Lightweight CSS Marquee) */}
      {hasRunningText && (
        <div className="fixed bottom-0 left-0 right-0 z-20 bg-[#0E1B33] border-t-2 border-[#C8A46B] h-14 flex items-center overflow-hidden">
          <div className="px-4 h-full bg-[#C8A46B] text-[#0B1528] font-extrabold text-xs sm:text-sm uppercase tracking-wider flex items-center shrink-0 z-10">
            INFO DPD RI PBD
          </div>
          <div className="flex-1 overflow-hidden whitespace-nowrap">
            <div
              className="inline-block pl-[100%] text-lg sm:text-xl font-bold text-white tracking-wide"
              style={{
                animation: `signage-marquee ${marqueeDurationSec}s linear infinite`,
                willChange: 'transform',
              }}
            >
              {settings.runningText}
            </div>
          </div>
        </div>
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
