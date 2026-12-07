'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Lock, AlertCircle, Loader2, ShieldCheck, ArrowLeft } from 'lucide-react';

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
        setError(json.error ?? 'Gagal masuk.');
        setLoading(false);
        return;
      }
      router.push('/admin');
      router.refresh();
    } catch {
      setError('Gagal menghubungi server autentikasi.');
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface-muted bg-civic-grid flex flex-col items-center justify-center px-4 py-12 gap-5">
      <div className="w-full max-w-md bg-white border border-surface-border rounded-2xl shadow-elevated p-7 sm:p-9 space-y-6">
        <div className="flex items-center gap-3.5 pb-5 border-b border-surface-border">
          <div className="w-11 h-11 rounded-xl bg-surface-muted border border-surface-border p-1.5 flex items-center justify-center shrink-0">
            <Image
              src="/images/logo-dpd.png"
              alt="Logo DPD RI"
              width={36}
              height={36}
              className="w-full h-full object-contain"
            />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-gold-dark">
              <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Akses Internal</span>
            </div>
            <h1 className="text-lg font-extrabold text-navy tracking-tight">
              Portal Staf &amp; Admin Humas
            </h1>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-status-red">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-bold uppercase tracking-wider text-navy mb-2">
              Email Resmi Staf
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:ring-2 focus:ring-navy/15 focus:border-navy transition-all"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-bold uppercase tracking-wider text-navy mb-2">
              Kata Sandi
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi"
              className="w-full px-4 py-3 text-sm bg-surface-muted/50 focus:bg-white border border-surface-border rounded-xl focus:outline-none focus:ring-2 focus:ring-navy/15 focus:border-navy transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-navy hover:bg-navy-light disabled:opacity-60 text-white text-sm font-semibold rounded-xl shadow-card transition-all"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
            ) : (
              <Lock className="w-4 h-4 text-gold" strokeWidth={1.5} />
            )}
            <span>{loading ? 'Memverifikasi...' : 'Masuk Dashboard'}</span>
          </button>
        </form>

        <div className="p-4 rounded-xl bg-surface-muted border border-surface-border text-xs text-ink-secondary space-y-1">
          <div className="font-bold text-navy">Akun Admin Awal (Supabase Auth):</div>
          <div>
            Email: <span className="font-mono font-semibold text-ink">papua.baratdaya@dpd.go.id</span>
          </div>
          <div>
            Sandi: <span className="font-mono font-semibold text-ink">Dpdripbd@12</span>
          </div>
          <p className="text-[11px] text-ink-muted pt-1">
            Segera ubah kata sandi ini melalui dashboard Supabase Auth sebelum publikasi resmi.
          </p>
        </div>
      </div>

      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-secondary hover:text-navy transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} />
        <span>Kembali ke Portal Publik</span>
      </Link>
    </div>
  );
}
