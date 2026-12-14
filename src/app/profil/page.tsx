import Image from 'next/image';
import { MapPin, Phone, Mail, Clock, ArrowUpRight } from 'lucide-react';
import { OFFICE_INFO, PBD_REGENCIES } from '@/lib/constants';
import { SocialLinks } from '@/components/ui/SocialLinks';
import { MotionHero, MotionReveal } from '@/components/motion/MotionPrimitives';

export const metadata = {
  title: 'Profil Kantor Perwakilan',
  description:
    'Tugas, fungsi, struktur organisasi, dan alamat resmi Kantor Perwakilan DPD RI Provinsi Papua Barat Daya di Kota Sorong.',
};

const TUGAS_FUNGSI = [
  {
    code: '01',
    text: 'Menjembatani penyerapan, penghimpunan, dan penyaluran aspirasi masyarakat dari 6 kabupaten dan kota di Provinsi Papua Barat Daya kepada Anggota DPD RI.',
  },
  {
    code: '02',
    text: 'Memfasilitasi pelaksanaan tugas konstitusional Anggota DPD RI selama masa reses, kunjungan kerja, dan pengawasan pelaksanaan undang-undang di daerah.',
  },
  {
    code: '03',
    text: 'Memberikan dukungan administratif, kehumasan, dokumentasi kegiatan, dan pelayanan audiensi bagi masyarakat, mahasiswa, tokoh adat, maupun instansi daerah.',
  },
  {
    code: '04',
    text: 'Menyampaikan informasi perkembangan pembahasan kebijakan daerah di tingkat nasional secara transparan kepada publik Papua Barat Daya.',
  },
];

const STRUKTUR_KANTOR = [
  {
    code: '01',
    jabatan: 'Kepala Kantor Perwakilan',
    unit: 'Pimpinan Sekretariat Daerah',
    tugas: 'Koordinasi operasional kantor, tata kelola kepegawaian, dan hubungan antar-lembaga.',
  },
  {
    code: '02',
    jabatan: 'Subbagian Tata Usaha & Umum',
    unit: 'Administrasi & Keuangan',
    tugas: 'Pengelolaan persuratan resmi, sarana prasarana kantor, dan dukungan logistik reses.',
  },
  {
    code: '03',
    jabatan: 'Subbagian Humas & Protokol',
    unit: 'Publikasi & Pelayanan Publik',
    tugas: 'Pengelolaan portal informasi, dokumentasi kegiatan senator, publikasi kelembagaan, dan jadwal audiensi.',
  },
  {
    code: '04',
    jabatan: 'Tenaga Ahli & Staf Pendukung',
    unit: 'Dukungan Substansi Komite & Alat Kelengkapan',
    tugas: 'Penyusunan resume isu strategis daerah dan bahan rapat kerja senator di tingkat pusat.',
  },
];

