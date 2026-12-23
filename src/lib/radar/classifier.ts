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

export const COMMITTEE_DETAILS: Record<
  IssueRadarCommittee,
  {
    code: string;
    senatorName: string;
    memberCode: string;
    shortScope: string;
    fullScope: string;
  }
> = {
  'Komite I': {
    code: 'Komite I',
    senatorName: 'Paul Finsen Mayor, S.I.P., CM.NNLP',
    memberCode: 'B-149',
    shortScope: 'Otda, Hukum, Pertanahan, Adat & Keamanan',
    fullScope:
      'Otonomi daerah, pemerintahan kampung/distrik, pertanahan & hak ulayat, masyarakat adat, hukum, keamanan, pemilu, serta tata kelola ASN.',
  },
  'Komite II': {
    code: 'Komite II',
    senatorName: 'Agustinus R. Kambuaya, S.I.P., S.H.',
    memberCode: 'B-151',
    shortScope: 'Infrastruktur, Jalan, SDA, Energi & Lingkungan',
    fullScope:
      'Jalan, jembatan, Trans Papua, pelabuhan, bandara, listrik PLN, air bersih PDAM, sinyal/internet, tambang, banjir/longsor, pertanian, dan perikanan.',
  },
  'Komite III': {
    code: 'Komite III',
    senatorName: 'H. Hartono',
    memberCode: 'B-152',
    shortScope: 'Kesehatan, Pendidikan, Sosial & Ketenagakerjaan',
    fullScope:
      'Rumah sakit, puskesmas, tenaga medis, stunting, sekolah, guru, beasiswa, ketenagakerjaan, perlindungan sosial, bencana/korban, dan pariwisata.',
  },
  'Komite IV': {
    code: 'Komite IV',
    senatorName: 'Pdt. Mamberob Y. Rumakiek, S.Si., M.Kesos.',
    memberCode: 'B-150',
    shortScope: 'APBN/APBD, Dana Otsus, UMKM & Harga Pangan',
    fullScope:
      'Kebijakan fiskal, APBN/APBD, Dana Otonomi Khusus (Otsus), dana desa, koperasi, UMKM, perbankan, inflasi, harga sembako/BBM, dan investasi.',
  },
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
  isIssue: boolean;
  issueReason: string;
  regency: IssueRadarRegency;
  committee: IssueRadarCommittee;
  senatorName: string;
  topicTag: string;
  urgency: IssueRadarUrgency;
  summary: string;
}

const PBD_LOCATION_PATTERNS: RegExp[] = [
  /papua\s+barat\s+daya/i,
  /\bpbd\b/i,
  /\bsorong\b/i,
  /\bsorsel\b/i,
  /\bteminabuan\b/i,
  /raja\s+ampat/i,
  /\bwaisai\b/i,
  /\bmisool\b/i,
  /\bwaigeo\b/i,
  /\btambrauw\b/i,
  /\bfef\b/i,
  /\bsausapor\b/i,
  /\bmaybrat\b/i,
  /\bkumurkek\b/i,
  /\bayamaru\b/i,
  /\baifat\b/i,
  /\baitinyo\b/i,
  /\baimas\b/i,
  /\bklamono\b/i,
  /\bsalawati\b/i,
  /\bklaurung\b/i,
  /\bmaladum\b/i,
];

