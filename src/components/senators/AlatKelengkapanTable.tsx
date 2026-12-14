import Link from 'next/link';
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
    <div className="rounded-xl border border-surface-border bg-white overflow-hidden">
      <div className="px-5 sm:px-6 py-4 bg-surface-muted border-b border-surface-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="font-serif text-base sm:text-lg font-semibold text-navy">
            Keanggotaan Alat Kelengkapan DPD RI ({ALAT_KELENGKAPAN_META.sessionYear})
          </h3>
          <p className="text-xs text-ink-muted mt-0.5">
            {ALAT_KELENGKAPAN_META.documentLabel} &middot; Tanggal {ALAT_KELENGKAPAN_META.documentDate}
          </p>
        </div>
        <span className="text-xs font-semibold text-gold-dark w-fit">
          Dapil Papua Barat Daya
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-surface-border bg-surface-muted/50 text-xs font-semibold text-navy">
              <th scope="col" className="py-3 px-4 w-12 text-center">No.</th>
              <th scope="col" className="py-3 px-4">Alat Kelengkapan</th>
              <th scope="col" className="py-3 px-4">Anggota DPD RI</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-border">
            {ALAT_KELENGKAPAN_PBD.map((row) => {
              const matched = row.memberCode ? senatorByCode.get(row.memberCode) : undefined;
              return (
                <tr key={row.no} className="hover:bg-surface-muted/40 transition-colors">
                  <td className="py-3.5 px-4 text-center font-mono text-xs font-semibold text-ink-muted tabular-nums">
                    {row.no}
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-ink">{row.alatKelengkapan}</td>
                  <td className="py-3.5 px-4">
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
                            className="font-semibold text-navy hover:text-gold-dark underline-offset-4 hover:underline text-left transition-colors"
                          >
                            {matched.name}
                          </button>
                        ) : matched ? (
                          <Link
                            href={`/senator/${matched.id}`}
                            className="font-semibold text-navy hover:text-gold-dark underline-offset-4 hover:underline transition-colors"
                          >
                            {matched.name}
                          </Link>
                        ) : (
                          <span className="font-semibold text-navy">{row.memberName}</span>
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
