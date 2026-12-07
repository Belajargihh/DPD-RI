import Link from 'next/link';
import Image from 'next/image';
import {
  Building2,
  MapPin,
  Phone,
  Mail,
  Clock,
  CheckCircle2,
  ArrowUpRight,
  Users,
} from 'lucide-react';
import { OFFICE_INFO, PBD_REGENCIES } from '@/lib/constants';
import { SocialLinks } from '@/components/ui/SocialLinks';
import {
  MotionHero,
  MotionReveal,
  MotionStagger,
  MotionStaggerItem,
} from '@/components/motion/MotionPrimitives';

export const metadata = {
  title: 'Profil Kantor Perwakilan',
  description:
    'Tugas, fungsi, struktur organisasi, dan alamat resmi Kantor Perwakilan DPD RI Provinsi Papua Barat Daya di Kota Sorong.',
};

const TUGAS_FUNGSI = [
  'Menjembatani penyerapan, penghimpunan, dan penyaluran aspirasi masyarakat dari 6 kabupaten/kota di Provinsi Papua Barat Daya kepada Anggota DPD RI.',
  'Memfasilitasi pelaksanaan tugas konstitusional Anggota DPD RI selama masa reses, kunjungan kerja, dan pengawasan pelaksanaan undang-undang di daerah.',
  'Memberikan dukungan administratif, kehumasan, dokumentasi kegiatan, dan pelayanan audiensi bagi masyarakat, mahasiswa, tokoh adat, maupun instansi daerah.',
  'Menyampaikan informasi perkembangan pembahasan kebijakan daerah di tingkat nasional secara transparan kepada publik Papua Barat Daya.',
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
    jabatan: 'Subbagian Humas & Layanan Aspirasi',
    unit: 'Publikasi & Pengaduan Masyarakat',
    tugas: 'Pengelolaan portal informasi, dokumentasi kegiatan senator, verifikasi tiket aspirasi, dan jadwal audiensi.',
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
      {/* Header Halaman */}
      <section className="bg-surface-muted/80 bg-civic-grid border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <MotionHero className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-dark">
              <span className="w-6 h-[2px] bg-gold" />
              <span>Kelembagaan Daerah</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-navy tracking-[-0.03em] leading-tight">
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

      {/* Tugas & Fungsi + Wilayah Cakupan */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-6">
            <MotionHero delay={0.08}>
              <h2 className="text-xl sm:text-2xl font-extrabold text-navy tracking-tight flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-navy-subtle border border-surface-border flex items-center justify-center text-navy">
                  <Building2 className="w-4 h-4" strokeWidth={1.5} />
                </span>
                <span>Tugas &amp; Fungsi Utama</span>
              </h2>
              <p className="mt-2 text-sm text-ink-secondary leading-relaxed">
                Kantor perwakilan memberikan dukungan teknis, administratif, dan keahlian bagi
                kelancaran pelaksanaan wewenang Anggota DPD RI di daerah pemilihan.
              </p>
            </MotionHero>

            <MotionStagger immediate className="space-y-3.5">
              {TUGAS_FUNGSI.map((item, idx) => (
                <MotionStaggerItem key={idx}>
                  <div className="flex items-start gap-3.5 p-5 rounded-2xl border border-surface-border bg-white shadow-card hover:shadow-card-hover transition-shadow">
                    <CheckCircle2
                      className="w-5 h-5 text-gold-dark shrink-0 mt-0.5"
                      strokeWidth={1.75}
                    />
                    <span className="text-sm text-ink leading-relaxed">{item}</span>
                  </div>
                </MotionStaggerItem>
              ))}
            </MotionStagger>
          </div>

          <MotionHero delay={0.14} className="lg:col-span-5 space-y-6">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-surface-border shadow-card group">
              <Image
                src="/images/kantor-hero.jpg"
                alt="Kantor Perwakilan DPD RI Papua Barat Daya"
                fill
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover group-hover:scale-[1.03] transition-transform duration-500"
              />
            </div>

            <div className="p-6 rounded-2xl border border-surface-border bg-surface-muted space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-[0.12em] text-navy">
                  6 Wilayah Cakupan PBD
                </h3>
                <span className="text-xs font-bold text-gold-dark">Dapil PBD</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {PBD_REGENCIES.map((regency) => (
                  <div
                    key={regency}
                    className="px-3.5 py-2.5 rounded-xl bg-white border border-surface-border text-xs font-semibold text-ink shadow-sm"
                  >
                    {regency}
                  </div>
                ))}
              </div>
            </div>
          </MotionHero>
        </div>
      </section>

      {/* Struktur Organisasi */}
      <section className="bg-surface-muted border-y border-surface-border py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <MotionReveal className="mb-8">
            <h2 className="text-xl sm:text-2xl font-extrabold text-navy tracking-tight flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-white border border-surface-border flex items-center justify-center text-navy">
                <Users className="w-4 h-4" strokeWidth={1.5} />
              </span>
              <span>Struktur Organisasi Kantor</span>
            </h2>
            <p className="mt-2 text-sm text-ink-secondary">
              Pembagian unit kerja pendukung operasional di Kantor Perwakilan Kota Sorong.
            </p>
          </MotionReveal>

          <MotionStagger className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {STRUKTUR_KANTOR.map((unit) => (
              <MotionStaggerItem key={unit.jabatan}>
                <div className="h-full p-6 bg-white border border-surface-border rounded-2xl shadow-card hover:shadow-card-hover hover:-translate-y-0.5 transition-all duration-300">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-gold-dark">
                      {unit.unit}
                    </span>
                    <span className="text-xs font-extrabold text-stone-300 tabular-nums">
                      {unit.code}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-navy">{unit.jabatan}</h3>
                  <p className="mt-2 text-sm text-ink-secondary leading-relaxed">{unit.tugas}</p>
                </div>
              </MotionStaggerItem>
            ))}
          </MotionStagger>
        </div>
      </section>

      {/* Alamat & Peta Lokasi */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <MotionReveal className="lg:col-span-5 flex">
            <div className="w-full p-7 border border-surface-border rounded-2xl bg-white shadow-card flex flex-col justify-between space-y-6">
              <div className="space-y-5">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-gold-dark">
                    Kunjungan &amp; Audiensi
                  </span>
                  <h2 className="mt-1 text-xl font-extrabold text-navy">
                    Informasi Kontak &amp; Lokasi
                  </h2>
                </div>
                <div className="space-y-3.5 text-sm text-ink-secondary">
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-gold-dark shrink-0 mt-1" strokeWidth={1.5} />
                    <span>{OFFICE_INFO.address}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Phone className="w-4 h-4 text-gold-dark shrink-0" strokeWidth={1.5} />
                    <span>{OFFICE_INFO.phone}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail className="w-4 h-4 text-gold-dark shrink-0" strokeWidth={1.5} />
                    <span>{OFFICE_INFO.email}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Clock className="w-4 h-4 text-gold-dark shrink-0" strokeWidth={1.5} />
                    <span>{OFFICE_INFO.hours}</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-surface-border space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-navy">
                    Media Sosial Resmi
                  </div>
                  <SocialLinks variant="light" />
                </div>
              </div>

              <div className="pt-5 border-t border-surface-border space-y-2.5">
                <p className="text-xs text-ink-muted leading-relaxed">
                  Mahasiswa, organisasi masyarakat, maupun instansi dapat mengajukan permohonan
                  audiensi atau aspirasi secara daring.
                </p>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <Link
                    href="/aspirasi"
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 bg-navy hover:bg-navy-light text-white text-xs font-semibold rounded-xl transition-colors"
                  >
                    <span>Ajukan Aspirasi</span>
                    <ArrowUpRight className="w-4 h-4 text-gold" strokeWidth={1.75} />
                  </Link>
                  <a
                    href={OFFICE_INFO.mapsDirectUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-3 border border-surface-border hover:bg-surface-muted text-navy text-xs font-semibold rounded-xl transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5 text-gold-dark" strokeWidth={1.75} />
                    <span>Buka Google Maps</span>
                  </a>
                </div>
              </div>
            </div>
          </MotionReveal>

          <MotionReveal delay={0.1} className="lg:col-span-7 flex">
            <div className="w-full border border-surface-border rounded-2xl overflow-hidden min-h-[380px] bg-surface-muted shadow-card">
              <iframe
                title="Peta Lokasi Kantor DPD RI Provinsi Papua Barat Daya"
                src={OFFICE_INFO.mapsEmbedUrl}
                className="w-full h-full min-h-[380px] border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </MotionReveal>
        </div>
      </section>
    </div>
  );
}