const REGENCY_RULES: { regency: IssueRadarRegency; patterns: RegExp[] }[] = [
  {
    regency: 'Kabupaten Sorong Selatan',
    patterns: [/sorong\s+selatan/i, /\bsorsel\b/i, /\bteminabuan\b/i, /\binanwatan\b/i],
  },
  {
    regency: 'Kabupaten Raja Ampat',
    patterns: [/raja\s+ampat/i, /\bwaisai\b/i, /\bmisool\b/i, /\bwaigeo\b/i, /\bbatanta\b/i],
  },
  {
    regency: 'Kabupaten Tambrauw',
    patterns: [/\btambrauw\b/i, /\bfef\b/i, /\bsausapor\b/i, /\bmubrani\b/i, /\bkebar\b/i],
  },
  {
    regency: 'Kabupaten Maybrat',
    patterns: [/\bmaybrat\b/i, /\bkumurkek\b/i, /\bayamaru\b/i, /\baifat\b/i, /\baitinyo\b/i],
  },
  {
    regency: 'Kabupaten Sorong',
    patterns: [
      /kabupaten\s+sorong/i,
      /kab\.\s*sorong/i,
      /\baimas\b/i,
      /\bklamono\b/i,
      /\bsalawati\b/i,
      /\bmariyat\b/i,
      /\bseget\b/i,
    ],
  },
  {
    regency: 'Kota Sorong',
    patterns: [/kota\s+sorong/i, /\bsorong\s+(utara|timur|barat|manoi|kota)\b/i, /\bklaurung\b/i, /\bmaladum\b/i, /\bsorong\b/i],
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
      /jalan\s+berlubang/i,
      /ruas\s+jalan/i,
      /trans\s+papua/i,
      /infrastruktur/i,
      /jembatan/i,
      /bandara/i,
      /penerbangan/i,
      /pelabuhan/i,
      /kapal/i,
      /listrik/i,
      /mati\s+lampu/i,
      /padam/i,
      /\bpln\b/i,
      /air\s+bersih/i,
      /\bpdam\b/i,
      /tambang/i,
      /nikel/i,
      /lingkungan/i,
      /pencemaran/i,
      /hutan/i,
      /pertanian/i,
      /petani/i,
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
      /abrasi/i,
      /terisolir/i,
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
      /tenaga\s+medis/i,
      /perawat/i,
      /obat/i,
      /malaria/i,
      /\bdbd\b/i,
      /pendidikan/i,
      /sekolah/i,
      /\bguru\b/i,
      /mahasiswa/i,
      /beasiswa/i,
      /kampus/i,
      /bpjs/i,
      /ketenagakerjaan/i,
      /tenaga\s+kerja/i,
      /\bphk\b/i,
      /buruh/i,
      /sosial/i,
      /bantuan/i,
      /kebakaran/i,
      /korban/i,
      /pengungsi/i,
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
      /harga\s+beras/i,
      /sembako/i,
      /\bbbm\b/i,
      /elpiji/i,
      /pasar/i,
      /ekonomi/i,
      /investasi/i,
      /perbankan/i,
      /dana\s+desa/i,
      /tunggakan/i,
      /belum\s+cair/i,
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
      /sengketa/i,
      /tanah/i,
      /pertanahan/i,
      /hukum/i,
      /korupsi/i,
      /polisi/i,
      /kapolda/i,
      /kapolres/i,
      /keamanan/i,
      /konflik/i,
      /palang/i,
      /pemalangan/i,
      /demo\b/i,
      /unjuk\s+rasa/i,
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
      /\basn\b/i,
      /honorer/i,
      /pegawai/i,
      /pemerintahan/i,
    ],
  },
];

const ISSUE_SIGNAL_PATTERNS: RegExp[] = [
  /rusak/i,
  /berlubang/i,
  /ambruk/i,
  /putus/i,
  /terisolir/i,
  /banjir/i,
  /longsor/i,
  /bencana/i,
  /kebakaran/i,
  /gempa/i,
  /abrasi/i,
  /darurat/i,
  /keluh/i,
  /protes/i,
  /demo\b/i,
  /unjuk\s+rasa/i,
  /mogok/i,
  /palang/i,
  /blokade/i,
  /tuntut/i,
  /desak/i,
  /aspirasi/i,
  /kendala/i,
  /masalah/i,
  /hambat/i,
  /krisis/i,
  /langka/i,
  /mahal/i,
  /lonjakan/i,
  /inflasi/i,
  /kekurangan/i,
  /minim\b/i,
  /belum\s+cair/i,
  /tunggakan/i,
  /mangkrak/i,
  /terbengkalai/i,
  /padam/i,
  /mati\s+lampu/i,
  /pencemaran/i,
  /ilegal/i,
  /sengketa/i,
  /konflik/i,
  /korupsi/i,
  /dugaan/i,
  /penyimpangan/i,
  /stunting/i,
  /gizi\s+buruk/i,
  /wabah/i,
  /korban/i,
  /pengungsi/i,
  /miras/i,
  /\bphk\b/i,
  /pengangguran/i,
  /sorot/i,
  /evaluasi/i,
  /pengawasan/i,
  /minta\s+(pemerintah|pemda|segera)/i,
  /sampah/i,
  /drainase/i,
  /air\s+bersih/i,
  /honorer/i,
];

const CEREMONIAL_ONLY_PATTERNS: RegExp[] = [
  /ucapkan\s+selamat/i,
  /selamat\s+hari/i,
  /dirgahayu/i,
  /\bhut\s+ke/i,
  /apel\s+(pagi|gabungan|siaga)/i,
  /halal\s+bihalal/i,
  /buka\s+puasa\s+bersama/i,
  /jalan\s+santai/i,
  /senam\s+bersama/i,
  /turnamen/i,
  /lomba\s+(menyanyi|tari|mewarnai|masak)/i,
  /ramah\s+tamah/i,
  /pisah\s+sambut/i,
  /silaturahmi/i,
  /prakiraan\s+cuaca/i,
  /jadwal\s+(kapal|sholat|shalat|imsak)/i,
  /promo\s+/i,
  /ucapan\s+natal/i,
  /tahun\s+baru\s+20/i,
];

