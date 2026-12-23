export type RadarFetchPreset =
  | 'kendala_pbd'
  | 'komite_1'
  | 'komite_2'
  | 'komite_3'
  | 'komite_4'
  | 'media_lokal'
  | 'semua';

export type RadarFetchPeriod = '7d' | '14d' | '30d' | 'all';

export const RADAR_FETCH_PERIODS: { key: RadarFetchPeriod; label: string; days: number | null }[] =
  [
    { key: '7d', label: '7 Hari Terakhir', days: 7 },
    { key: '14d', label: '14 Hari Terakhir', days: 14 },
    { key: '30d', label: '30 Hari Terakhir', days: 30 },
    { key: 'all', label: 'Semua Terbaru', days: null },
  ];

export const RADAR_FETCH_PRESETS: {
  key: RadarFetchPreset;
  label: string;
  description: string;
  queries: string[];
}[] = [
  {
    key: 'kendala_pbd',
    label: 'Kendala & Masalah PBD (Semua Komite)',
    description: 'Fokus menyaring keluhan warga, kerusakan infrastruktur, bencana, dan isu layanan publik di 6 Kab/Kota PBD.',
    queries: [
      '("Papua Barat Daya" OR "Kota Sorong" OR "Kabupaten Sorong") (rusak OR banjir OR longsor OR keluhan OR protes OR demo OR krisis OR langka OR padam OR konflik OR korupsi OR darurat OR tuntutan)',
      '("Raja Ampat" OR "Sorong Selatan" OR "Tambrauw" OR "Maybrat") (rusak OR jalan OR jembatan OR banjir OR kesehatan OR puskesmas OR sekolah OR guru OR konflik OR keluhan OR aspirasi OR bantuan)',
      '("Papua Barat Daya" OR "Sorong" OR "Raja Ampat" OR "Tambrauw" OR "Maybrat" OR "Sorong Selatan") (otsus OR "dana desa" OR anggaran OR "jalan rusak" OR "air bersih" OR stunting OR "hak ulayat" OR tambang OR sembako)',
    ],
  },
  {
    key: 'komite_1',
    label: 'Komite I: Adat, Hukum, Otda & Keamanan',
    description: 'Pemerintahan daerah, hak ulayat, masyarakat adat, sengketa, keamanan, pemilu, dan ASN.',
    queries: [
      '("Papua Barat Daya" OR "Sorong" OR "Maybrat" OR "Sorong Selatan" OR "Tambrauw" OR "Raja Ampat") (adat OR "hak ulayat" OR sengketa OR konflik OR keamanan OR demo OR palang OR korupsi OR pemda OR DPRP OR MRP OR hukum OR honorer)',
    ],
  },
  {
    key: 'komite_2',
    label: 'Komite II: Infrastruktur, Jalan, SDA & Lingkungan',
    description: 'Jalan rusak, jembatan, Trans Papua, banjir, drainase, listrik PLN, air bersih, tambang, dan sinyal.',
    queries: [
      '("Papua Barat Daya" OR "Sorong" OR "Raja Ampat" OR "Tambrauw" OR "Maybrat" OR "Sorong Selatan") ("jalan rusak" OR jalan OR jembatan OR "Trans Papua" OR banjir OR longsor OR drainase OR listrik OR PLN OR "air bersih" OR PDAM OR tambang OR nikel OR sampah OR sinyal)',
    ],
  },
  {
    key: 'komite_3',
    label: 'Komite III: Kesehatan, Pendidikan & Sosial',
    description: 'RSUD, puskesmas, dokter, stunting, sekolah, guru, beasiswa, tenaga kerja, dan bantuan sosial.',
    queries: [
      '("Papua Barat Daya" OR "Sorong" OR "Maybrat" OR "Sorong Selatan" OR "Tambrauw" OR "Raja Ampat") (kesehatan OR puskesmas OR "rumah sakit" OR RSUD OR dokter OR stunting OR obat OR sekolah OR guru OR pendidikan OR beasiswa OR bantuan OR kebakaran OR korban OR PHK)',
    ],
  },
  {
    key: 'komite_4',
    label: 'Komite IV: Ekonomi, UMKM, Pangan & Dana Otsus',
    description: 'APBN/APBD, Dana Otsus, dana desa, koperasi, UMKM, harga pangan, inflasi, dan BBM.',
    queries: [
      '("Papua Barat Daya" OR "Sorong" OR "Raja Ampat" OR "Sorong Selatan" OR "Maybrat" OR "Tambrauw") (otsus OR "otonomi khusus" OR APBD OR APBN OR anggaran OR "dana desa" OR UMKM OR koperasi OR inflasi OR "harga pangan" OR sembako OR BBM OR kelangkaan OR tunggakan)',
    ],
  },
  {
    key: 'media_lokal',
    label: 'Media Lokal & Regional Papua Barat Daya',
    description: 'Prioritas portal berita regional Papua Barat & Sorong (Antara, Tribun, RRI, Radar Sorong, Teropong News).',
    queries: [
      '("Papua Barat Daya" OR "Sorong" OR "Raja Ampat" OR "Tambrauw" OR "Maybrat" OR "Sorong Selatan") (site:papuabarat.antaranews.com OR site:papuabarat.tribunnews.com OR site:rri.co.id OR site:radarsorong.id OR site:teropongnews.com OR site:sorongnews.com OR site:papuabaratnews.co)',
    ],
  },
  {
    key: 'semua',
    label: 'Semua Berita Umum PBD (6 Kab/Kota)',
    description: 'Menarik berita umum terbaru di seluruh wilayah Papua Barat Daya tanpa pembatasan kata kunci kendala.',
    queries: [
      '"Papua Barat Daya"',
      '"Kota Sorong" OR "Kabupaten Sorong"',
      '"Raja Ampat" OR "Sorong Selatan" OR "Tambrauw" OR "Maybrat"',
    ],
  },
];

