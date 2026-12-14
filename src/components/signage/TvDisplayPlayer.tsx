'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Sparkles, Clock } from 'lucide-react';
import type { SignageItem, SignagePublicPayload } from '@/types/portal';

const POLL_INTERVAL_MS = 60_000;
const CURSOR_HIDE_MS = 3_000;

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

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cursorTimerRef = useRef<number | null>(null);
  const pendingItemsRef = useRef<SignageItem[] | null>(null);

  const currentItem = items.length > 0 ? items[currentIndex % items.length] : null;
  const isStandby = !currentItem || (items.length > 0 && consecutiveErrors >= items.length);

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
          <div className="w-full h-full flex flex-col items-center justify-center bg-[#0B1528] px-10 text-center">
            <div className="w-28 h-28 rounded-3xl bg-white p-4 flex items-center justify-center shadow-lg mb-8">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/logo-dpd.png"
                alt="Logo DPD RI"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="text-sm font-bold uppercase tracking-[0.28em] text-[#E6CAA8] mb-3">
              Kantor Perwakilan Provinsi Papua Barat Daya
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white max-w-4xl leading-tight">
              Dewan Perwakilan Daerah Republik Indonesia
            </h1>
            <div className="mt-10 text-6xl sm:text-7xl font-extrabold tabular-nums text-[#E6CAA8] tracking-tight">
              {clock.time}{' '}
              <span className="text-2xl font-bold text-white/70 align-middle">WIT</span>
            </div>
            <div className="mt-2 text-lg sm:text-xl font-medium text-white/80">{clock.date}</div>
            <p className="mt-8 text-sm text-white/55 max-w-xl">
              Selamat Datang di Ruang Tamu Kantor Perwakilan DPD RI Provinsi Papua Barat Daya.
            </p>
          </div>
        ) : currentItem.type === 'video' ? (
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
            className="w-full h-full object-contain bg-black"
          />
        ) : currentItem.type === 'image' ? (
          <div className="w-full h-full flex items-center justify-center bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              key={`${currentItem.id}-${currentIndex}`}
              src={currentItem.mediaUrl}
              alt={currentItem.title}
              onLoad={() => setConsecutiveErrors(0)}
              onError={handleMediaError}
              className="w-full h-full object-contain"
            />
          </div>
        ) : (
          <iframe
            key={`${currentItem.id}-${currentIndex}`}
            src={currentItem.mediaUrl}
            title={currentItem.title}
            allow="autoplay; fullscreen"
            className="w-full h-full border-0 bg-[#0B1528]"
          />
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
      `}</style>
    </div>
  );
}
