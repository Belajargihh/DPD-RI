import { ShieldCheck, Clock, MapPin } from 'lucide-react';
import { AspirationForm } from '@/components/aspirations/AspirationForm';
import { MotionHero } from '@/components/motion/MotionPrimitives';

export const metadata = {
  title: 'Layanan Aspirasi Online',
  description:
    'Sampaikan aspirasi, pengaduan kebijakan publik, atau permohonan audiensi kepada Kantor DPD RI Provinsi Papua Barat Daya.',
};

export default function AspirasiPage() {
  return (
    <div className="bg-surface-muted/70 min-h-screen">
      <section className="bg-white bg-civic-grid border-b border-surface-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <MotionHero className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-dark">
              <span className="w-6 h-[2px] bg-gold" />
              <span>Layanan Publik Digital 24/7</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-navy tracking-[-0.03em]">
              Sampaikan Aspirasi Masyarakat
            </h1>
            <p className="text-sm sm:text-base text-ink-secondary leading-relaxed">
              Kanal resmi penyampaian aspirasi warga dari Kota Sorong, Kab. Sorong, Sorong Selatan,
              Raja Ampat, Tambrauw, dan Maybrat tanpa harus datang langsung ke Kota Sorong.
            </p>
          </MotionHero>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <MotionHero delay={0.07} className="lg:col-span-8">
            <AspirationForm />
          </MotionHero>

          <MotionHero delay={0.14} className="lg:col-span-4 space-y-5 lg:sticky lg:top-28">
            <div className="p-6 bg-white border border-surface-border rounded-2xl shadow-card space-y-4">
              <div className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-gold-dark">
                Tahapan Resmi
              </div>
              <h2 className="text-base font-extrabold text-navy">Alur Tindak Lanjut</h2>
              <ol className="space-y-3.5 text-xs sm:text-sm text-ink-secondary">
                {[
                  'Pengirim langsung menerima kode tiket unik otomatis setelah formulir terkirim.',
                  'Staf Humas & Aspirasi memverifikasi kelengkapan data dan lokasi wilayah.',
                  'Aspirasi diteruskan ke Anggota DPD RI / Komite I–IV sesuai bidang isu.',
                  'Catatan progres resmi dapat dipantau langsung di halaman Lacak Tiket.',
                ].map((step, i) => (
                  <li key={i} className="flex gap-3 items-start">
                    <span className="w-6 h-6 rounded-full bg-navy-subtle text-navy text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums">
                      {i + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="p-6 bg-navy text-white rounded-2xl shadow-card space-y-3.5 text-xs">
              <div className="flex items-center gap-2 font-bold text-gold uppercase tracking-wider text-[11px]">
                <ShieldCheck className="w-4 h-4" strokeWidth={1.75} />
                <span>Privasi &amp; Keamanan Data</span>
              </div>
              <p className="text-stone-300 leading-relaxed">
                Nomor HP dan identitas pengirim dilindungi oleh kebijakan keamanan database dan
                tidak pernah ditampilkan pada halaman pelacakan publik.
              </p>
              <div className="pt-3 border-t border-white/15 space-y-2 text-stone-200">
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-gold" strokeWidth={1.5} />
                  <span>Verifikasi admin: maks. 2 hari kerja</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-gold" strokeWidth={1.5} />
                  <span>Mencakup 6 Kab/Kota Papua Barat Daya</span>
                </div>
              </div>
            </div>
          </MotionHero>
        </div>
      </section>
    </div>
  );
}