export default function ProfilPage() {
  return (
    <div className="bg-white">
      {/* Header Halaman (No background grid) */}
      <section className="bg-surface-muted border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <MotionHero className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2.5 text-xs font-semibold text-gold-dark">
              <span className="w-6 h-[2px] bg-gold" aria-hidden="true" />
              <span>Kelembagaan Daerah</span>
            </div>
            <h1 className="font-serif text-[clamp(1.85rem,3.6vw,2.75rem)] font-semibold text-navy leading-tight">
              Profil Kantor Perwakilan DPD RI Provinsi Papua Barat Daya
            </h1>
            <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
              Hadir di Kota Sorong sebagai perpanjangan tangan Sekretariat Jenderal DPD RI untuk
              memperkuat pelayanan konstitusional dan menjamin keterhubungan aspirasi masyarakat
              Papua Barat Daya dengan parlemen nasional.
            </p>
          </MotionHero>
        </div>
      </section>

      {/* Tugas & Fungsi + Foto & Cakupan Wilayah */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="pb-4 border-b border-navy/15">
              <h2 className="font-serif text-2xl font-semibold text-navy">Tugas &amp; Fungsi Utama</h2>
              <p className="mt-1.5 text-sm text-ink-secondary leading-relaxed">
                Kantor perwakilan memberikan dukungan teknis, administratif, dan keahlian bagi
                kelancaran pelaksanaan wewenang Anggota DPD RI di daerah pemilihan.
              </p>
            </div>

            <ol className="divide-y divide-surface-border">
              {TUGAS_FUNGSI.map((item) => (
                <li key={item.code} className="py-5 flex items-start gap-4">
                  <span className="font-serif text-xl font-semibold text-gold-dark tabular-nums shrink-0 leading-none pt-0.5">
                    {item.code}
                  </span>
                  <span className="text-sm text-ink leading-relaxed">{item.text}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-surface-border bg-surface-soft">
              <Image
                src="/images/kantor-hero.jpg"
                alt="Kantor Perwakilan DPD RI Papua Barat Daya"
                fill
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover"
                priority
              />
            </div>

            <div className="p-6 rounded-xl border border-surface-border bg-surface-muted space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-navy">6 Wilayah Cakupan Dapil</h3>
                <span className="text-xs font-semibold text-gold-dark">Papua Barat Daya</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {PBD_REGENCIES.map((regency) => (
                  <div
                    key={regency}
                    className="px-3 py-2 rounded-lg bg-white border border-surface-border text-xs font-semibold text-ink"
                  >
                    {regency}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Struktur Organisasi */}
      <section className="bg-surface-muted border-y border-surface-border py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <MotionReveal>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-navy">
              Struktur Organisasi Kantor
            </h2>
            <p className="mt-1.5 text-sm text-ink-secondary">
              Pembagian unit kerja pendukung operasional di Kantor Perwakilan Kota Sorong.
            </p>
          </MotionReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {STRUKTUR_KANTOR.map((unit) => (
              <div
                key={unit.jabatan}
                className="p-6 bg-white border border-surface-border rounded-xl space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-gold-dark">{unit.unit}</span>
                  <span className="font-serif text-sm font-semibold text-ink-muted tabular-nums">
                    {unit.code}
                  </span>
                </div>
                <h3 className="font-serif text-lg font-semibold text-navy">{unit.jabatan}</h3>
                <p className="text-sm text-ink-secondary leading-relaxed">{unit.tugas}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Alamat & Peta Lokasi */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 p-6 sm:p-7 border border-surface-border rounded-xl bg-white flex flex-col justify-between space-y-6">
            <div className="space-y-5">
              <div>
                <span className="text-xs font-semibold text-gold-dark">Kunjungan &amp; Audiensi</span>
                <h2 className="mt-1 font-serif text-2xl font-semibold text-navy">
                  Informasi Kontak &amp; Lokasi
                </h2>
              </div>
              <div className="space-y-3.5 text-sm text-ink-secondary">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-gold-dark shrink-0 mt-1" strokeWidth={1.5} aria-hidden="true" />
                  <span>{OFFICE_INFO.address}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-gold-dark shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <span>{OFFICE_INFO.phone}</span>
                </div>
                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-gold-dark shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <a href={`mailto:${OFFICE_INFO.email}`} className="hover:text-navy underline-offset-4 hover:underline">
                    {OFFICE_INFO.email}
                  </a>
                </div>
                <div className="flex items-center gap-3">
                  <Clock className="w-4 h-4 text-gold-dark shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  <span>{OFFICE_INFO.hours}</span>
                </div>
              </div>

              <div className="pt-4 border-t border-surface-border space-y-2.5">
                <div className="text-xs font-semibold text-navy">Media Sosial Resmi</div>
                <SocialLinks variant="light" />
              </div>
            </div>

            <div className="pt-5 border-t border-surface-border space-y-3">
              <p className="text-xs text-ink-muted leading-relaxed">
                Kunjungi kantor perwakilan pada jam operasional untuk keperluan audiensi atau
                informasi kelembagaan.
              </p>
              <a
                href={OFFICE_INFO.mapsDirectUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-3 bg-navy hover:bg-navy-light text-white text-xs font-semibold rounded-lg transition-colors"
              >
                <span>Buka Google Maps</span>
                <ArrowUpRight className="w-4 h-4 text-gold-warm" strokeWidth={1.75} aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="w-full h-full border border-surface-border rounded-xl overflow-hidden min-h-[380px] bg-surface-muted">
              <iframe
                title="Peta Lokasi Kantor DPD RI Provinsi Papua Barat Daya"
                src={OFFICE_INFO.mapsEmbedUrl}
                className="w-full h-full min-h-[380px] border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