const HIGH_URGENCY_PATTERNS = [
  /kebakaran/i,
  /banjir/i,
  /longsor/i,
  /bencana/i,
  /darurat/i,
  /korban/i,
  /konflik/i,
  /palang/i,
  /blokade/i,
  /demo\b/i,
  /unjuk\s+rasa/i,
  /mogok/i,
  /rusak\s+parah/i,
  /ambruk/i,
  /putus/i,
  /terisolir/i,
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
  /jalan\s+rusak/i,
  /rusak/i,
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
  /honorer/i,
  /sampah/i,
  /drainase/i,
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
  const mentionsPbd = PBD_LOCATION_PATTERNS.some((re) => re.test(combined));
  const hasIssueSignal = ISSUE_SIGNAL_PATTERNS.some((re) => re.test(combined));
  const isCeremonial = CEREMONIAL_ONLY_PATTERNS.some((re) => re.test(input.title));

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

  let isIssue = false;
  let issueReason = 'Berita umum tanpa kendala atau aspirasi publik yang menonjol.';

  if (!mentionsPbd && regency === 'Tingkat Provinsi PBD') {
    isIssue = false;
    issueReason = 'Tidak menyebut lokasi di Provinsi Papua Barat Daya.';
  } else if (hasIssueSignal) {
    isIssue = true;
    issueReason = `Memuat kendala/isu ${bestTopic.toLowerCase()} di ${regency}.`;
  } else if (isCeremonial) {
    isIssue = false;
    issueReason = 'Berita seremonial atau agenda rutin tanpa kendala publik.';
  } else if (bestScore >= 3 && urgency !== 'Rendah') {
    isIssue = true;
    issueReason = `Relevan dengan bidang pengawasan ${bestCommittee} di ${regency}.`;
  }

  const cleanSnippet = (input.snippet ?? '').replace(/\s+/g, ' ').trim();
  const senatorName = COMMITTEE_TO_SENATOR[bestCommittee];

  const summary =
    cleanSnippet.length >= 35 &&
    !cleanSnippet.toLowerCase().startsWith(input.title.slice(0, 25).toLowerCase())
      ? cleanSnippet.replace(/\u2014/g, ',').slice(0, 260)
      : `Sorotan ${bestTopic.toLowerCase()} di ${regency} dari ${input.sourceName || 'media publik'} untuk perhatian ${bestCommittee} (${senatorName}).`;

  return {
    isIssue,
    issueReason,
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
  fallbackReason?: string;
}

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

/**
 * Gemini AI 2-stage screening (isIssue + Committee mapping + Executive Summary).
 * Uses GEMINI_MODEL (default: gemini-3.5-flash-lite) and falls back cleanly
 * to classifyIssueDeterministic if the key is missing or quota is exhausted.
 */
export async function classifyIssuesBatchWithMeta(
  items: { title: string; snippet?: string; sourceName?: string }[]
): Promise<ClassifiedBatchResult> {
  const fallback = items.map((item) => classifyIssueDeterministic(item));
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = (process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim();

  if (!apiKey || items.length === 0) {
    return {
      items: fallback,
      engine: 'lokal',
      model: 'aturan-lokal-pbd',
      fallbackReason: !apiKey ? 'GEMINI_API_KEY belum diatur di environment.' : undefined,
    };
  }

  try {
    const promptItems = items.map((it, idx) => ({
      index: idx,
      title: it.title,
      snippet: (it.snippet ?? '').slice(0, 240),
      source: it.sourceName ?? '',
    }));

    const prompt = `Anda adalah analis screening berita Kantor Perwakilan DPD RI Provinsi Papua Barat Daya (PBD).
Tugas Anda menyaring berita dan mengelompokkannya ke Komite DPD RI untuk laporan Kepala Kantor dan 4 Senator PBD.
Kembalikan JSON array dengan panjang persis ${items.length} elemen.

Aturan penilaian "isIssue" (SANGAT PENTING):
- true: HANYA jika berita membahas kendala, permasalahan daerah, keluhan masyarakat, kerusakan infrastruktur (misal jalan rusak, jembatan putus, banjir, listrik padam, air bersih), bencana, konflik/sengketa tanah/adat, krisis layanan kesehatan/pendidikan, masalah anggaran/Dana Otsus/harga pangan, aksi protes/tuntutan, korupsi, atau aspirasi publik di wilayah Papua Barat Daya (Kota Sorong, Kab. Sorong, Sorong Selatan, Raja Ampat, Tambrauw, Maybrat).
- false: Jika berita hanya seremonial biasa (apel, ucapan selamat, HUT, jalan santai, olahraga/turnamen rutin, hiburan, promosi, prakiraan cuaca normal, jadwal kapal) ATAU peristiwa di luar Provinsi Papua Barat Daya.

Pemetaan Komite DPD RI:
- "Komite I": Otonomi daerah, pemerintahan daerah, pertanahan/hak ulayat, masyarakat adat, hukum, HAM, keamanan, konflik sosial, pemilu, ASN/honorer.
- "Komite II": Infrastruktur (jalan rusak, jembatan, Trans Papua, bandara, pelabuhan), listrik/PLN, air bersih/PDAM, sinyal/internet, SDA, tambang, lingkungan, banjir/longsor/drainase/sampah, pertanian, perikanan.
- "Komite III": Kesehatan (RSUD, puskesmas, dokter, obat, stunting, BPJS), pendidikan (sekolah, guru, mahasiswa, beasiswa), ketenagakerjaan, bantuan sosial, kebakaran/korban bencana, pariwisata, kebudayaan.
- "Komite IV": APBN/APBD, Dana Otonomi Khusus (Otsus), dana desa, pajak, UMKM, koperasi, perbankan, inflasi, harga sembako/BBM, investasi/ekonomi daerah.

Setiap elemen JSON wajib memiliki:
- "index": number
- "isIssue": boolean
- "issueReason": string (maks 14 kata alasan kenapa berita ini termasuk kendala PBD atau disaring keluar)
- "regency": salah satu dari ["Tingkat Provinsi PBD","Kota Sorong","Kabupaten Sorong","Kabupaten Sorong Selatan","Kabupaten Raja Ampat","Kabupaten Tambrauw","Kabupaten Maybrat"]
- "committee": salah satu dari ["Komite I","Komite II","Komite III","Komite IV"]
- "topicTag": 1-3 kata topik spesifik (contoh: "Jalan Rusak", "Banjir & Drainase", "Dana Otsus", "Layanan Puskesmas", "Hak Ulayat")
- "urgency": salah satu dari ["Tinggi","Sedang","Rendah"]
- "summary": ringkasan eksekutif 1-2 kalimat bahasa Indonesia baku yang langsung menyebut inti kendala dan lokasinya, tanpa tanda em dash

Data berita:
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
            temperature: 0.1,
            responseMimeType: 'application/json',
            responseSchema: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  index: { type: 'INTEGER' },
                  isIssue: { type: 'BOOLEAN' },
                  issueReason: { type: 'STRING' },
                  regency: { type: 'STRING', enum: [...RADAR_REGENCIES] },
                  committee: { type: 'STRING', enum: [...RADAR_COMMITTEES] },
                  topicTag: { type: 'STRING' },
                  urgency: { type: 'STRING', enum: [...RADAR_URGENCIES] },
                  summary: { type: 'STRING' },
                },
                required: [
                  'index',
                  'isIssue',
                  'issueReason',
                  'regency',
                  'committee',
                  'topicTag',
                  'urgency',
                  'summary',
                ],
              },
            },
          },
        }),
      }
    );

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      console.warn(
        `Gemini (${model}) HTTP ${res.status}, fallback to lokal:`,
        errText.slice(0, 240)
      );
      return {
        items: fallback,
        engine: 'lokal',
        model: 'aturan-lokal-pbd',
        fallbackReason: `Gemini ${model} merespons HTTP ${res.status}.`,
      };
    }

    const json = await res.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof rawText !== 'string' || !rawText.trim()) {
      return {
        items: fallback,
        engine: 'lokal',
        model: 'aturan-lokal-pbd',
        fallbackReason: `Respons ${model} kosong.`,
      };
    }

    const cleanedText = rawText
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();

    const parsed = JSON.parse(cleanedText) as Array<
      Partial<ClassifiedIssueResult> & { index?: number }
    >;
    if (!Array.isArray(parsed)) {
      return {
        items: fallback,
        engine: 'lokal',
        model: 'aturan-lokal-pbd',
        fallbackReason: `Format JSON dari ${model} tidak valid.`,
      };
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
      const isIssue = typeof ai.isIssue === 'boolean' ? ai.isIssue : base.isIssue;
      const issueReason =
        typeof ai.issueReason === 'string' && ai.issueReason.trim().length > 3
          ? ai.issueReason.replace(/\u2014/g, ',').trim().slice(0, 140)
          : base.issueReason;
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
          ? ai.topicTag.replace(/\u2014/g, ',').trim().slice(0, 48)
          : base.topicTag;

      return {
        isIssue,
        issueReason,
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
    return {
      items: fallback,
      engine: 'lokal',
      model: 'aturan-lokal-pbd',
      fallbackReason: 'Koneksi ke layanan Gemini gagal, menggunakan aturan lokal.',
    };
  }
}

export async function classifyIssuesBatch(
  items: { title: string; snippet?: string; sourceName?: string }[]
): Promise<ClassifiedIssueResult[]> {
  const result = await classifyIssuesBatchWithMeta(items);
  return result.items;
}
