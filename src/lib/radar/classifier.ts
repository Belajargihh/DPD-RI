import type {
  IssueRadarCommittee,
  IssueRadarRegency,
  IssueRadarUrgency,
} from '@/types/portal';

export const COMMITTEE_TO_SENATOR: Record<IssueRadarCommittee, string> = {
  'Komite I': 'Paul Finsen Mayor, S.I.P., CM.NNLP',
  'Komite II': 'Agustinus R. Kambuaya, S.I.P., S.H.',
  'Komite III': 'H. Hartono',
  'Komite IV': 'Pdt. Mamberob Y. Rumakiek, S.Si., M.Kesos.',
};

export const RADAR_REGENCIES: IssueRadarRegency[] = [
  'Tingkat Provinsi PBD',
  'Kota Sorong',
  'Kabupaten Sorong',
  'Kabupaten Sorong Selatan',
  'Kabupaten Raja Ampat',
  'Kabupaten Tambrauw',
  'Kabupaten Maybrat',
];

export const RADAR_COMMITTEES: IssueRadarCommittee[] = [
  'Komite I',
  'Komite II',
  'Komite III',
  'Komite IV',
];

export const RADAR_URGENCIES: IssueRadarUrgency[] = ['Tinggi', 'Sedang', 'Rendah'];

export interface ClassifiedIssueResult {
  regency: IssueRadarRegency;
  committee: IssueRadarCommittee;
  senatorName: string;
  topicTag: string;
  urgency: IssueRadarUrgency;
  summary: string;
}

const REGENCY_RULES: { regency: IssueRadarRegency; patterns: RegExp[] }[] = [
  {
    regency: 'Kabupaten Sorong Selatan',
    patterns: [/sorong\s+selatan/i, /\bsorsel\b/i, /\bteminabuan\b/i],
  },
  {
    regency: 'Kabupaten Raja Ampat',
    patterns: [/raja\s+ampat/i, /\bwaisai\b/i, /\bmisool\b/i, /\bwaigeo\b/i],
  },
  {
    regency: 'Kabupaten Tambrauw',
    patterns: [/\btambrauw\b/i, /\bfef\b/i, /\bsausapor\b/i],
  },
  {
    regency: 'Kabupaten Maybrat',
    patterns: [/\bmaybrat\b/i, /\bkumurkek\b/i, /\bayamaru\b/i, /\baifat\b/i, /\baitinyo\b/i],
  },
  {
    regency: 'Kabupaten Sorong',
    patterns: [/kabupaten\s+sorong/i, /kab\.\s*sorong/i, /\baimas\b/i, /\bklamono\b/i, /\bsalawati\b/i],
  },
  {
    regency: 'Kota Sorong',
    patterns: [/kota\s+sorong/i, /\bsorong\b/i],
  },
];

const COMMITTEE_RULES: {
  committee: IssueRadarCommittee;
  topicTag: string;
  keywords: RegExp[];
}[] = [
  {
    committee: 'Komite II',
    topicTag: 'Infrastruktur & SDA',
    keywords: [
      /jalan\s+rusak/i,
      /trans\s+papua/i,
      /infrastruktur/i,
      /jembatan/i,
      /bandara/i,
      /pelabuhan/i,
      /listrik/i,
      /\bpln\b/i,
      /air\s+bersih/i,
      /\bpdam\b/i,
      /tambang/i,
      /nikel/i,
      /lingkungan/i,
      /hutan/i,
      /pertanian/i,
      /perikanan/i,
      /nelayan/i,
      /perhubungan/i,
      /telekomunikasi/i,
      /sinyal/i,
      /internet/i,
      /banjir/i,
      /longsor/i,
      /drainase/i,
      /sampah/i,
    ],
  },
  {
    committee: 'Komite III',
    topicTag: 'Kesehatan & Pendidikan',
    keywords: [
      /kesehatan/i,
      /rumah\s+sakit/i,
      /\brsud\b/i,
      /puskesmas/i,
      /stunting/i,
      /gizi/i,
      /dokter/i,
      /obat/i,
      /pendidikan/i,
      /sekolah/i,
      /\bguru\b/i,
      /mahasiswa/i,
      /beasiswa/i,
      /kampus/i,
      /bpjs/i,
      /ketenagakerjaan/i,
      /tenaga\s+kerja/i,
      /sosial/i,
      /bantuan/i,
      /kebakaran/i,
      /korban/i,
      /pariwisata/i,
      /wisata/i,
      /pemuda/i,
      /olahraga/i,
      /perempuan/i,
      /anak/i,
      /agama/i,
    ],
  },
  {
    committee: 'Komite IV',
    topicTag: 'Ekonomi & Dana Otsus',
    keywords: [
      /\botsus\b/i,
      /otonomi\s+khusus/i,
      /\bapbd\b/i,
      /\bapbn\b/i,
      /anggaran/i,
      /keuangan/i,
      /koperasi/i,
      /\bumkm\b/i,
      /\bukm\b/i,
      /pajak/i,
      /inflasi/i,
      /harga\s+pangan/i,
      /sembako/i,
      /pasar/i,
      /ekonomi/i,
      /investasi/i,
      /perbankan/i,
      /dana\s+desa/i,
      /miliar/i,
      /triliun/i,
    ],
  },
  {
    committee: 'Komite I',
    topicTag: 'Adat, Hukum & Pemerintahan',
    keywords: [
      /masyarakat\s+adat/i,
      /\badat\b/i,
      /hak\s+ulayat/i,
      /tanah/i,
      /pertanahan/i,
      /hukum/i,
      /polisi/i,
      /kapolda/i,
      /kapolres/i,
      /keamanan/i,
      /konflik/i,
      /damai/i,
      /pemda/i,
      /gubernur/i,
      /bupati/i,
      /wali\s*kota/i,
      /\bdprp\b/i,
      /\bmrp\b/i,
      /\bkpu\b/i,
      /bawaslu/i,
      /pilkada/i,
      /pemekaran/i,
      /miras/i,
      /hoaks/i,
      /asn/i,
      /pegawai/i,
      /pemerintahan/i,
    ],
  },
];

