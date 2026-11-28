import { Suspense } from 'react';
import { TicketTracker } from '@/components/aspirations/TicketTracker';
import { MotionHero } from '@/components/motion/MotionPrimitives';

export const metadata = {
  title: 'Lacak Status Tiket Aspirasi',
  description:
    'Pantau perkembangan penanganan aspirasi masyarakat secara transparan menggunakan kode tiket unik DPD RI Papua Barat Daya.',
};

export default function LacakPage() {
  return (
    <div className="bg-surface-muted/70 min-h-screen">
      <section className="bg-white bg-civic-grid border-b border-surface-border">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <MotionHero className="space-y-3">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-gold-dark">
              <span className="w-6 h-[2px] bg-gold" />
              <span>Transparansi Layanan Publik</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-navy tracking-[-0.03em]">
              Lacak Status Tiket Aspirasi
            </h1>
            <p className="text-sm sm:text-base text-ink-secondary max-w-2xl leading-relaxed">
              Masukkan kode tiket unik Anda untuk melihat tahapan proses dan catatan resmi tindak
              lanjut dari Sekretariat DPD RI Provinsi Papua Barat Daya.
            </p>
          </MotionHero>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
        <MotionHero delay={0.08}>
          <Suspense
            fallback={
              <div className="p-8 bg-white border border-surface-border rounded-2xl shadow-card text-sm text-ink-secondary">
                Memuat panel pelacakan tiket...
              </div>
            }
          >
            <TicketTracker />
          </Suspense>
        </MotionHero>
      </section>
    </div>
  );
}