export interface RawFetchedNewsItem {
  title: string;
  snippet: string;
  sourceName: string;
  sourceUrl: string;
  publishedAt: string;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)))
    .replace(/\u2014/g, ',');
}

function stripTags(input: string): string {
  return decodeHtmlEntities(input)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = block.match(re);
  return match ? match[1].trim() : '';
}

function parseGoogleNewsRss(xml: string): RawFetchedNewsItem[] {
  const results: RawFetchedNewsItem[] = [];
  const itemMatches = xml.match(/<item>[\s\S]*?<\/item>/gi) ?? [];

  for (const itemXml of itemMatches) {
    const rawTitle = stripTags(extractTag(itemXml, 'title'));
    const rawLink = stripTags(extractTag(itemXml, 'link'));
    const rawPubDate = stripTags(extractTag(itemXml, 'pubDate'));
    const rawSource = stripTags(extractTag(itemXml, 'source'));
    const rawDesc = stripTags(extractTag(itemXml, 'description'));

    if (!rawTitle || !rawLink) continue;

    // Google News titles end with " - Source Name"; strip suffix cleanly
    let cleanTitle = rawTitle;
    let sourceName = rawSource || 'Media Online';
    const lastDashIdx = rawTitle.lastIndexOf(' - ');
    if (lastDashIdx > 15) {
      const candidateTitle = rawTitle.slice(0, lastDashIdx).trim();
      const candidateSource = rawTitle.slice(lastDashIdx + 3).trim();
      if (candidateTitle.length >= 12) {
        cleanTitle = candidateTitle;
        if (!rawSource && candidateSource) {
          sourceName = candidateSource;
        }
      }
    }

    const parsedDate = new Date(rawPubDate);
    const publishedAt = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    let snippet = rawDesc;
    if (
      snippet.toLowerCase().includes(cleanTitle.slice(0, 30).toLowerCase()) &&
      snippet.length <= cleanTitle.length + sourceName.length + 25
    ) {
      snippet = '';
    }

    results.push({
      title: cleanTitle,
      snippet,
      sourceName,
      sourceUrl: rawLink,
      publishedAt,
    });
  }

  return results;
}

export function normalizeTitleKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function fetchPbdNewsRss(options?: {
  preset?: RadarFetchPreset;
  period?: RadarFetchPeriod;
  customQuery?: string;
  limit?: number;
}): Promise<RawFetchedNewsItem[]> {
  const limit = Math.min(Math.max(options?.limit ?? 24, 5), 40);
  const custom = options?.customQuery?.trim();
  const period = options?.period ?? '14d';
  const periodMeta = RADAR_FETCH_PERIODS.find((p) => p.key === period);
  const whenSuffix = period !== 'all' ? ` when:${period}` : '';

  let queries: string[];
  if (custom) {
    queries = [
      `("Papua Barat Daya" OR "Sorong" OR "Raja Ampat" OR "Tambrauw" OR "Maybrat" OR "Sorong Selatan") (${custom})${whenSuffix}`,
    ];
  } else {
    const presetConfig =
      RADAR_FETCH_PRESETS.find((p) => p.key === (options?.preset ?? 'kendala_pbd')) ??
      RADAR_FETCH_PRESETS[0];
    queries = presetConfig.queries.map((q) => `${q}${whenSuffix}`);
  }

  const fetchedBatches = await Promise.all(
    queries.map(async (q) => {
      const url = `https://news.google.com/rss/search?q=${encodeURIComponent(
        q
      )}&hl=id&gl=ID&ceid=ID:id`;
      try {
        const res = await fetch(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; DPDRIPBDRadar/2.0)',
            Accept: 'application/rss+xml, application/xml, text/xml',
          },
          cache: 'no-store',
        });
        if (!res.ok) return [] as RawFetchedNewsItem[];
        const xml = await res.text();
        return parseGoogleNewsRss(xml);
      } catch (err) {
        console.warn('RSS fetch error for query:', q, err);
        return [] as RawFetchedNewsItem[];
      }
    })
  );

  const seenUrls = new Set<string>();
  const seenTitles = new Set<string>();
  const merged: RawFetchedNewsItem[] = [];

  const cutoffMs =
    periodMeta && periodMeta.days !== null
      ? Date.now() - (periodMeta.days + 1) * 24 * 60 * 60 * 1000
      : null;

  for (const batch of fetchedBatches) {
    for (const item of batch) {
      const titleKey = normalizeTitleKey(item.title);
      if (seenUrls.has(item.sourceUrl) || seenTitles.has(titleKey)) continue;
      if (cutoffMs !== null) {
        const pubMs = new Date(item.publishedAt).getTime();
        if (!Number.isNaN(pubMs) && pubMs < cutoffMs) continue;
      }
      seenUrls.add(item.sourceUrl);
      seenTitles.add(titleKey);
      merged.push(item);
    }
  }

  merged.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  return merged.slice(0, limit);
}