const HIGH_URGENCY_PATTERNS = [
  /kebakaran/i,
  /banjir/i,
  /longsor/i,
  /bencana/i,
  /darurat/i,
  /korban/i,
  /konflik/i,
  /demo\b/i,
  /unjuk\s+rasa/i,
  /mogok/i,
  /rusak\s+parah/i,
  /putus/i,
  /krisis/i,
  /kelangkaan/i,
  /stunting/i,
  /gizi\s+buruk/i,
  /korupsi/i,
  /pengungsi/i,
  /pascakonflik/i,
  /keluhan/i,
  /protes/i,
];

const MEDIUM_URGENCY_PATTERNS = [
  /pengawasan/i,
  /evaluasi/i,
  /bantuan/i,
  /anggaran/i,
  /otsus/i,
  /infrastruktur/i,
  /pembangunan/i,
  /kesehatan/i,
  /pendidikan/i,
  /perlindungan/i,
  /koperasi/i,
  /umkm/i,
  /harga/i,
  /layanan/i,
  /aspirasi/i,
  /miras/i,
  /keamanan/i,
];

export function detectRegency(text: string): IssueRadarRegency {
  for (const rule of REGENCY_RULES) {
    if (rule.patterns.some((re) => re.test(text))) {
      return rule.regency;
    }
  }
  return 'Tingkat Provinsi PBD';
}

export function classifyIssueDeterministic(input: {
  title: string;
  snippet?: string;
  sourceName?: string;
}): ClassifiedIssueResult {
  const combined = `${input.title} ${input.snippet ?? ''}`;
  const regency = detectRegency(combined);

  let bestCommittee: IssueRadarCommittee = 'Komite I';
  let bestTopic = 'Pemerintahan & Daerah';
  let bestScore = 0;

  for (const rule of COMMITTEE_RULES) {
    let score = 0;
    for (const kw of rule.keywords) {
      if (kw.test(input.title)) score += 3;
      else if (kw.test(input.snippet ?? '')) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      bestCommittee = rule.committee;
      bestTopic = rule.topicTag;
    }
  }

  let urgency: IssueRadarUrgency = 'Rendah';
  if (HIGH_URGENCY_PATTERNS.some((re) => re.test(combined))) {
    urgency = 'Tinggi';
  } else if (MEDIUM_URGENCY_PATTERNS.some((re) => re.test(combined))) {
    urgency = 'Sedang';
  }

  const cleanSnippet = (input.snippet ?? '').replace(/\s+/g, ' ').trim();
  const senatorName = COMMITTEE_TO_SENATOR[bestCommittee];

  const summary =
    cleanSnippet.length >= 35 &&
    !cleanSnippet.toLowerCase().startsWith(input.title.slice(0, 25).toLowerCase())
      ? cleanSnippet.slice(0, 260)
      : `Isu ${bestTopic.toLowerCase()} di ${regency} dari ${input.sourceName || 'media publik'} yang relevan untuk dipantau ${bestCommittee} (${senatorName}).`;

  return {
    regency,
    committee: bestCommittee,
    senatorName,
    topicTag: bestTopic,
    urgency,
    summary,
  };
}

export interface ClassifiedBatchResult {
  items: ClassifiedIssueResult[];
  engine: 'gemini' | 'lokal';
  model: string;
}

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

/**
 * Optional Gemini AI enrichment when GEMINI_API_KEY is configured.
 * Uses GEMINI_MODEL (default: gemini-3.5-flash-lite) and falls back cleanly
 * to classifyIssueDeterministic if the key is missing or quota is exhausted.
 */
