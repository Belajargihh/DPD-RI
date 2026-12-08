import { Users, MapPinned, Landmark, ShieldCheck } from 'lucide-react';
import { getPosts, getSenators } from '@/lib/data/store';
import { OfficeHeroBanner } from '@/components/motion/OfficeHeroBanner';
import { MotionReveal } from '@/components/motion/MotionPrimitives';
import { HomeOnePageSections } from '@/components/portal/HomeOnePageSections';

export const revalidate = 60;

export default async function HomePage() {
  const [posts, senators] = await Promise.all([getPosts(), getSenators()]);

  return (
    <div className="bg-white">
      {/* 1. FULLSCREEN CRYSTAL-CLEAR HERO (#beranda) */}
      <OfficeHeroBanner />

      {/* 2. ARCHITECTURAL STATS STRIP */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-12 relative z-20">
        <MotionReveal y={18}>
          <div className="bg-white rounded-2xl border border-surface-border shadow-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-surface-border">
            {[
              {
                icon: Users,
                metric: '04',
                label: 'Senator Dapil PBD',
                sub: 'Urutan B-149 s.d. B-152',
              },
              {
                icon: MapPinned,
                metric: '06',
                label: 'Kabupaten & Kota',
                sub: 'Sorong s.d. Maybrat',
              },
              {
                icon: Landmark,
                metric: '24/7',
                label: 'Informasi Kelembagaan',
                sub: 'Akses daring dari daerah',
              },
              {
                icon: ShieldCheck,
                metric: '100%',
                label: 'Layanan Terbuka',
                sub: 'Transparan & mudah diakses',
              },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="p-5 sm:p-6 flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-navy-subtle border border-surface-border flex items-center justify-center text-navy shrink-0">
                    <Icon className="w-5 h-5" strokeWidth={1.5} />
                  </div>
                  <div>
                    <div className="text-2xl font-extrabold text-navy tracking-tight tabular-nums leading-none">
                      {stat.metric}
                    </div>
                    <div className="mt-1.5 text-xs font-bold text-ink">{stat.label}</div>
                    <div className="text-[11px] text-ink-muted">{stat.sub}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </MotionReveal>
      </section>

      {/* 3. SINGLE-PAGE INTERACTIVE SECTIONS (#profil, #senator, #berita, #kontak) */}
      <HomeOnePageSections posts={posts} senators={senators} />
    </div>
  );
}
