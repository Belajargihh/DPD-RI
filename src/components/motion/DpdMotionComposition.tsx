'use client';

import {
  AbsoluteFill,
  Img,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { PBD_REGENCIES } from '@/lib/constants';
import type { Senator } from '@/types/portal';

const COFFEE_DARK = '#261613';
const COFFEE_MAIN = '#3E2723';
const CARAMEL = '#C89F74';
const CREAM = '#FAF8F6';

function SceneIdentity() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoScale = spring({
    frame,
    fps,
    config: { damping: 16, stiffness: 110 },
  });

  const ringRotate = interpolate(frame, [0, 120], [0, 45]);
  const lineScale = spring({
    frame: frame - 16,
    fps,
    config: { damping: 20, stiffness: 120 },
  });
  const titleY = interpolate(
    spring({ frame: frame - 10, fps, config: { damping: 18, stiffness: 110 } }),
    [0, 1],
    [36, 0]
  );
  const titleOpacity = interpolate(frame, [8, 24], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const subOpacity = interpolate(frame, [24, 42], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COFFEE_DARK,
        justifyContent: 'center',
        alignItems: 'center',
        fontFamily: 'var(--font-plus-jakarta), system-ui, sans-serif',
      }}
    >
      {/* Subtle architectural grid */}
      <AbsoluteFill
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.045) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Logo & rotating caramel crest ring */}
      <div
        style={{
          position: 'relative',
          width: 176,
          height: 176,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transform: `scale(${logoScale})`,
          marginBottom: 28,
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '9999px',
            border: `2px dashed ${CARAMEL}`,
            opacity: 0.65,
            transform: `rotate(${ringRotate}deg)`,
          }}
        />
        <div
          style={{
            width: 146,
            height: 146,
            borderRadius: '9999px',
            backgroundColor: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 18px 45px rgba(0,0,0,0.35)',
            padding: 18,
          }}
        >
          <Img
            src="/images/logo-dpd.png"
            alt="Logo DPD RI"
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </div>
      </div>

      {/* Masked Headline */}
      <div style={{ overflow: 'hidden', textAlign: 'center', padding: '0 48px' }}>
        <div
          style={{
            color: CARAMEL,
            fontSize: 18,
            fontWeight: 700,
            letterSpacing: '0.26em',
            textTransform: 'uppercase',
            opacity: titleOpacity,
            transform: `translateY(${titleY}px)`,
            marginBottom: 12,
          }}
        >
          PORTAL RESMI KELEMBAGAAN
        </div>
        <div
          style={{
            color: '#FFFFFF',
            fontSize: 50,
            fontWeight: 800,
            letterSpacing: '-0.02em',
            lineHeight: 1.12,
            opacity: titleOpacity,
            transform: `translateY(${titleY}px)`,
          }}
        >
          DPD RI PROVINSI PAPUA BARAT DAYA
        </div>
      </div>

      {/* Divider */}
      <div
        style={{
          width: 240,
          height: 3,
          backgroundColor: CARAMEL,
          marginTop: 22,
          marginBottom: 20,
          borderRadius: 99,
          transform: `scaleX(${lineScale})`,
        }}
      />

      {/* Subtitle */}
      <div
        style={{
          color: '#E7DFD7',
          fontSize: 22,
          fontWeight: 500,
          opacity: subOpacity,
          letterSpacing: '0.01em',
        }}
      >
        Menghubungkan Aspirasi 6 Kabupaten &amp; Kota Secara Transparan
      </div>
    </AbsoluteFill>
  );
}