export async function classifyIssuesBatchWithMeta(
  items: { title: string; snippet?: string; sourceName?: string }[]
): Promise<ClassifiedBatchResult> {
  const fallback = items.map((item) => classifyIssueDeterministic(item));
  const apiKey = process.env.GEMINI_API_KEY;
  const model = (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim();

  if (!apiKey || items.length === 0) {
    return { items: fallback, engine: 'lokal', model: 'aturan-lokal-pbd' };
  }

  try {
    const promptItems = items.map((it, idx) => ({
      index: idx,
      title: it.title,
      snippet: (it.snippet ?? '').slice(0, 220),
      source: it.sourceName ?? '',
    }));

    const prompt = `Anda adalah analis isu daerah Kantor Perwakilan DPD RI Provinsi Papua Barat Daya.
Klasifikasikan setiap berita/postingan berikut ke JSON array dengan panjang sama (${items.length} elemen).
Setiap elemen wajib memiliki properti:
- "index": number
- "regency": salah satu dari ["Tingkat Provinsi PBD","Kota Sorong","Kabupaten Sorong","Kabupaten Sorong Selatan","Kabupaten Raja Ampat","Kabupaten Tambrauw","Kabupaten Maybrat"]
- "committee": salah satu dari ["Komite I","Komite II","Komite III","Komite IV"]
  (Komite I: Otda/Hukum/Adat/Keamanan/Pemerintahan; Komite II: Infrastruktur/Jalan/SDA/Lingkungan/Pertanian/Perikanan; Komite III: Kesehatan/Pendidikan/Sosial/Ketenagakerjaan/Pariwisata; Komite IV: APBN/APBD/Dana Otsus/UMKM/Koperasi/Pajak/Harga Pangan)
- "topicTag": 1-3 kata topik (contoh: "Infrastruktur & Jalan", "Dana Otsus", "Kesehatan", "Masyarakat Adat")
- "urgency": salah satu dari ["Tinggi","Sedang","Rendah"]
- "summary": ringkasan eksekutif 1-2 kalimat bahasa Indonesia baku siap lapor ke pimpinan (tanpa tanda em dash)

Data:
${JSON.stringify(promptItems)}`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.15,
            responseMimeType: 'application/json',
            responseSchema: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  index: { type: 'INTEGER' },
                  regency: { type: 'STRING', enum: [...RADAR_REGENCIES] },
                  committee: { type: 'STRING', enum: [...RADAR_COMMITTEES] },
                  topicTag: { type: 'STRING' },
                  urgency: { type: 'STRING', enum: [...RADAR_URGENCIES] },
                  summary: { type: 'STRING' },
                },
                required: ['index', 'regency', 'committee', 'topicTag', 'urgency', 'summary'],
              },
            },
          },
        }),
      }
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.warn(`Gemini (${model}) HTTP ${res.status}, fallback to lokal:`, errText.slice(0, 240));
      return { items: fallback, engine: 'lokal', model: 'aturan-lokal-pbd' };
    }

    const json = await res.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof rawText !== 'string' || !rawText.trim()) {
      return { items: fallback, engine: 'lokal', model: 'aturan-lokal-pbd' };
    }

    const cleanedText = rawText
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    const parsed = JSON.parse(cleanedText) as Array<Partial<ClassifiedIssueResult> & { index?: number }>;
    if (!Array.isArray(parsed)) {
      return { items: fallback, engine: 'lokal', model: 'aturan-lokal-pbd' };
    }

    const byIdx = new Map<number, Partial<ClassifiedIssueResult>>();
    for (const row of parsed) {
      if (typeof row.index === 'number') {
        byIdx.set(row.index, row);
      }
    }

    const enriched = fallback.map((base, idx) => {
      const ai = byIdx.get(idx);
      if (!ai) return base;
      const regency = RADAR_REGENCIES.includes(ai.regency as IssueRadarRegency)
        ? (ai.regency as IssueRadarRegency)
        : base.regency;
      const committee = RADAR_COMMITTEES.includes(ai.committee as IssueRadarCommittee)
        ? (ai.committee as IssueRadarCommittee)
        : base.committee;
      const urgency = RADAR_URGENCIES.includes(ai.urgency as IssueRadarUrgency)
        ? (ai.urgency as IssueRadarUrgency)
        : base.urgency;
      const summary =
        typeof ai.summary === 'string' && ai.summary.trim().length > 12
          ? ai.summary.replace(/\u2014/g, ',').trim().slice(0, 320)
          : base.summary;
      const topicTag =
        typeof ai.topicTag === 'string' && ai.topicTag.trim().length >= 2
          ? ai.topicTag.trim().slice(0, 48)
          : base.topicTag;

      return {
        regency,
        committee,
        senatorName: COMMITTEE_TO_SENATOR[committee],
        topicTag,
        urgency,
        summary,
      };
    });

    return { items: enriched, engine: 'gemini', model };
  } catch (err) {
    console.warn('Gemini radar classifier fallback to deterministic:', err);
    return { items: fallback, engine: 'lokal', model: 'aturan-lokal-pbd' };
  }
}

export async function classifyIssuesBatch(
  items: { title: string; snippet?: string; sourceName?: string }[]
): Promise<ClassifiedIssueResult[]> {
  const result = await classifyIssuesBatchWithMeta(items);
  return result.items;
}
