'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Clock,
  ExternalLink,
  Film,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Senator } from '@/types/portal';

const DEFAULT_DURATION = 76;

const PAUL_FINSEN_CHAPTERS = [
  { time: 0, label: '00:00', title: 'Intro & No. Anggota B-149' },
  { time: 11.46, label: '00:11', title: 'Mandat 63.416 Suara' },
  { time: 29.2, label: '00:29', title: 'Rekam Jejak & Adat Doberay' },
  { time: 42.15, label: '00:42', title: 'Tugas di Komite I' },
  { time: 56.8, label: '00:56', title: 'Peran di BULD DPD RI' },
  { time: 68.33, label: '01:08', title: 'Suara PBD ke Senayan' },
];

const MAMBEROB_CHAPTERS = [
  { time: 0, label: '00:00', title: 'Intro & No. Anggota B-150' },
  { time: 11.15, label: '00:11', title: 'Mandat 52.542 Suara & 3 Periode' },
  { time: 27.1, label: '00:27', title: 'Teminabuan, Pendidikan & PP GMKI' },
  { time: 43.55, label: '00:43', title: 'Komite IV: APBN, Otsus & UMKM' },
  { time: 59.85, label: '01:00', title: 'Wakil Ketua PURT DPD RI' },
  { time: 73.85, label: '01:14', title: 'Keadilan Fiskal Papua Barat Daya' },
];

const AGUSTINUS_CHAPTERS = [
  { time: 0, label: '00:00', title: 'Intro & No. Anggota B-151' },
  { time: 11.25, label: '00:11', title: 'Mandat 48.619 Suara & Akademik' },
  { time: 29.6, label: '00:29', title: 'Akar Maybrat & Aktivis Muda' },
  { time: 47.65, label: '00:47', title: 'Komite II: Konektivitas & SDA' },
  { time: 64.7, label: '01:04', title: 'Wakil Ketua PPUU & BKSP' },
  { time: 82.0, label: '01:22', title: 'Konektivitas Papua Barat Daya' },
];

const HARTONO_CHAPTERS = [
  { time: 0, label: '00:00', title: 'Intro & No. Anggota B-152' },
  { time: 11.0, label: '00:11', title: 'Mandat 35.014 Suara' },
  { time: 25.0, label: '00:25', title: 'Akar Sorong & Ekonomi Rakyat' },
  { time: 40.0, label: '00:40', title: 'Komite III: Pendidikan & 3T' },
  { time: 54.0, label: '00:54', title: 'Badan Akuntabilitas Publik' },
  { time: 64.0, label: '01:04', title: 'Suara PBD ke Senayan' },
];

const SENATOR_CHAPTERS_BY_CODE: Record<string, typeof PAUL_FINSEN_CHAPTERS> = {
  'B-149': PAUL_FINSEN_CHAPTERS,
  'B-150': MAMBEROB_CHAPTERS,
  'B-151': AGUSTINUS_CHAPTERS,
  'B-152': HARTONO_CHAPTERS,
};

