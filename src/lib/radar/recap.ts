import type { IssueRadarCommittee, IssueRadarItem, IssueRadarUrgency } from '@/types/portal';
import { COMMITTEE_DETAILS, RADAR_COMMITTEES } from '@/lib/radar/classifier';

export interface CommitteeRecapSection {
  committee: IssueRadarCommittee;
  senatorName: string;
  memberCode: string;
  shortScope: string;
  fullScope: string;
  items: IssueRadarItem[];
  highUrgencyCount: number;
  curatedCount: number;
  topRegencies: string[];
  topTopics: string[];
  executiveBrief: string;
}

const URGENCY_WEIGHT: Record<IssueRadarUrgency, number> = {
  Tinggi: 0,
  Sedang: 1,
  Rendah: 2,
};

const STOP_WORDS = new Set([
  'yang',
  'dan',
  'dari',
  'untuk',
  'dengan',
  'pada',
  'dalam',
  'atas',
  'akan',
  'oleh',
  'ini',
  'itu',
  'para',
  'bisa',
  'agar',
  'saat',
  'jadi',
  'ada',
  'papua',
  'barat',
  'daya',
  'pbd',
  'sorong',
  'kota',
  'kabupaten',
  'provinsi',
  'warga',
  'masyarakat',
  'pemda',
  'pemerintah',
  'daerah',
  'tahun',
  'hari',
  'minta',
  'segera',
]);

function extractTopicTokens(title: string): string[] {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
}

/**
 * Detects multi-media coverage clusters (same issue reported by multiple outlets
 * within the same committee). Returns a map from item.id -> count of distinct media sources.
 */
export function buildMultiMediaCountMap(items: IssueRadarItem[]): Map<string, number> {
  const tokenMap = new Map<string, Set<string>>();
  for (const item of items) {
    tokenMap.set(item.id, new Set(extractTopicTokens(item.title)));
  }

  const result = new Map<string, number>();

  for (const item of items) {
    const tokensA = tokenMap.get(item.id);
    if (!tokensA || tokensA.size < 2) {
      result.set(item.id, 1);
      continue;
    }

    const sources = new Set<string>([item.sourceName.toLowerCase().trim()]);

    for (const other of items) {
      if (other.id === item.id || other.committee !== item.committee) continue;
      const tokensB = tokenMap.get(other.id);
      if (!tokensB || tokensB.size < 2) continue;

      let overlap = 0;
      for (const t of tokensA) {
        if (tokensB.has(t)) overlap++;
      }
      const union = tokensA.size + tokensB.size - overlap;
      const jaccard = union > 0 ? overlap / union : 0;

      if (overlap >= 3 || (overlap >= 2 && jaccard >= 0.42)) {
        sources.add(other.sourceName.toLowerCase().trim());
      }
    }

    result.set(item.id, sources.size);
  }

  return result;
}

export function sortIssuesForRecap(items: IssueRadarItem[]): IssueRadarItem[] {
  return [...items].sort((a, b) => {
    const urgDiff = URGENCY_WEIGHT[a.urgency] - URGENCY_WEIGHT[b.urgency];
    if (urgDiff !== 0) return urgDiff;
    return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
  });
}

function getTopFrequencies(values: string[], maxCount: number): string[] {
  const counts = new Map<string, number>();
  for (const v of values) {
    const clean = v.trim();
    if (!clean) continue;
    counts.set(clean, (counts.get(clean) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxCount)
    .map(([label]) => label);
}

export function groupItemsByCommittee(
  items: IssueRadarItem[],
  committeeOnly?: IssueRadarCommittee
): CommitteeRecapSection[] {
  const committees = committeeOnly ? [committeeOnly] : RADAR_COMMITTEES;

  return committees.map((committee) => {
    const meta = COMMITTEE_DETAILS[committee];
    const matched = sortIssuesForRecap(items.filter((item) => item.committee === committee));
    const highUrgencyCount = matched.filter((i) => i.urgency === 'Tinggi').length;
    const curatedCount = matched.filter(
      (i) => i.status === 'aspirasi' || i.status === 'ditindaklanjuti'
    ).length;

    const topRegencies = getTopFrequencies(
      matched.map((i) => i.regency),
      2
    );
    const topTopics = getTopFrequencies(
      matched.map((i) => i.topicTag),
      3
    );

    let executiveBrief: string;
    if (matched.length === 0) {
      executiveBrief = 'Belum ada temuan berita kendala pada cakupan filter ini.';
    } else {
      const urgencyNote =
        highUrgencyCount > 0 ? ` (${highUrgencyCount} urgensi tinggi)` : '';
      const topicPart =
        topTopics.length > 0 ? ` dominan terkait ${topTopics.join(', ')}` : '';
      const regPart =
        topRegencies.length > 0 ? ` di ${topRegencies.join(' dan ')}` : '';
      executiveBrief = `Tercatat ${matched.length} temuan kendala${urgencyNote},${topicPart}${regPart}.`;
    }

    return {
      committee,
      senatorName: meta.senatorName,
      memberCode: meta.memberCode,
      shortScope: meta.shortScope,
      fullScope: meta.fullScope,
      items: matched,
      highUrgencyCount,
      curatedCount,
      topRegencies,
      topTopics,
      executiveBrief,
    };
  });
}

function formatDateShortId(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function buildWhatsAppRecapText(
  items: IssueRadarItem[],
  options?: {
    filterLabel?: string;
    periodLabel?: string;
    committeeOnly?: IssueRadarCommittee;
  }
): string {
  const sections = groupItemsByCommittee(items, options?.committeeOnly);
  const totalCount = sections.reduce((sum, s) => sum + s.items.length, 0);
  const highCount = sections.reduce((sum, s) => sum + s.highUrgencyCount, 0);
  const printedDate = formatDateShortId(new Date().toISOString());

  const lines: string[] = [
    '*REKAP SCREENING BERITA KENDALA DAERAH*',
    'Kantor Perwakilan DPD RI Provinsi Papua Barat Daya',
    `Periode: ${options?.periodLabel || 'Semua Tanggal'} | Cakupan: ${options?.filterLabel || 'Semua Status'}`,
    `Total: ${totalCount} temuan (${highCount} urgensi tinggi) | Dicetak: ${printedDate}`,
    '',
  ];

  for (const sec of sections) {
    if (sec.items.length === 0 && !options?.committeeOnly) continue;
    lines.push(`*${sec.committee.toUpperCase()} (${sec.senatorName})*`);
    lines.push(`Bidang: ${sec.shortScope} | Jumlah: ${sec.items.length} temuan`);

    if (sec.items.length === 0) {
      lines.push('- Belum ada temuan kendala pada periode ini.');
      lines.push('');
      continue;
    }

    sec.items.forEach((item, idx) => {
      lines.push(
        `${idx + 1}. [${item.regency} | ${item.urgency}] ${item.title}`
      );
      if (item.summary) {
        lines.push(`   Inti: ${item.summary}`);
      }
      if (item.staffNotes) {
        lines.push(`   Tindak Lanjut: ${item.staffNotes}`);
      }
      lines.push(
        `   Sumber: ${item.sourceName} (${formatDateShortId(item.publishedAt)})`
      );
      if (item.sourceUrl) {
        lines.push(`   Link: ${item.sourceUrl}`);
      }
    });
    lines.push('');
  }

  return lines.join('\n').trim();
}
