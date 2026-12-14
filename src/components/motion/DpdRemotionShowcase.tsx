'use client';

import { useRef, useState } from 'react';
import { Player, type PlayerRef } from '@remotion/player';
import { Play, Pause, Film } from 'lucide-react';
import { DpdMotionComposition } from './DpdMotionComposition';
import type { Senator } from '@/types/portal';

const CHAPTERS = [
  { label: '01 Identitas Resmi', frame: 0 },
  { label: '02 Wilayah 6 Kab/Kota', frame: 120 },
  { label: '03 4 Senator PBD', frame: 240 },
];

export function DpdRemotionShowcase({ senators }: { senators: Senator[] }) {
  const playerRef = useRef<PlayerRef>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [activeChapter, setActiveChapter] = useState(0);

  function jumpToChapter(index: number, frame: number) {
    setActiveChapter(index);
    playerRef.current?.seekTo(frame);
    playerRef.current?.play();
    setIsPlaying(true);
  }

  function togglePlay() {
    if (!playerRef.current) return;
    if (isPlaying) {
      playerRef.current.pause();
      setIsPlaying(false);
    } else {
      playerRef.current.play();
      setIsPlaying(true);
    }
  }

  return (
    <div className="bg-white rounded-3xl border border-surface-border shadow-elevated overflow-hidden">
      {/* Header Bar */}
      <div className="px-6 py-4 bg-surface-muted border-b border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-navy text-gold-warm flex items-center justify-center shrink-0">
            <Film className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div>
            <div className="text-xs font-semibold text-gold-dark">
              Tayangan Interaktif Kelembagaan
            </div>
            <div className="font-serif text-base font-semibold text-navy">
              Profil Visual DPD RI Provinsi Papua Barat Daya
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {CHAPTERS.map((chap, idx) => (
            <button
              key={chap.label}
              type="button"
              onClick={() => jumpToChapter(idx, chap.frame)}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                activeChapter === idx
                  ? 'bg-navy text-white'
                  : 'bg-white border border-surface-border text-ink-secondary hover:text-navy'
              }`}
            >
              {chap.label}
            </button>
          ))}
          <button
            type="button"
            onClick={togglePlay}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-light border border-gold/30 text-gold-dark text-[11px] font-bold hover:bg-gold/15 transition-colors"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Jeda</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span>Putar</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Responsive 16:9 Remotion Player */}
      <div className="relative w-full aspect-[16/9] bg-navy-dark">
        <Player
          ref={playerRef}
          component={DpdMotionComposition}
          inputProps={{ senators }}
          durationInFrames={360}
          compositionWidth={1280}
          compositionHeight={720}
          fps={30}
          autoPlay
          loop
          controls
          clickToPlay
          acknowledgeRemotionLicense
          style={{
            width: '100%',
            height: '100%',
          }}
        />
      </div>
    </div>
  );
}