function formatClock(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function SenatorExplainerPlayer({
  senator,
  compact = false,
  previewSenatorId,
}: {
  senator: Senator;
  compact?: boolean;
  previewSenatorId?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);

  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(true);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(DEFAULT_DURATION);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const htmlUrl = senator.explainerHtmlUrl;
  const chapters = SENATOR_CHAPTERS_BY_CODE[senator.memberCode] ?? [];

  function postCmd(payload: Record<string, unknown>) {
    iframeRef.current?.contentWindow?.postMessage(payload, '*');
  }

  useEffect(() => {
    setStarted(false);
    setPaused(true);
    setCurrentTime(0);
  }, [senator.id, htmlUrl]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== iframeRef.current?.contentWindow) return;
      const msg = e.data;
      if (!msg || typeof msg !== 'object' || msg.type !== 'dpd-explainer-state') return;
      if (typeof msg.time === 'number') setCurrentTime(msg.time);
      if (typeof msg.duration === 'number' && msg.duration > 0) setDuration(msg.duration);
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

  if (!htmlUrl) {
    return (
      <div className="rounded-2xl border border-surface-border bg-surface-muted/70 p-6 sm:p-8 flex flex-col md:flex-row items-center gap-6">
        <div className="relative w-36 sm:w-44 aspect-[9/16] rounded-xl overflow-hidden border border-surface-border bg-navy-dark shrink-0 shadow-card">
          <Image
            src={senator.photoUrl}
            alt={senator.name}
            fill
            sizes="180px"
            className="object-cover object-top opacity-45"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-navy-dark via-navy-dark/55 to-transparent flex flex-col items-center justify-center p-4 text-center">
            <div className="w-11 h-11 rounded-full bg-white/15 border border-white/25 flex items-center justify-center text-[#E6CAA8] mb-2.5">
              <Clock className="w-5 h-5" strokeWidth={1.75} />
            </div>
            <span className="px-2 py-0.5 rounded bg-gold/25 border border-gold/40 text-[#F3D7B4] text-[10px] font-bold uppercase tracking-wider">
              {senator.memberCode}
            </span>
            <span className="mt-2 text-[11px] font-bold text-white leading-snug">
              Segera Menyusul
            </span>
          </div>
        </div>

        <div className="space-y-3 text-center md:text-left flex-1">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-dark">
            <Film className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Video Profil Senator</span>
          </div>
          <h3 className="text-lg sm:text-xl font-extrabold text-navy tracking-tight">
            Video Profil {senator.name} Sedang Disiapkan
          </h3>
          <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">
            Saat ini tayangan video profil telah aktif untuk Senator{' '}
            <span className="font-bold text-navy">B-149</span>,{' '}
            <span className="font-bold text-navy">B-150</span>, dan{' '}
            <span className="font-bold text-navy">B-151</span>. Video profil untuk{' '}
            <span className="font-semibold text-navy">{senator.memberCode}</span> akan segera
            menyusul.
          </p>
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1">
            {senator.alatKelengkapan.map((alkel) => (
              <span
                key={alkel}
                className="px-2.5 py-1 rounded-lg bg-white border border-surface-border text-[11px] font-semibold text-navy"
              >
                {alkel}
              </span>
            ))}
          </div>
          {previewSenatorId && (
            <div className="pt-2">
              <Link
                href={`/senator/${previewSenatorId}`}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-navy hover:text-gold-dark underline underline-offset-4 transition-colors"
              >
                <span>Lihat contoh Video Profil aktif (B-149)</span>
                <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
              </Link>
            </div>
          )}
        </div>
      </div>
    );
  }

  const embedSrc = `${htmlUrl}${htmlUrl.includes('?') ? '&' : '?'}embed=1`;
  const activeChapterIdx = chapters.reduce(
    (acc, ch, idx) => (currentTime >= ch.time - 0.1 ? idx : acc),
    0
  );
  const progressPct = Math.min(100, Math.max(0, (currentTime / duration) * 100));

  return (
    <div
      ref={containerRef}
      className={`rounded-2xl border border-surface-border bg-white shadow-card overflow-hidden ${
        isFullscreen ? 'flex flex-col justify-center bg-[#090706] p-4' : ''
      }`}
    >
      <div
        className={`grid grid-cols-1 ${
          compact ? 'lg:grid-cols-12' : 'lg:grid-cols-12'
        } gap-0`}
      >
        {/* Left: 9:16 Vertical HTML Stage + Controls */}
        <div
          className={`${
            compact ? 'lg:col-span-6' : 'lg:col-span-5'
          } bg-[#151210] flex flex-col items-center justify-between border-b lg:border-b-0 lg:border-r border-surface-border`}
        >
          <div
            className={`relative w-full ${
              compact ? 'max-w-[290px]' : 'max-w-[340px]'
            } aspect-[9/16] mx-auto overflow-hidden bg-[#151210]`}
          >
            <iframe
              ref={iframeRef}
              src={embedSrc}
              title={`Video Profil ${senator.name}`}
              className="w-full h-full border-0 block"
              allow="autoplay"
            />

            {!started && (
              <button
                type="button"
                onClick={handleFirstPlay}
                aria-label={`Putar Video Profil ${senator.name}`}
                className="group absolute inset-0 z-10 flex flex-col items-center justify-center bg-navy-dark/55 hover:bg-navy-dark/40 transition-colors p-5 text-center"
              >
                <span className="px-2.5 py-1 rounded-full bg-white/95 text-navy text-[10px] font-extrabold uppercase tracking-wider shadow-sm">
                  {senator.memberCode} · Video Profil
                </span>
                <div className="mt-5 w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-white text-navy shadow-elevated flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Play className="w-6 h-6 sm:w-7 sm:h-7 fill-navy ml-0.5" strokeWidth={1.5} />
                </div>
                <span className="mt-3.5 text-xs font-bold text-white drop-shadow">
                  Putar Profil &amp; Narasi ({formatClock(duration)})
                </span>
              </button>
            )}
          </div>

          {/* Player Control Strip */}
          <div className="w-full bg-navy-dark text-white px-3.5 py-2.5 flex items-center gap-2 border-t border-white/10">
            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={paused ? 'Putar' : 'Jeda'}
              className="min-w-[40px] min-h-[40px] rounded-lg bg-gold-warm hover:bg-gold text-navy-dark flex items-center justify-center shrink-0 transition-colors"
            >
              {paused ? (
                <Play className="w-3.5 h-3.5 fill-navy-dark ml-0.5" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Pause className="w-3.5 h-3.5 fill-navy-dark" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={handleRestart}
              aria-label="Ulangi dari awal"
              title="Ulangi dari awal"
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-stone-200 flex items-center justify-center shrink-0 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>

            <span className="text-[10.5px] font-mono text-stone-300 tabular-nums shrink-0">
              {formatClock(currentTime)}
            </span>
            <div className="relative flex-1 flex items-center min-w-[60px]">
              <div className="w-full h-1.5 rounded-full bg-white/20 overflow-hidden pointer-events-none">
                <div
                  className="h-full bg-[#E6CAA8] transition-[width] duration-100"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={duration}
                step={0.1}
                value={currentTime}
                onChange={(e) => handleSeek(Number(e.target.value), !paused)}
                aria-label="Geser waktu video profil"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>
            <span className="text-[10.5px] font-mono text-stone-400 tabular-nums shrink-0">
              {formatClock(duration)}
            </span>

            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? 'Nyalakan suara' : 'Bisukan suara'}
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-stone-200 flex items-center justify-center shrink-0 transition-colors"
            >
              {muted ? (
                <VolumeX className="w-3.5 h-3.5 text-red-300" strokeWidth={1.75} />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-[#E6CAA8]" strokeWidth={1.75} />
              )}
            </button>
            <button
              type="button"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? 'Keluar layar penuh' : 'Layar penuh'}
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-stone-200 flex items-center justify-center shrink-0 transition-colors"
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" strokeWidth={1.75} />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.75} />
              )}
            </button>
          </div>
        </div>

        {/* Right: Context, Chapters & Standalone Link */}
        <div
          className={`${
            compact ? 'lg:col-span-6 p-5' : 'lg:col-span-7 p-6 sm:p-8'
          } flex flex-col justify-between gap-5 bg-surface-muted/35`}
        >
          <div className="space-y-4">
            <div>
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-dark">
                <Film className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Video Profil Interaktif</span>
              </div>
              <h3 className="mt-1.5 text-lg sm:text-xl font-extrabold text-navy tracking-tight">
                {senator.name} ({senator.memberCode})
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm text-ink-secondary leading-relaxed">
                Tayangan profil interaktif yang merangkum mandat suara pemilih, rekam jejak daerah,
                serta peran pada{' '}
                <span className="font-semibold text-navy">
                  {senator.alatKelengkapan.join(' & ')}
                </span>{' '}
                secara ringan dan cepat.
              </p>
            </div>

            {chapters.length > 0 && (
              <div className="space-y-2">
                <div className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-navy">
                  Babak Tayangan (Klik untuk Lompat)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {chapters.map((ch, idx) => {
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
            )}
          </div>

          <div className="pt-4 border-t border-surface-border flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-ink-muted">
              Pintasan di layar penuh: <strong className="text-navy">Spasi</strong> Jeda/Putar ·{' '}
              <strong className="text-navy">R</strong> Ulangi
            </span>
            <a
              href={htmlUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-surface-border bg-white hover:bg-surface-muted text-xs font-bold text-navy transition-colors"
            >
              <span>Buka Tab Penuh</span>
              <ExternalLink className="w-3.5 h-3.5 text-gold-dark" strokeWidth={1.75} />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
