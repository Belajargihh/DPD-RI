'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
} from 'lucide-react';

const DURATION = 96.2;

const EXPLAINER_CHAPTERS = [
  { time: 0, label: '00:00', title: 'Paradoks 83 : 1' },
  { time: 18.6, label: '00:18', title: 'DPD RI Penyeimbang' },
  { time: 31.75, label: '00:31', title: '38 Provinsi × 4' },
  { time: 46.15, label: '00:46', title: '4 Senator PBD' },
  { time: 68.88, label: '01:08', title: 'Pasal 22D' },
  { time: 81.88, label: '01:21', title: 'Dari Daerah untuk Indonesia' },
];

function formatClock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function DpdVideoShowcase() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(true);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  function postCmd(payload: Record<string, unknown>) {
    iframeRef.current?.contentWindow?.postMessage(payload, '*');
  }

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const msg = e.data;
      if (!msg || typeof msg !== 'object' || msg.type !== 'dpd-explainer-state') return;
      if (typeof msg.time === 'number') setCurrentTime(msg.time);
      if (typeof msg.paused === 'boolean') setPaused(msg.paused);
      if (typeof msg.muted === 'boolean') setMuted(msg.muted);
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  function handleFirstPlay() {
    setStarted(true);
    setPaused(false);
    postCmd({ type: 'play', time: 0 });
  }

  function handleTogglePlay() {
    if (!started) {
      handleFirstPlay();
      return;
    }
    postCmd({ type: 'toggle' });
  }

  function handleRestart() {
    setStarted(true);
    setPaused(false);
    postCmd({ type: 'play', time: 0 });
  }

  function handleSeek(time: number, shouldPlay = true) {
    setStarted(true);
    setCurrentTime(time);
    postCmd({ type: 'seek', time, play: shouldPlay });
  }

  function handleToggleMute() {
    const next = !muted;
    setMuted(next);
    postCmd({ type: 'mute', muted: next });
  }

  function handleToggleFullscreen() {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  const activeChapterIdx = EXPLAINER_CHAPTERS.reduce(
    (acc, ch, idx) => (currentTime >= ch.time - 0.1 ? idx : acc),
    0
  );

  const progressPct = Math.min(100, Math.max(0, (currentTime / DURATION) * 100));

  return (
    <div
      ref={containerRef}
      className="bg-white border border-surface-border rounded-2xl shadow-card overflow-hidden"
    >
      {/* Motion Explainer Stage */}
      <div className="relative w-full aspect-video bg-[#151210] overflow-hidden">
        <iframe
          ref={iframeRef}
          src="/explainer/dpd-pbd-16x9.html?embed=1"
          title="Motion Explainer DPD RI Provinsi Papua Barat Daya"
          className="w-full h-full border-0 block"
          allow="autoplay"
        />

        {/* Click-to-Start Editorial Cover Overlay */}
        {!started && (
          <button
            type="button"
            onClick={handleFirstPlay}
            aria-label="Putar Motion Explainer DPD RI Provinsi Papua Barat Daya"
            className="group absolute inset-0 z-10 flex flex-col items-center justify-center bg-navy-dark/70 hover:bg-navy-dark/60 transition-colors px-6 text-center"
          >
            <div className="inline-flex items-center gap-2.5 text-xs font-semibold text-gold-warm mb-3">
              <span className="w-6 h-[2px] bg-gold" aria-hidden="true" />
              <span>Motion Explainer Resmi</span>
              <span className="w-6 h-[2px] bg-gold" aria-hidden="true" />
            </div>
            <h3 className="font-serif text-xl sm:text-3xl lg:text-4xl font-semibold text-white max-w-2xl leading-tight">
              Suara Setara dari Ujung Timur: DPD RI &amp; 4 Senator Papua Barat Daya
            </h3>
            <div className="mt-6 w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gold-warm text-navy-dark shadow-elevated flex items-center justify-center group-hover:bg-gold transition-colors">
              <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-navy-dark ml-1" strokeWidth={1.5} aria-hidden="true" />
            </div>
            <span className="mt-4 text-xs sm:text-sm font-medium text-stone-100">
              Putar tayangan beserta narasi suara (01:36)
            </span>
          </button>
        )}
      </div>

      {/* Player Control Strip */}
      <div className="bg-navy-dark text-white px-4 sm:px-6 py-3 flex flex-wrap items-center gap-3 sm:gap-4">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label={paused ? 'Putar' : 'Jeda'}
            className="min-w-[44px] min-h-[44px] rounded-lg bg-gold-warm hover:bg-gold text-navy-dark flex items-center justify-center transition-colors"
          >
            {paused ? (
              <Play className="w-4 h-4 fill-navy-dark ml-0.5" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Pause className="w-4 h-4 fill-navy-dark" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={handleRestart}
            aria-label="Ulangi dari awal"
            title="Ulangi dari awal"
            className="min-w-[44px] min-h-[44px] rounded-lg bg-white/10 hover:bg-white/20 text-stone-100 flex items-center justify-center transition-colors"
          >
            <RotateCcw className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Timeline Scrubber */}
        <div className="flex-1 min-w-[160px] flex items-center gap-3">
          <span className="text-[11px] font-mono font-semibold text-stone-300 tabular-nums shrink-0">
            {formatClock(currentTime)}
          </span>
          <div className="relative flex-1 flex items-center">
            <div className="w-full h-1.5 rounded-full bg-white/20 overflow-hidden pointer-events-none">
              <div
                className="h-full bg-[#E6CAA8] transition-[width] duration-100"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={DURATION}
              step={0.1}
              value={currentTime}
              onChange={(e) => handleSeek(Number(e.target.value), !paused)}
              aria-label="Geser waktu presentasi"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>
          <span className="text-[11px] font-mono font-semibold text-stone-400 tabular-nums shrink-0">
            {formatClock(DURATION)}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label={muted ? 'Nyalakan suara' : 'Bisukan suara'}
            title={muted ? 'Nyalakan suara' : 'Bisukan suara'}
            className="min-w-[44px] min-h-[44px] rounded-lg bg-white/10 hover:bg-white/20 text-stone-100 flex items-center justify-center transition-colors"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-red-300" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 text-gold-warm" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={handleToggleFullscreen}
            aria-label={isFullscreen ? 'Keluar layar penuh' : 'Layar penuh'}
            title={isFullscreen ? 'Keluar layar penuh' : 'Layar penuh'}
            className="min-w-[44px] min-h-[44px] rounded-lg bg-white/10 hover:bg-white/20 text-stone-100 flex items-center justify-center transition-colors"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Maximize2 className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Chapter Jump Bar (6 Babak) */}
      <div className="p-3 sm:p-4 bg-surface-muted/60 border-t border-surface-border grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {EXPLAINER_CHAPTERS.map((ch, idx) => {
          const active = started && activeChapterIdx === idx;
          return (
            <button
              key={ch.label}
              type="button"
              onClick={() => handleSeek(ch.time, true)}
              className={`px-3 py-2 rounded-xl border text-left transition-all ${
                active
                  ? 'bg-navy text-white border-navy shadow-sm'
                  : 'bg-white hover:bg-navy-subtle border-surface-border text-ink'
              }`}
            >
              <div
                className={`text-[10px] font-mono font-bold tabular-nums ${
                  active ? 'text-[#E6CAA8]' : 'text-gold-dark'
                }`}
              >
                {ch.label} · Babak {idx + 1}
              </div>
              <div
                className={`mt-0.5 text-xs font-bold truncate ${
                  active ? 'text-white' : 'text-navy'
                }`}
              >
                {ch.title}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
