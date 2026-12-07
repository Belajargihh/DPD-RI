import Link from 'next/link';
import { FileText } from 'lucide-react';
import { ALAT_KELENGKAPAN_META, ALAT_KELENGKAPAN_PBD } from '@/lib/constants';
import type { Senator } from '@/types/portal';

export function AlatKelengkapanTable({
  senators,
  onSelectSenator,
}: {
  senators: Senator[];
  onSelectSenator?: (senator: Senator) => void;
}) {
  const senatorByCode = new Map(senators.map((s) => [s.memberCode, s]));

  return (
    <div className="rounded-2xl border border-surface-border bg-white shadow-card overflow-hidden">
      <div className="px-5 sm:px-6 py-4 bg-surface-muted/70 border-b border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-navy-subtle border border-surface-border flex items-center justify-center text-navy shrink-0 mt-0.5">
            <FileText className="w-4 h-4" strokeWidth={1.75} />
          </span>
          <div>
            <h3 className="text-sm sm:text-base font-extrabold text-navy tracking-tight">
              Keanggotaan Alat Kelengkapan DPD RI ({ALAT_KELENGKAPAN_META.sessionYear})
            </h3>
            <p className="text-[11px] text-ink-muted">
              {ALAT_KELENGKAPAN_META.documentLabel} · Tanggal {ALAT_KELENGKAPAN_META.documentDate}
            </p>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-gold-light text-gold-dark border border-gold/30 text-[10.5px] font-bold uppercase tracking-wider w-fit">
          Dapil Papua Barat Daya
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-surface-border bg-surface-muted/40 text-[11px] font-extrabold uppercase tracking-wider text-navy">
              <th className="py-3 px-4 w-12 text-center">No.</th>
              <th className="py-3 px-4">Alat Kelengkapan</th>
              <th className="py-3 px-4">Anggota DPD RI</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {ALAT_KELENGKAPAN_PBD.map((row) => {
              const matched = row.memberCode ? senatorByCode.get(row.memberCode) : undefined;
              return (
                <tr key={row.no} className="hover:bg-surface-muted/35 transition-colors">
                  <td className="py-3 px-4 text-center font-mono text-xs font-bold text-ink-muted tabular-nums">
                    {row.no}
                  </td>
                  <td className="py-3 px-4 font-semibold text-ink">{row.alatKelengkapan}</td>
                  <td className="py-3 px-4">
                    {row.isPending ? (
                      <span className="text-xs italic text-ink-muted">{row.memberName}</span>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        {row.memberCode && (
                          <span className="px-2 py-0.5 rounded bg-navy-subtle text-navy font-mono text-[11px] font-bold">
                            {row.memberCode}
                          </span>
                        )}
                        {matched && onSelectSenator ? (
                          <button
                            type="button"
                            onClick={() => onSelectSenator(matched)}
                            className="font-bold text-navy hover:text-gold-dark underline-offset-4 hover:underline text-left transition-colors"
                          >
                            {matched.name}
                          </button>
                        ) : matched ? (
                          <Link
                            href={`/senator/${matched.id}`}
                            className="font-bold text-navy hover:text-gold-dark underline-offset-4 hover:underline transition-colors"
                          >
                            {matched.name}
                          </Link>
                        ) : (
                          <span className="font-bold text-navy">{row.memberName}</span>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
