'use client';

import { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  LabelList,
} from 'recharts';
import type { Aspiration, AspirationStatus } from '@/types/portal';
import {
  ASPIRATION_CATEGORIES,
  ASPIRATION_STATUS_STEPS,
  PBD_REGENCIES,
} from '@/lib/constants';

const SHORT_REGENCY_LABELS: Record<string, string> = {
  'Kota Sorong': 'Kota Sorong',
  'Kabupaten Sorong': 'Kab. Sorong',
  'Kabupaten Sorong Selatan': 'Sorong Sel.',
  'Kabupaten Raja Ampat': 'Raja Ampat',
  'Kabupaten Tambrauw': 'Tambrauw',
  'Kabupaten Maybrat': 'Maybrat',
};

const STATUS_COLORS: Record<AspirationStatus, string> = {
  Masuk: '#647D86',
  'Diverifikasi Admin': '#C49245',
  'Diteruskan ke Senator/Komite': '#0F3D4C',
  Selesai: '#15803D',
};

export function AdminCharts({ aspirations }: { aspirations: Aspiration[] }) {
  const total = aspirations.length;

  // 1. Data per Kabupaten/Kota
  const regencyData = useMemo(() => {
    return PBD_REGENCIES.map((fullName) => {
      const count = aspirations.filter((a) => a.regency === fullName).length;
      return {
        name: SHORT_REGENCY_LABELS[fullName] ?? fullName,
        fullName,
        jumlah: count,
        persen: total > 0 ? Math.round((count / total) * 100) : 0,
      };
    });
  }, [aspirations, total]);

  // 2. Data per Status (Donut Chart)
  const statusData = useMemo(() => {
    return ASPIRATION_STATUS_STEPS.map((status) => {
      const count = aspirations.filter((a) => a.status === status).length;
      return {
        name: status,
        value: count,
        color: STATUS_COLORS[status],
        persen: total > 0 ? Math.round((count / total) * 100) : 0,
      };
    });
  }, [aspirations, total]);

  const completedPct = useMemo(() => {
    if (total === 0) return 0;
    const selesai = aspirations.filter((a) => a.status === 'Selesai').length;
    return Math.round((selesai / total) * 100);
  }, [aspirations, total]);

  // 3. Data per Kategori Isu (diurutkan terbanyak)
  const categoryData = useMemo(() => {
    return ASPIRATION_CATEGORIES.map((category) => ({
      name: category,
      jumlah: aspirations.filter((a) => a.category === category).length,
    })).sort((a, b) => b.jumlah - a.jumlah);
  }, [aspirations]);

  // 4. Data Tren Bulanan
  const monthlyData = useMemo(() => {
    const map = new Map<string, { sortKey: string; label: string; jumlah: number }>();
    const fmt = new Intl.DateTimeFormat('id-ID', { month: 'short', year: '2-digit' });

    for (const asp of aspirations) {
      const d = new Date(asp.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const sortKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const existing = map.get(sortKey);
      if (existing) {
        existing.jumlah += 1;
      } else {
        map.set(sortKey, { sortKey, label: fmt.format(d), jumlah: 1 });
      }
    }

    return Array.from(map.values()).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  }, [aspirations]);

  const topRegency = useMemo(() => {
    const sorted = [...regencyData].sort((a, b) => b.jumlah - a.jumlah);
    return sorted[0];
  }, [regencyData]);

  return (
    <div className="space-y-6">
      {/* Row 1: Distribusi Wilayah (7 cols) + Komposisi Status Donut (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Chart 1: Aspirasi per Kabupaten/Kota */}
        <div className="lg:col-span-7 p-6 bg-white border border-surface-border rounded-2xl shadow-card flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-gold-dark">
                Sebaran Geografis
              </span>
              <h2 className="text-base font-extrabold text-navy">
                Aspirasi per Kabupaten / Kota (6 Wilayah PBD)
              </h2>
            </div>
            {topRegency && topRegency.jumlah > 0 && (
              <span className="px-3 py-1 rounded-full bg-navy-subtle border border-surface-border text-[11px] font-bold text-navy w-fit">
                Tertinggi: {topRegency.name} ({topRegency.jumlah})
              </span>
            )}
          </div>

          <div className="w-full h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={regencyData}
                margin={{ top: 20, right: 12, left: -18, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2ECEF" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#415A63', fontSize: 11, fontWeight: 600 }}
                  axisLine={{ stroke: '#D9E5E8' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#647D86', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F5F9FA' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#D9E5E8',
                    borderRadius: '12px',
                    fontSize: '12px',
                    boxShadow: '0 8px 24px rgba(62,39,35,0.12)',
                  }}
                  formatter={(value, _name, item) => {
                    const p = item?.payload as { fullName?: string; persen?: number } | undefined;
                    return [
                      `${value ?? 0} aspirasi (${p?.persen ?? 0}%)`,
                      p?.fullName ?? 'Wilayah',
                    ];
                  }}
                />
                <Bar dataKey="jumlah" fill="#0F3D4C" radius={[8, 8, 0, 0]} maxBarSize={44}>
                  <LabelList
                    dataKey="jumlah"
                    position="top"
                    style={{ fill: '#0F3D4C', fontSize: 12, fontWeight: 700 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Komposisi Status Penanganan (Donut) */}
        <div className="lg:col-span-5 p-6 bg-white border border-surface-border rounded-2xl shadow-card flex flex-col justify-between">
          <div className="mb-4">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-gold-dark">
              Kinerja Tindak Lanjut
            </span>
            <h2 className="text-base font-extrabold text-navy">Komposisi Status Tiket</h2>
          </div>

          <div className="relative w-full h-[210px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData.filter((s) => s.value > 0)}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={86}
                  paddingAngle={3}
                  stroke="#FFFFFF"
                  strokeWidth={2}
                >
                  {statusData
                    .filter((s) => s.value > 0)
                    .map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#D9E5E8',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [`${value ?? 0} tiket`, 'Jumlah']}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Center KPI */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-extrabold text-navy tabular-nums">
                {completedPct}%
              </span>
              <span className="text-[10.5px] font-semibold text-ink-muted uppercase tracking-wider">
                Selesai
              </span>
            </div>
          </div>

          {/* Clean Legend */}
          <div className="mt-4 pt-4 border-t border-surface-border grid grid-cols-2 gap-2.5">
            {statusData.map((s) => (
              <div
                key={s.name}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-surface-muted border border-surface-border"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="text-[11px] font-semibold text-ink truncate">{s.name}</span>
                </div>
                <span className="text-xs font-extrabold text-navy tabular-nums shrink-0">
                  {s.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 2: Kategori Isu Terbanyak (6 cols) + Tren Bulanan (6 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Chart 3: Kategori Isu */}
        <div className="lg:col-span-6 p-6 bg-white border border-surface-border rounded-2xl shadow-card">
          <div className="mb-5">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-gold-dark">
              Pemetaan Bidang Komite
            </span>
            <h2 className="text-base font-extrabold text-navy">
              Aspirasi Berdasarkan Kategori Isu
            </h2>
          </div>

          <div className="w-full h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryData}
                layout="vertical"
                margin={{ top: 4, right: 28, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2ECEF" />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: '#647D86', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={92}
                  tick={{ fill: '#0E2229', fontSize: 12, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F5F9FA' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#D9E5E8',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [`${value ?? 0} aspirasi`, 'Jumlah']}
                />
                <Bar dataKey="jumlah" fill="#1D7A85" radius={[0, 8, 8, 0]} barSize={22}>
                  <LabelList
                    dataKey="jumlah"
                    position="right"
                    style={{ fill: '#0F3D4C', fontSize: 12, fontWeight: 700 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Tren Aspirasi Masuk */}
        <div className="lg:col-span-6 p-6 bg-white border border-surface-border rounded-2xl shadow-card">
          <div className="mb-5">
            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-gold-dark">
              Perkembangan Waktu
            </span>
            <h2 className="text-base font-extrabold text-navy">
              Tren Aspirasi Masuk per Bulan
            </h2>
          </div>

          <div className="w-full h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={monthlyData}
                margin={{ top: 16, right: 16, left: -18, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="coffeeArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0F3D4C" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#0F3D4C" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2ECEF" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#415A63', fontSize: 11, fontWeight: 600 }}
                  axisLine={{ stroke: '#D9E5E8' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: '#647D86', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#D9E5E8',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [`${value ?? 0} aspirasi`, 'Total Masuk']}
                />
                <Area
                  type="monotone"
                  dataKey="jumlah"
                  stroke="#0F3D4C"
                  strokeWidth={2.5}
                  fill="url(#coffeeArea)"
                  dot={{ r: 5, fill: '#1D7A85', stroke: '#FFFFFF', strokeWidth: 2 }}
                  activeDot={{ r: 7, fill: '#0F3D4C' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
