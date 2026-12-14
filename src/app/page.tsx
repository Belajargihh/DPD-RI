import { getPosts, getSenators } from '@/lib/data/store';
import { OfficeHeroBanner } from '@/components/motion/OfficeHeroBanner';
import { HomeOnePageSections } from '@/components/portal/HomeOnePageSections';

export const revalidate = 60;

export default async function HomePage() {
  const [posts, senators] = await Promise.all([getPosts(), getSenators()]);

  const institutionalFacts = [
    {
      metric: String(senators.length).padStart(2, '0'),
      label: 'Anggota DPD RI',
      detail: 'Nomor Anggota B-149 s.d. B-152',
    },
    {
      metric: '06',
      label: 'Kabupaten & Kota',
      detail: 'Daerah Pemilihan Papua Barat Daya',
    },
    {
      metric: String(posts.length).padStart(2, '0'),
      label: 'Publikasi Resmi',
      detail: 'Berita, reses, dan dokumentasi Humas',
    },
    {
      metric: 'Kota Sorong',
      label: 'Kantor Perwakilan',
      detail: 'Senin s.d. Jumat, 08.00 - 16.30 WIT',
    },
  ];

  return (
    <div className="bg-white">
      {/* 1. Editorial Hero (#beranda) */}
      <OfficeHeroBanner />

      {/* 2. Grounded Institutional Fact Bar (Real Constitutional & Database Facts Only) */}
      <section aria-label="Ringkasan Kelembagaan" className="border-b border-surface-border bg-surface-muted">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-surface-border">
            {institutionalFacts.map((fact) => (
              <div key={fact.label} className="py-5 sm:py-6 sm:px-6 first:sm:pl-0 last:sm:pr-0">
                <dt className="text-xs font-semibold text-ink-muted">{fact.label}</dt>
                <dd className="mt-1 font-serif text-2xl sm:text-[26px] font-semibold text-navy tracking-tight tabular-nums leading-snug">
                  {fact.metric}
                </dd>
                <p className="mt-1 text-xs text-ink-secondary">{fact.detail}</p>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 3. Interactive Portal Sections (#profil, #senator, #berita, #kontak) */}
      <HomeOnePageSections posts={posts} senators={senators} />
    </div>
  );
}
