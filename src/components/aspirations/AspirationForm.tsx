'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { EASE_EXECUTIVE } from '@/components/motion/MotionPrimitives';
import {
  CheckCircle2,
  Upload,
  AlertCircle,
  Loader2,
  ArrowUpRight,
} from 'lucide-react';
import { aspirationFormSchema, type AspirationFormValues } from '@/lib/validation';
import { ASPIRATION_CATEGORIES, PBD_REGENCIES } from '@/lib/constants';
import type { Aspiration } from '@/types/portal';

const INPUT_CLASS =
  'w-full px-4 py-3 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl text-ink placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-navy/15 focus:border-navy transition-all';

export function AspirationForm({
  onClose,
  embedded = false,
}: {
  onClose?: () => void;
  embedded?: boolean;
} = {}) {
  const [attachment, setAttachment] = useState<File | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<Aspiration | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AspirationFormValues>({
    resolver: zodResolver(aspirationFormSchema),
    defaultValues: {
      senderName: '',
      senderContact: '',
      regency: undefined,
      category: undefined,
      subject: '',
      description: '',
      website: '',
    },
  });

  async function onSubmit(values: AspirationFormValues) {
    setServerError(null);

    if (attachment && attachment.size > 5 * 1024 * 1024) {
      setServerError('Ukuran file lampiran maksimal 5 MB.');
      return;
    }

    const formData = new FormData();
    formData.append('senderName', values.senderName);
    formData.append('senderContact', values.senderContact ?? '');
    formData.append('regency', values.regency);
    formData.append('category', values.category);
    formData.append('subject', values.subject);
    formData.append('description', values.description);
    formData.append('website', values.website ?? '');
    if (attachment) {
      formData.append('attachment', attachment);
    }

    try {
      const res = await fetch('/api/aspirations', {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        setServerError(json.error ?? 'Gagal mengirim aspirasi. Periksa kembali isian Anda.');
        return;
      }
      setSubmitted(json.data as Aspiration);
      reset();
      setAttachment(null);
    } catch {
      setServerError('Koneksi terputus. Silakan coba kirim ulang.');
    }
  }

  if (submitted) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: EASE_EXECUTIVE }}
        className={
          embedded
            ? 'space-y-6 py-2'
            : 'p-7 sm:p-9 bg-white border border-surface-border rounded-2xl shadow-elevated space-y-6'
        }
      >
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-status-green flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" strokeWidth={1.75} />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-status-green">
              Aspirasi Berhasil Diterima
            </span>
            <h2 className="mt-1 text-xl sm:text-2xl font-extrabold text-navy tracking-tight">
              Terima Kasih, Aspirasi Anda Telah Masuk
            </h2>
            <p className="mt-2 text-sm text-ink-secondary leading-relaxed">
              Laporan Anda dengan perihal <strong className="text-ink">&ldquo;{submitted.subject}&rdquo;</strong>{' '}
              telah tercatat di Sekretariat Kantor Perwakilan DPD RI Provinsi Papua Barat Daya.
              Staf kami akan meninjau dan menindaklanjuti sesuai prosedur serta menghubungi Anda
              melalui kontak yang dicantumkan apabila diperlukan.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2 border-t border-surface-border">
          <button
            type="button"
            onClick={() => setSubmitted(null)}
            className="px-5 py-2.5 bg-navy hover:bg-navy-light text-white rounded-xl text-sm font-semibold transition-colors"
          >
            Kirim Aspirasi Lain
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 border border-surface-border rounded-xl text-sm font-semibold text-ink hover:bg-surface-muted transition-colors"
            >
              Tutup
            </button>
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className={
        embedded
          ? 'space-y-5'
          : 'p-6 sm:p-8 bg-white border border-surface-border rounded-2xl shadow-card space-y-6'
      }
      noValidate
    >
      {!embedded && (
        <div className="pb-4 border-b border-surface-border">
          <h2 className="text-lg font-extrabold text-navy tracking-tight">
            Formulir Penyampaian Aspirasi
          </h2>
          <p className="text-xs sm:text-sm text-ink-secondary mt-1">
            Lengkapi informasi di bawah ini dengan jelas agar staf sekretariat dapat meneruskan
            aspirasi ke komite yang tepat.
          </p>
        </div>
      )}

      {/* Honeypot anti-spam tersembunyi */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
      </div>

      {serverError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3 text-sm text-status-red">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" strokeWidth={1.5} />
          <span>{serverError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label htmlFor="senderName" className="block text-xs font-bold uppercase tracking-wider text-navy mb-2">
            Nama Lengkap <span className="text-status-red">*</span>
          </label>
          <input
            id="senderName"
            type="text"
            placeholder="Contoh: Yohanes Kambu"
            {...register('senderName')}
            className={INPUT_CLASS}
          />
          {errors.senderName && (
            <p className="mt-1.5 text-xs font-medium text-status-red">{errors.senderName.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="senderContact" className="block text-xs font-bold uppercase tracking-wider text-navy mb-2">
            No. HP / WhatsApp / NIK <span className="text-ink-muted font-normal normal-case">(Opsional)</span>
          </label>
          <input
            id="senderContact"
            type="text"
            placeholder="0812-xxxx-xxxx"
            {...register('senderContact')}
            className={INPUT_CLASS}
          />
          <p className="mt-1.5 text-[11px] text-ink-muted">
            Dirahasiakan &amp; tidak pernah tampil di halaman lacak publik.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label htmlFor="regency" className="block text-xs font-bold uppercase tracking-wider text-navy mb-2">
            Wilayah Kabupaten / Kota <span className="text-status-red">*</span>
          </label>
          <select id="regency" {...register('regency')} defaultValue="" className={INPUT_CLASS}>
            <option value="" disabled>
              Pilih wilayah di Papua Barat Daya
            </option>
            {PBD_REGENCIES.map((reg) => (
              <option key={reg} value={reg}>
                {reg}
              </option>
            ))}
          </select>
          {errors.regency && (
            <p className="mt-1.5 text-xs font-medium text-status-red">{errors.regency.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="category" className="block text-xs font-bold uppercase tracking-wider text-navy mb-2">
            Kategori Isu <span className="text-status-red">*</span>
          </label>
          <select id="category" {...register('category')} defaultValue="" className={INPUT_CLASS}>
            <option value="" disabled>
              Pilih kategori isu
            </option>
            {ASPIRATION_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {errors.category && (
            <p className="mt-1.5 text-xs font-medium text-status-red">{errors.category.message}</p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="subject" className="block text-xs font-bold uppercase tracking-wider text-navy mb-2">
          Judul Aspirasi / Usulan <span className="text-status-red">*</span>
        </label>
        <input
          id="subject"
          type="text"
          placeholder="Ringkas dan jelas (contoh: Perbaikan Jembatan Distrik Aifat Timur)"
          {...register('subject')}
          className={INPUT_CLASS}
        />
        {errors.subject && (
          <p className="mt-1.5 text-xs font-medium text-status-red">{errors.subject.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="description" className="block text-xs font-bold uppercase tracking-wider text-navy mb-2">
          Uraian Lengkap Aspirasi <span className="text-status-red">*</span>
        </label>
        <textarea
          id="description"
          rows={5}
          placeholder="Jelaskan lokasi spesifik (distrik/kampung), kondisi lapangan, serta harapan tindak lanjut dari DPD RI..."
          {...register('description')}
          className={INPUT_CLASS}
        />
        {errors.description && (
          <p className="mt-1.5 text-xs font-medium text-status-red">{errors.description.message}</p>
        )}
      </div>

      <div>
        <label htmlFor="attachment" className="block text-xs font-bold uppercase tracking-wider text-navy mb-2">
          Lampiran Pendukung <span className="text-ink-muted font-normal normal-case">(Opsional, PDF/JPG/PNG maks. 5 MB)</span>
        </label>
        <label
          htmlFor="attachment"
          className="flex items-center gap-3.5 px-4 py-4 border border-dashed border-slate-300 rounded-xl bg-surface-muted/60 hover:bg-navy-subtle/60 hover:border-navy/40 cursor-pointer transition-all"
        >
          <div className="w-9 h-9 rounded-lg bg-white border border-surface-border flex items-center justify-center text-navy shrink-0">
            <Upload className="w-4 h-4" strokeWidth={1.5} />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-ink truncate">
              {attachment ? attachment.name : 'Unggah surat, proposal, atau foto lapangan'}
            </div>
            <div className="text-[11px] text-ink-muted">
              Format didukung: PDF, JPG, PNG &bull; Maksimal 5 MB
            </div>
          </div>
          <input
            id="attachment"
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            className="hidden"
            onChange={(e) => setAttachment(e.target.files?.[0] ?? null)}
          />
        </label>
      </div>

      <div className="pt-4 border-t border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-xs text-ink-muted leading-relaxed">
          Aspirasi akan tercatat resmi dengan nomor tiket unik di sistem DPD RI Papua Barat Daya.
        </p>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-navy hover:bg-navy-light disabled:opacity-60 text-white text-sm font-semibold rounded-xl shadow-card transition-all shrink-0"
        >
          {isSubmitting ? (
            <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
          ) : (
            <ArrowUpRight className="w-4 h-4 text-gold" strokeWidth={1.75} />
          )}
          <span>{isSubmitting ? 'Mengirim Aspirasi...' : 'Kirim Aspirasi Sekarang'}</span>
        </button>
      </div>
    </form>
  );
}