function SceneRegions() {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const photoScale = interpolate(frame, [0, 120], [1.0, 1.08]);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: CREAM,
        fontFamily: 'var(--font-plus-jakarta), system-ui, sans-serif',
        flexDirection: 'row',
      }}
    >
      {/* Left: Office Photo Panel */}
      <div style={{ width: '46%', height: '100%', position: 'relative', overflow: 'hidden' }}>
        <Img
          src="/images/kantor-hero.jpg"
          alt="Kantor DPD RI"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${photoScale})`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(180deg, rgba(38,22,19,0.2) 0%, rgba(38,22,19,0.85) 100%)',
          }}
        />
        <div style={{ position: 'absolute', bottom: 44, left: 40, right: 40, color: '#FFFFFF' }}>
          <div
            style={{
              fontSize: 14,
              fontWeight: 700,
              color: CARAMEL,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
            }}
          >
            KANTOR PERWAKILAN DAERAH
          </div>
          <div style={{ fontSize: 32, fontWeight: 800, marginTop: 8, lineHeight: 1.18 }}>
            Melayani Masyarakat dari Kota Sorong
          </div>
        </div>
      </div>

      {/* Right: 6 Regencies Grid */}
      <div
        style={{
          width: '54%',
          height: '100%',
          padding: '58px 54px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            fontSize: 15,
            fontWeight: 800,
            color: '#7C5633',
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            marginBottom: 10,
          }}
        >
          CAKUPAN WILAYAH DAPIL PBD
        </div>
        <div
          style={{
            fontSize: 38,
            fontWeight: 800,
            color: COFFEE_MAIN,
            letterSpacing: '-0.025em',
            lineHeight: 1.15,
            marginBottom: 28,
          }}
        >
          6 Wilayah Administrasi Papua Barat Daya
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 16,
          }}
        >
          {PBD_REGENCIES.map((regency, idx) => {
            const p = spring({
              frame: frame - idx * 7 - 8,
              fps,
              config: { damping: 16, stiffness: 120 },
            });
            return (
              <div
                key={regency}
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1.5px solid #E7DFD7',
                  borderRadius: 16,
                  padding: '18px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  opacity: p,
                  transform: `translateY(${interpolate(p, [0, 1], [18, 0])}px)`,
                  boxShadow: '0 6px 18px rgba(62,39,35,0.06)',
                }}
              >
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 10,
                    backgroundColor: '#F6F1EC',
                    color: COFFEE_MAIN,
                    fontSize: 14,
                    fontWeight: 800,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  0{idx + 1}
                </div>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#1D1512' }}>{regency}</div>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
}

function SceneSenators({ senators }: { senators: Senator[] }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerOpacity = interpolate(frame, [0, 18], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COFFEE_MAIN,
        fontFamily: 'var(--font-plus-jakarta), system-ui, sans-serif',
        padding: '54px 64px',
        justifyContent: 'space-between',
      }}
    >
      <div style={{ opacity: headerOpacity, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <div
            style={{
              fontSize: 15,
              fontWeight: 700,
              color: CARAMEL,
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
            }}
          >
            ANGGOTA DPD RI DAPIL PAPUA BARAT DAYA
          </div>
          <div style={{ fontSize: 38, fontWeight: 800, color: '#FFFFFF', marginTop: 6 }}>
            4 Senator Wakil Daerah (B-149 s.d. B-152)
          </div>
        </div>
        <div
          style={{
            padding: '10px 18px',
            borderRadius: 99,
            border: `1.5px solid ${CARAMEL}`,
            color: '#FAF8F6',
            fontSize: 15,
            fontWeight: 700,
          }}
        >
          Layanan Aspirasi Digital 24/7
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 22,
          marginTop: 28,
        }}
      >
        {senators.slice(0, 4).map((senator, idx) => {
          const p = spring({
            frame: frame - idx * 8 - 10,
            fps,
            config: { damping: 16, stiffness: 115 },
          });
          return (
            <div
              key={senator.id}
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 20,
                overflow: 'hidden',
                opacity: p,
                transform: `translateY(${interpolate(p, [0, 1], [32, 0])}px)`,
                boxShadow: '0 16px 36px rgba(0,0,0,0.28)',
              }}
            >
              <div style={{ height: 310, width: '100%', position: 'relative', overflow: 'hidden' }}>
                <Img
                  src={senator.photoUrl}
                  alt={senator.name}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }}
                />
                <div
                  style={{
                    position: 'absolute',
                    top: 14,
                    left: 14,
                    backgroundColor: 'rgba(255,255,255,0.95)',
                    color: COFFEE_MAIN,
                    fontSize: 13,
                    fontWeight: 800,
                    padding: '6px 12px',
                    borderRadius: 99,
                  }}
                >
                  {senator.committee}
                </div>
              </div>
              <div style={{ padding: '18px 18px 20px' }}>
                <div
                  style={{
                    fontSize: 18,
                    fontWeight: 800,
                    color: '#1D1512',
                    lineHeight: 1.25,
                  }}
                >
                  {senator.name}
                </div>
                <div style={{ fontSize: 13, color: '#7D7068', marginTop: 6, fontWeight: 600 }}>
                  Dapil Papua Barat Daya
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
}

export function DpdMotionComposition({ senators }: { senators: Senator[] }) {
  return (
    <AbsoluteFill style={{ backgroundColor: COFFEE_DARK }}>
      <Sequence from={0} durationInFrames={120}>
        <SceneIdentity />
      </Sequence>
      <Sequence from={120} durationInFrames={120}>
        <SceneRegions />
      </Sequence>
      <Sequence from={240} durationInFrames={120}>
        <SceneSenators senators={senators} />
      </Sequence>
    </AbsoluteFill>
  );
}
