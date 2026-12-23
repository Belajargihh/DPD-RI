export type RadarFetchPreset =
  | 'kendala_pbd'
  | 'komite_1'
  | 'komite_2'
  | 'komite_3'
  | 'komite_4'
  | 'media_lokal'
  | 'semua';

export type RadarFetchPeriod = '7d' | '14d' | '30d' | 'all';

const CRIME_EXCLUDE =
  '-pencabulan -cabuli -setubuhi -pembunuhan -pencurian -curanmor -narkoba -sabu -begal -miras -togel -ditreskrimum -satreskrim -turnamen -dirgahayu';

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
    label: 'Aspirasi & Keluhan Warga PBD (Semua Komite)',
    description:
      'Menyaring suara, keluhan, usulan, dan kendala nyata masyarakat di 6 Kab/Kota PBD (tolak berita kriminal & seremonial).',
    queries: [
      `("Papua Barat Daya" OR "Kota Sorong" OR "Kabupaten Sorong" OR "Raja Ampat" OR "Tambrauw" OR "Maybrat" OR "Sorong Selatan") ("jalan rusak" OR "jembatan rusak" OR "susah sinyal" OR blankspot OR "listrik padam" OR "mati lampu" OR "air bersih" OR banjir OR longsor OR drainase OR sampah OR terisolir) ${CRIME_EXCLUDE}`,
      `("Papua Barat Daya" OR "Sorong" OR "Raja Ampat" OR "Tambrauw" OR "Maybrat" OR "Sorong Selatan") ("warga keluhkan" OR "warga mengeluh" OR "masyarakat mengeluh" OR "minta pemerintah" OR "butuh bantuan" OR "sekolah rusak" OR "kurang guru" OR "obat kosong" OR "kekurangan dokter" OR stunting OR "harga mahal" OR kelangkaan OR "belum cair") ${CRIME_EXCLUDE}`,
      `("Papua Barat Daya" OR "Sorong" OR "Raja Ampat" OR "Tambrauw" OR "Maybrat" OR "Sorong Selatan") (aspirasi OR keluhan OR "hak ulayat" OR "tanah adat" OR honorer OR "tuntutan warga" OR "protes warga" OR pemalangan OR "dampak tambang" OR "dana otsus" OR nelayan OR petani) ${CRIME_EXCLUDE}`,
    ],
  },
  {
    key: 'komite_1',
    label: 'Komite I: Hak Ulayat, Adat, Honorer & Layanan Pemda',
    description:
      'Aspirasi masyarakat adat, sengketa hak ulayat/tanah, keluhan tenaga honorer/ASN, pemekaran, dan pelayanan publik daerah.',
    queries: [
      `("Papua Barat Daya" OR "Sorong" OR "Maybrat" OR "Sorong Selatan" OR "Tambrauw" OR "Raja Ampat") ("hak ulayat" OR "tanah adat" OR "masyarakat adat" OR honorer OR pemekaran OR "sengketa tanah" OR pemalangan OR "aspirasi warga" OR "pelayanan publik" OR "protes warga") ${CRIME_EXCLUDE}`,
    ],
  },
  {
    key: 'komite_2',
    label: 'Komite II: Jalan Rusak, Sinyal, Listrik, Air & Lingkungan',
    description:
      'Keluhan jalan rusak, jembatan putus, Trans Papua, susah sinyal/blankspot, listrik PLN padam, air bersih PDAM, banjir, dan tambang.',
    queries: [
      `("Papua Barat Daya" OR "Sorong" OR "Raja Ampat" OR "Tambrauw" OR "Maybrat" OR "Sorong Selatan") ("jalan rusak" OR "jalan berlubang" OR "jembatan putus" OR "Trans Papua" OR "susah sinyal" OR blankspot OR "listrik padam" OR "air bersih" OR banjir OR longsor OR drainase OR sampah OR "dampak tambang") ${CRIME_EXCLUDE}`,
    ],
  },
  {
    key: 'komite_3',
    label: 'Komite III: Pendidikan, Kesehatan, Pekerja & Bantuan Sosial',
    description:
      'Keluhan sekolah rusak, kurang guru/beasiswa, puskesmas/RSUD kurang dokter atau obat, BPJS, stunting, PHK, dan korban bencana.',
    queries: [
      `("Papua Barat Daya" OR "Sorong" OR "Maybrat" OR "Sorong Selatan" OR "Tambrauw" OR "Raja Ampat") ("sekolah rusak" OR "bantuan pendidikan" OR beasiswa OR "kurang guru" OR "obat kosong" OR "kekurangan dokter" OR "keluhan puskesmas" OR RSUD OR BPJS OR stunting OR PHK OR "korban banjir" OR "korban kebakaran" OR pengungsi) ${CRIME_EXCLUDE}`,
    ],
  },
  {
    key: 'komite_4',
    label: 'Komite IV: Dana Otsus, Harga Pangan, BBM & UMKM',
    description:
      'Aspirasi penyaluran Dana Otsus & Dana Desa, keluhan lonjakan harga sembako/beras/BBM, kelangkaan elpiji, dan kendala UMKM/pasar.',
    queries: [
      `("Papua Barat Daya" OR "Sorong" OR "Raja Ampat" OR "Sorong Selatan" OR "Maybrat" OR "Tambrauw") ("dana otsus" OR "dana desa" OR "belum cair" OR "harga sembako" OR "harga beras" OR "harga mahal" OR "kelangkaan BBM" OR "elpiji langka" OR inflasi OR UMKM OR "pedagang pasar" OR koperasi) ${CRIME_EXCLUDE}`,
    ],
  },
  {
    key: 'media_lokal',
    label: 'Media Lokal Papua Barat Daya (Khusus Keluhan & Kendala)',
    description:
      'Portal lokal/regional Papua Barat & Sorong dengan filter kata kunci keluhan warga dan kendala fasilitas publik.',
    queries: [
      `("Papua Barat Daya" OR "Sorong" OR "Raja Ampat" OR "Tambrauw" OR "Maybrat" OR "Sorong Selatan") (keluhan OR rusak OR banjir OR sinyal OR listrik OR "air bersih" OR aspirasi OR tuntutan OR bantuan OR "hak ulayat" OR honorer OR harga) (site:papuabarat.antaranews.com OR site:papuabarat.tribunnews.com OR site:rri.co.id OR site:radarsorong.id OR site:teropongnews.com OR site:sorongnews.com OR site:papuabaratnews.co) ${CRIME_EXCLUDE}`,
    ],
  },
  {
    key: 'semua',
    label: 'Pencarian Luas PBD (Tetap Disaring AI)',
    description:
      'Menarik berita terbaru di seluruh wilayah PBD secara luas lalu biarkan Gemini menyaring mana yang benar-benar aspirasi warga.',
    queries: [
      `"Papua Barat Daya" ${CRIME_EXCLUDE}`,
      `("Kota Sorong" OR "Kabupaten Sorong") ${CRIME_EXCLUDE}`,
      `("Raja Ampat" OR "Sorong Selatan" OR "Tambrauw" OR "Maybrat") ${CRIME_EXCLUDE}`,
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
      `("Papua Barat Daya" OR "Sorong" OR "Raja Ampat" OR "Tambrauw" OR "Maybrat" OR "Sorong Selatan") (${custom}) ${CRIME_EXCLUDE}${whenSuffix}`,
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
            'User-Agent': 'Mozilla/5.0 (compatible; DPDRIPBDRadar/2.1)',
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
