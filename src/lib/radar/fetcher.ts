export type RadarFetchPreset =
  | 'semua'
  | 'infrastruktur'
  | 'kesehatan_pendidikan'
  | 'ekonomi_otsus'
  | 'adat_hukum';

export const RADAR_FETCH_PRESETS: {
  key: RadarFetchPreset;
  label: string;
  queries: string[];
}[] = [
  {
    key: 'semua',
    label: 'Semua Wilayah PBD (6 Kab/Kota)',
    queries: [
      '"Papua Barat Daya"',
      '"Kota Sorong" OR "Kabupaten Sorong"',
      '"Raja Ampat" OR "Sorong Selatan" OR "Tambrauw" OR "Maybrat"',
    ],
  },
  {
    key: 'infrastruktur',
    label: 'Infrastruktur, Jalan & Lingkungan',
    queries: [
      '("Papua Barat Daya" OR "Sorong" OR "Raja Ampat" OR "Tambrauw") (jalan OR jembatan OR "Trans Papua" OR banjir OR listrik OR tambang)',
    ],
  },
  {
    key: 'kesehatan_pendidikan',
    label: 'Kesehatan, Pendidikan & Sosial',
    queries: [
      '("Papua Barat Daya" OR "Sorong" OR "Maybrat" OR "Sorong Selatan") (kesehatan OR puskesmas OR rumah sakit OR sekolah OR guru OR pendidikan OR bantuan)',
    ],
  },
  {
    key: 'ekonomi_otsus',
    label: 'Ekonomi, UMKM & Dana Otsus',
    queries: [
      '("Papua Barat Daya" OR "Sorong" OR "Raja Ampat") (otsus OR "otonomi khusus" OR koperasi OR UMKM OR inflasi OR pangan OR anggaran)',
    ],
  },
  {
    key: 'adat_hukum',
    label: 'Adat, Hukum & Keamanan Daerah',
    queries: [
      '("Papua Barat Daya" OR "Sorong" OR "Maybrat" OR "Sorong Selatan") (adat OR keamanan OR konflik OR pemda OR MRP OR DPRP OR hukum)',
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
    .replace(/\u2014/g, '-');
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

    // Parse RFC 2822 pubDate into ISO string
    const parsedDate = new Date(rawPubDate);
    const publishedAt = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    // Avoid repeating just the title + source as snippet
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
  customQuery?: string;
  limit?: number;
}): Promise<RawFetchedNewsItem[]> {
  const limit = Math.min(Math.max(options?.limit ?? 18, 5), 35);
  const custom = options?.customQuery?.trim();

  let queries: string[];
  if (custom) {
    queries = [`("Papua Barat Daya" OR "Sorong" OR "Raja Ampat" OR "Tambrauw" OR "Maybrat") (${custom})`];
  } else {
    const presetConfig =
      RADAR_FETCH_PRESETS.find((p) => p.key === (options?.preset ?? 'semua')) ??
      RADAR_FETCH_PRESETS[0];
    queries = presetConfig.queries;
  }

  const fetchedBatches = await Promise.all(
    queries.map(async (q) => {
      const url = `https://news.google.com/rss/search?q=${encodeURIComponent(
        q
      )}&hl=id&gl=ID&ceid=ID:id`;
      try {
        const res = await fetch(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; DPDRIPBDRadar/1.0)',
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

  // Deduplicate across queries by URL and normalized title, newest first
  const seenUrls = new Set<string>();
  const seenTitles = new Set<string>();
  const merged: RawFetchedNewsItem[] = [];

  for (const batch of fetchedBatches) {
    for (const item of batch) {
      const titleKey = normalizeTitleKey(item.title);
      if (seenUrls.has(item.sourceUrl) || seenTitles.has(titleKey)) continue;
      seenUrls.add(item.sourceUrl);
      seenTitles.add(titleKey);
      merged.push(item);
    }
  }

  merged.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());
  return merged.slice(0, limit);
}
