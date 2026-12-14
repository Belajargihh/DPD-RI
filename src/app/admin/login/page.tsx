'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Lock, AlertCircle, Loader2, ArrowLeft } from 'lucide-react';

const INTERNAL_MODULES = [
  'Publikasi berita resmi & dokumentasi foto Humas',
  'Pembaruan profil & alat kelengkapan 4 Senator PBD',
  'Pemantauan aset inventaris kantor (BMN) & ekspor laporan',
  'Jadwal piket kebersihan ruangan & kendali Display TV lobi',
];

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('papua.baratdaya@dpd.go.id');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? 'Gagal masuk. Periksa kembali email dan kata sandi.');
        setLoading(false);
        return;
      }
      router.push('/admin');
      router.refresh();
    } catch {
      setError('Gagal menghubungi server autentikasi. Coba beberapa saat lagi.');
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface-muted grid grid-cols-1 lg:grid-cols-12">
      {/* Left Institutional Panel */}
      <aside className="lg:col-span-5 bg-navy-dark text-white px-6 py-10 sm:px-10 lg:px-12 lg:py-14 flex flex-col justify-between gap-10 border-b-2 lg:border-b-0 lg:border-r-2 border-gold">
        <div className="space-y-8">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-lg bg-white p-1.5 flex items-center justify-center shrink-0">
              <Image
                src="/images/logo-dpd.png"
                alt="Logo DPD RI"
                width={38}
                height={38}
                className="w-full h-full object-contain"
                priority
              />
            </div>
            <div>
              <div className="text-xs font-semibold text-gold-warm">Akses Internal Sekretariat</div>
              <div className="font-serif text-base font-semibold text-white">
                DPD RI Provinsi Papua Barat Daya
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-semibold text-white leading-tight">
              Portal Staf &amp; Operasional Kantor
            </h1>
            <p className="text-sm text-stone-200 leading-relaxed max-w-md">
              Sistem manajemen internal Kantor Perwakilan DPD RI di Kota Sorong untuk mengelola
              publikasi publik dan operasional harian kantor.
            </p>
          </div>

          <ul className="space-y-2.5 text-xs sm:text-sm text-stone-200 border-t border-white/15 pt-6">
            {INTERNAL_MODULES.map((item, idx) => (
              <li key={item} className="flex items-start gap-3">
                <span className="font-serif text-gold-warm font-semibold tabular-nums">
                  0{idx + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 min-h-[44px] text-xs font-semibold text-stone-200 hover:text-gold-warm transition-colors"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Kembali ke Portal Publik</span>
          </Link>
        </div>
      </aside>

      {/* Right Sign-In Form */}
      <div className="lg:col-span-7 flex items-center justify-center px-4 py-10 sm:px-8 lg:px-12 bg-white">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-1.5 pb-5 border-b border-surface-border">
            <h2 className="font-serif text-2xl font-semibold text-navy">Masuk Akun Staf</h2>
            <p className="text-sm text-ink-secondary">
              Gunakan alamat email resmi instansi yang terdaftar pada sistem autentikasi.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs font-medium text-status-red"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-xs font-semibold text-navy">
                Email Resmi Staf
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-surface-border rounded-lg text-ink focus:border-navy transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-xs font-semibold text-navy">
                Kata Sandi
              </label>
              <input
                id="password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white border border-surface-border rounded-lg text-ink placeholder:text-ink-muted focus:border-navy transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-3 bg-navy hover:bg-navy-light active:bg-navy-dark disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Lock className="w-4 h-4 text-gold-warm" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span>{loading ? 'Memverifikasi...' : 'Masuk Dashboard'}</span>
            </button>
          </form>

          <details className="rounded-lg bg-surface-muted border border-surface-border px-4 py-3 text-xs text-ink-secondary">
            <summary className="font-semibold text-navy select-none">
              Informasi Akun Awal (Lingkungan Uji)
            </summary>
            <div className="mt-2.5 space-y-1 pt-2 border-t border-surface-border">
              <div>
                Email: <span className="font-mono font-semibold text-ink">papua.baratdaya@dpd.go.id</span>
              </div>
              <div>
                Sandi: <span className="font-mono font-semibold text-ink">Dpdripbd@12</span>
              </div>
              <p className="text-[11px] text-ink-muted pt-1">
                Ubah kata sandi ini melalui Supabase Auth sebelum digunakan secara resmi.
              </p>
            </div>
          </details>
        </div>
      </div>
    </div>
  );
}
