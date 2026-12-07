import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight, Film } from 'lucide-react';
import { getSenators } from '@/lib/data/store';
import { AlatKelengkapanTable } from '@/components/senators/AlatKelengkapanTable';
import {
  MotionHero,
  MotionStagger,
  MotionStaggerItem,
} from '@/components/motion/MotionPrimitives';

export const revalidate = 60;

export const metadata = {
  title: 'Senator Dapil Papua Barat Daya',
  description:
    'Profil lengkap 4 Anggota Dewan Perwakilan Daerah Republik Indonesia Daerah Pemilihan Provinsi Papua Barat Daya (B-149 s.d. B-152) beserta keanggotaan Alat Kelengkapan.',
};

export default async function SenatorsPage() {
  const senators = await getSenators();

  return (
    <div className="bg-white">
      <section className="bg-surface-muted/80 bg-civic-grid border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <MotionHero className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-dark">
              <span className="w-6 h-[2px] bg-gold" />
              <span>Wakil Daerah di Parlemen Nasional</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-navy tracking-[-0.03em]">
              4 Anggota DPD RI Dapil Papua Barat Daya
            </h1>
            <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
              Disusun sesuai urutan resmi Nomor Anggota <strong className="text-navy">B-149</strong>{' '}
              s.d. <strong className="text-navy">B-152</strong> beserta susunan keanggotaan{' '}
              <strong className="text-navy">Alat Kelengkapan DPD RI</strong> Tahun Sidang 2026–2027
              dan video profil interaktif senator.
            </p>
          </MotionHero>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
        <MotionStagger immediate className="grid grid-cols-1 lg:grid-cols-2 gap-7">
          {senators.map((senator) => (
            <MotionStaggerItem key={senator.id} className="flex">
              <article className="w-full group border border-surface-border rounded-2xl overflow-hidden bg-white shadow-card hover:shadow-card-hover hover:-translate-y-1 transition-all duration-300 flex flex-col sm:flex-row">
                <div className="relative w-full sm:w-56 aspect-[3/4] shrink-0 bg-surface-soft border-b sm:border-b-0 sm:border-r border-surface-border overflow-hidden">
                  <Image
                    src={senator.photoUrl}
                    alt={senator.name}
                    fill
                    sizes="(max-width: 640px) 100vw, 230px"
                    className="object-cover object-top group-hover:scale-[1.03] transition-transform duration-500"
                  />
                  <span className="absolute top-3.5 left-3.5 px-2.5 py-1 rounded-full bg-navy text-white font-mono text-[11px] font-bold shadow-sm">
                    {senator.memberCode}
                  </span>
                  <span className="absolute top-3.5 right-3.5 px-2.5 py-1 rounded-full bg-white/95 text-navy text-[11px] font-bold shadow-sm">
                    {senator.committee}
                  </span>
                  {senator.explainerHtmlUrl && (
                    <span className="absolute bottom-3 left-3.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gold text-navy-dark text-[10.5px] font-extrabold shadow-sm">
                      <Film className="w-3 h-3" strokeWidth={2} />
                      <span>Video Profil</span>
                    </span>
                  )}
                </div>
                <div className="p-6 flex flex-col justify-between flex-1">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-gold-dark">
                      {senator.memberCode} · {senator.roleTitle}
                    </p>
                    <h2 className="mt-1.5 text-xl font-extrabold text-navy tracking-tight">
                      {senator.name}
                    </h2>
                    <p className="mt-3 text-sm text-ink-secondary leading-relaxed line-clamp-3">
                      {senator.bio}
                    </p>

                    <div className="mt-4 space-y-1.5">
                      <div className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-navy">
                        Alat Kelengkapan (Alkel)
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {senator.alatKelengkapan.map((alkel) => (
                          <span
                            key={alkel}
                            className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-navy-subtle border border-navy/15 text-navy"
                          >
                            {alkel}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {senator.focusAreas.map((area) => (
                        <span
                          key={area}
                          className="px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-surface-muted border border-surface-border text-ink-secondary"
                        >
                          {area}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-surface-border">
                    <Link
                      href={`/senator/${senator.id}`}
                      className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-navy hover:text-gold-dark transition-colors"
                    >
                      <span>Lihat Profil, Alkel &amp; Video</span>
                      <ArrowUpRight className="w-4 h-4" strokeWidth={1.75} />
                    </Link>
                  </div>
                </div>
              </article>
            </MotionStaggerItem>
          ))}
        </MotionStagger>

        <AlatKelengkapanTable senators={senators} />
      </section>
    </div>
  );
}
