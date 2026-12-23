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
    shortScope: 'Otda, Hak Ulayat, Adat, Honorer & Layanan Pemda',
    fullScope:
      'Otonomi daerah, pemekaran wilayah, pertanahan & hak ulayat, masyarakat adat, aspirasi honorer/ASN, serta tata kelola layanan pemerintahan daerah.',
  },
  'Komite II': {
    code: 'Komite II',
    senatorName: 'Agustinus R. Kambuaya, S.I.P., S.H.',
    memberCode: 'B-151',
    shortScope: 'Jalan Rusak, Sinyal, Listrik, Air Bersih & SDA',
    fullScope:
      'Jalan, jembatan, Trans Papua, pelabuhan, bandara, sinyal/blankspot internet, listrik PLN, air bersih PDAM, banjir/longsor/drainase, tambang, pertanian, dan perikanan.',
  },
  'Komite III': {
    code: 'Komite III',
    senatorName: 'H. Hartono',
    memberCode: 'B-152',
    shortScope: 'Pendidikan, Kesehatan, Ketenagakerjaan & Sosial',
    fullScope:
      'Sekolah, guru, beasiswa, rumah sakit/RSUD, puskesmas, dokter, obat, stunting, BPJS, ketenagakerjaan/PHK, dan bantuan sosial warga terdampak bencana.',
  },
  'Komite IV': {
    code: 'Komite IV',
    senatorName: 'Pdt. Mamberob Y. Rumakiek, S.Si., M.Kesos.',
    memberCode: 'B-150',
    shortScope: 'Dana Otsus, APBD/APBN, UMKM & Harga Pangan',
    fullScope:
      'Dana Otonomi Khusus (Otsus), dana desa, APBN/APBD, UMKM, koperasi, pasar rakyat, inflasi, harga sembako/beras, dan kelangkaan BBM/elpiji.',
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
    patterns: [
      /kota\s+sorong/i,
      /\bsorong\s+(utara|timur|barat|manoi|kota)\b/i,
      /\bklaurung\b/i,
      /\bmaladum\b/i,
      /\bsorong\b/i,
    ],
  },
];

const COMMITTEE_RULES: {
  committee: IssueRadarCommittee;
  topicTag: string;
  keywords: RegExp[];
}[] = [
  {
    committee: 'Komite II',
    topicTag: 'Infrastruktur & Layanan Dasar',
    keywords: [
      /jalan\s+rusak/i,
      /jalan\s+berlubang/i,
      /ruas\s+jalan/i,
      /trans\s+papua/i,
      /infrastruktur/i,
      /jembatan/i,
      /bandara/i,
      /pelabuhan/i,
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
      /telekomunikasi/i,
      /susah\s+sinyal/i,
      /blankspot/i,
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
    topicTag: 'Pendidikan, Kesehatan & Sosial',
    keywords: [
      /kesehatan/i,
      /rumah\s+sakit/i,
      /\brsud\b/i,
      /puskesmas/i,
      /stunting/i,
      /gizi\s+buruk/i,
      /dokter/i,
      /tenaga\s+medis/i,
      /obat\s+kosong/i,
      /obat/i,
      /malaria/i,
      /pendidikan/i,
      /sekolah/i,
      /\bguru\b/i,
      /mahasiswa/i,
      /beasiswa/i,
      /bpjs/i,
      /ketenagakerjaan/i,
      /tenaga\s+kerja/i,
      /\bphk\b/i,
      /buruh/i,
      /bantuan\s+sosial/i,
      /kebakaran/i,
      /korban/i,
      /pengungsi/i,
    ],
  },
  {
    committee: 'Komite IV',
    topicTag: 'Ekonomi, Pangan & Dana Otsus',
    keywords: [
      /\botsus\b/i,
      /otonomi\s+khusus/i,
      /dana\s+desa/i,
      /anggaran/i,
      /koperasi/i,
      /\bumkm\b/i,
      /\bukm\b/i,
      /inflasi/i,
      /harga\s+pangan/i,
      /harga\s+beras/i,
      /harga\s+mahal/i,
      /sembako/i,
      /\bbbm\b/i,
      /elpiji/i,
      /pedagang/i,
      /pasar/i,
      /tunggakan/i,
      /belum\s+cair/i,
    ],
  },
  {
    committee: 'Komite I',
    topicTag: 'Hak Ulayat, Adat & Pemerintahan',
    keywords: [
      /masyarakat\s+adat/i,
      /\badat\b/i,
      /hak\s+ulayat/i,
      /tanah\s+adat/i,
      /sengketa\s+(tanah|lahan)/i,
      /pertanahan/i,
      /pemalangan/i,
      /palang/i,
      /pemekaran/i,
      /\bhonorer\b/i,
      /\basn\b/i,
      /tunjangan/i,
      /pelayanan\s+publik/i,
      /ktp|dukcapil/i,
      /kepala\s+kampung/i,
    ],
  },
];

// Hard exclusions: pure police crime blotter, routine politics, ceremonies, sports, weather
const NON_ASPIRATION_EXCLUSION_PATTERNS: RegExp[] = [
  /pencabulan/i,
  /cabuli/i,
  /setubuhi/i,
  /pemerkosaan/i,
  /asusila/i,
  /pembunuhan/i,
  /aniaya|penganiayaan/i,
  /pencurian|curanmor|maling/i,
  /\bbegal\b/i,
  /narkoba|sabu|ganja/i,
  /satreskrim|satresnarkoba|ditreskrimum|ditresnarkoba/i,
  /tahan\s+oknum|ditangkap\s+polisi|ringkus\s+pelaku|bekuk\s+pelaku/i,
  /\bmiras\b|minuman\s+keras/i,
  /judi\s+online|togel/i,
  /lakalantas|kecelakaan\s+tunggal|tabrakan\s+maut/i,
  /ucapkan\s+selamat|selamat\s+hari|dirgahayu|\bhut\s+ke/i,
  /apel\s+(pagi|gabungan|siaga|gelar)/i,
  /halal\s+bihalal|buka\s+puasa\s+bersama|ramah\s+tamah|pisah\s+sambut|silaturahmi/i,
  /jalan\s+santai|senam\s+bersama|turnamen|pertandingan|lomba\s+/i,
  /prakiraan\s+cuaca|jadwal\s+(kapal|sholat|shalat|imsak)/i,
  /setujui\s+apbd|paripurna\s+pengesahan|target\s+distribusi/i,
  /ucapan\s+natal|tahun\s+baru\s+20/i,
];

const ASPIRATION_SIGNAL_PATTERNS: RegExp[] = [
  /jalan\s+rusak|jalan\s+berlubang|jembatan\s+(rusak|putus|ambruk)/i,
  /susah\s+sinyal|blankspot|jaringan\s+(lemah|hilang|terputus)/i,
  /listrik\s+padam|mati\s+lampu|krisis\s+listrik/i,
  /krisis\s+air|air\s+bersih|pdam\s+(macet|mati|tidak\s+mengalir)/i,
  /sekolah\s+rusak|kurang\s+guru|bantuan\s+pendidikan|beasiswa/i,
  /obat\s+kosong|kekurangan\s+(dokter|tenaga\s+medis)|layanan\s+(puskesmas|rsud|bpjs)/i,
  /banjir|longsor|drainase|sampah\s+menumpuk|terisolir|abrasi/i,
  /warga\s+(keluhkan|mengeluh|minta|desak|tuntut|protes)/i,
  /masyarakat\s+(keluhkan|mengeluh|minta|desak|tuntut|protes|adat)/i,
  /aspirasi|keluhan|tuntutan|hak\s+ulayat|tanah\s+adat|pemalangan/i,
  /belum\s+cair|tunggakan|mangkrak|terbengkalai/i,
  /harga\s+(mahal|naik|melambung)|kelangkaan|langka/i,
  /stunting|gizi\s+buruk|pengungsi|korban\s+(banjir|kebakaran|longsor)/i,
  /\bhonorer\b|\bphk\b|dampak\s+tambang/i,
  /demo\b|unjuk\s+rasa|mogok/i,
];

const HIGH_URGENCY_PATTERNS = [
  /kebakaran/i,
  /banjir/i,
  /longsor/i,
  /bencana/i,
  /darurat/i,
  /korban/i,
  /pengungsi/i,
  /palang|pemalangan|blokade/i,
  /demo\b|unjuk\s+rasa|mogok/i,
  /rusak\s+parah|ambruk|putus|terisolir/i,
  /krisis|kelangkaan|obat\s+kosong/i,
  /stunting|gizi\s+buruk/i,
  /keluhkan|protes/i,
];

const MEDIUM_URGENCY_PATTERNS = [
  /jalan\s+rusak|rusak|berlubang/i,
  /sinyal|blankspot|listrik|air\s+bersih/i,
  /hak\s+ulayat|adat|honorer/i,
  /otsus|dana\s+desa|belum\s+cair|tunggakan/i,
  /sekolah|guru|beasiswa|puskesmas|rsud|bpjs/i,
  /harga|sembako|bbm|elpiji|umkm/i,
  /sampah|drainase|tambang/i,
  /aspirasi|keluhan|tuntutan/i,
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
  const isExcluded = NON_ASPIRATION_EXCLUSION_PATTERNS.some((re) => re.test(combined));
  const hasAspirationSignal = ASPIRATION_SIGNAL_PATTERNS.some((re) => re.test(combined));

  let bestCommittee: IssueRadarCommittee = 'Komite I';
  let bestTopic = 'Aspirasi Daerah';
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
  let issueReason = 'Bukan aspirasi, keluhan warga, atau kendala layanan publik.';

  if (!mentionsPbd && regency === 'Tingkat Provinsi PBD') {
    isIssue = false;
    issueReason = 'Di luar cakupan wilayah Provinsi Papua Barat Daya.';
  } else if (isExcluded) {
    isIssue = false;
    issueReason = 'Berita kriminal polisi, seremonial, atau agenda rutin (bukan aspirasi warga).';
  } else if (hasAspirationSignal) {
    isIssue = true;
    issueReason = `Memuat aspirasi/keluhan ${bestTopic.toLowerCase()} di ${regency}.`;
  } else {
    isIssue = false;
    issueReason = 'Tidak memuat keluhan, usulan, atau kendala konkret masyarakat PBD.';
  }

  const cleanSnippet = (input.snippet ?? '').replace(/\s+/g, ' ').trim();
  const senatorName = COMMITTEE_TO_SENATOR[bestCommittee];

  const summary =
    cleanSnippet.length >= 35 &&
    !cleanSnippet.toLowerCase().startsWith(input.title.slice(0, 25).toLowerCase())
      ? cleanSnippet.replace(/\u2014/g, ',').slice(0, 260)
      : `Aspirasi terkait ${bestTopic.toLowerCase()} di ${regency} (sumber: ${input.sourceName || 'media publik'}) untuk perhatian ${bestCommittee}.`;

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

async function classifySingleChunkWithGemini(
  items: { title: string; snippet?: string; sourceName?: string }[],
  fallback: ClassifiedIssueResult[],
  apiKey: string,
  model: string
): Promise<ClassifiedBatchResult> {
  const promptItems = items.map((it, idx) => ({
    index: idx,
    title: it.title,
    snippet: (it.snippet ?? '').slice(0, 240),
    source: it.sourceName ?? '',
  }));

  const prompt = `Anda adalah analis penjaringan ASPIRASI MASYARAKAT dari media untuk Kantor Perwakilan DPD RI Provinsi Papua Barat Daya (PBD).
Definisi ASPIRASI yang dicari: suara, keluhan, usulan, tuntutan, atau kendala nyata yang dirasakan warga/masyarakat daerah di Papua Barat Daya supaya diperjuangkan atau ditindaklanjuti oleh wakil rakyat DPD RI ke pemerintah pusat/daerah.

Kembalikan JSON array dengan panjang persis ${items.length} elemen.

ATURAN KETAT PENILAIAN "isIssue" (SANGAT PENTING):
- isIssue = true HANYA JIKA berita benar-benar berisi aspirasi/keluhan/kendala nyata masyarakat di Papua Barat Daya (Kota Sorong, Kab. Sorong, Sorong Selatan, Raja Ampat, Tambrauw, Maybrat), contoh:
  * Infrastruktur & layanan dasar: warga keluhkan jalan rusak/jembatan putus, kampung terisolir, susah sinyal/blankspot internet, listrik PLN sering padam, krisis air bersih/PDAM, banjir/drainase tersumbat, sampah menumpuk, dampak lingkungan/tambang ke warga, keluhan nelayan/petani.
  * Pendidikan, kesehatan & sosial: sekolah rusak, kurang guru, butuh bantuan pendidikan/beasiswa, puskesmas/RSUD kekurangan dokter/obat/masalah BPJS, stunting/gizi buruk, keluhan PHK/ketenagakerjaan, korban bencana butuh bantuan.
  * Ekonomi & fiskal rakyat: keluhan penyaluran Dana Otsus/Dana Desa yang terhambat/belum cair, lonjakan harga sembako/beras/BBM/elpiji langka yang memberatkan warga, keluhan UMKM/koperasi/pedagang pasar.
  * Adat & tata kelola daerah: tuntutan masyarakat adat/hak ulayat/sengketa tanah adat, keluhan tenaga honorer/ASN, usulan pemekaran/pelayanan publik pemda yang macet.

- isIssue = false (WAJIB TOLAK!) untuk SEMUA kategori berikut:
  1. Berita kriminal/pidana polisi murni (pencabulan, pemerkosaan, pembunuhan, penganiayaan, pencurian, curanmor, begal, narkoba, miras, perjudian, penangkapan/penahanan pelaku oleh Polda/Polres).
  2. Kecelakaan lalu lintas biasa (tabrakan kendaraan biasa tanpa keluhan jalan rusak).
  3. Berita seremonial, acara rutin, atau berita politik/instansi normatif (apel, HUT, ucapan selamat, rapat fraksi/pengesahan APBD rutin, kunjungan seremonial, target distribusi/penyaluran bantuan pemerintah yang berjalan normal tanpa keluhan warga).
  4. Olahraga, turnamen, hiburan, jadwal kapal, prakiraan cuaca, promosi.
  5. Peristiwa di luar Provinsi Papua Barat Daya.

Pemetaan Komite DPD RI (untuk berita yang lolos):
- "Komite I": Hak ulayat, masyarakat adat, sengketa tanah adat, tenaga honorer/ASN, pemekaran, pelayanan administrasi pemerintahan daerah.
- "Komite II": Jalan rusak, jembatan, Trans Papua, susah sinyal/blankspot, listrik PLN, air bersih PDAM, banjir/longsor/drainase/sampah, dampak tambang/lingkungan, keluhan pertanian/perikanan/nelayan.
- "Komite III": Sekolah rusak, guru, beasiswa/bantuan pendidikan, RSUD/puskesmas/dokter/obat, BPJS, stunting, ketenagakerjaan/PHK, bantuan korban bencana.
- "Komite IV": Dana Otsus, dana desa, harga sembako/beras/BBM/elpiji mahal atau langka, keluhan UMKM/koperasi/pedagang pasar.

Format tiap elemen JSON:
- "index": number
- "isIssue": boolean
- "issueReason": string (maks 14 kata alasan jelas kenapa lolos sebagai aspirasi warga atau ditolak)
- "regency": salah satu dari ["Tingkat Provinsi PBD","Kota Sorong","Kabupaten Sorong","Kabupaten Sorong Selatan","Kabupaten Raja Ampat","Kabupaten Tambrauw","Kabupaten Maybrat"]
- "committee": salah satu dari ["Komite I","Komite II","Komite III","Komite IV"]
- "topicTag": 1-3 kata topik spesifik (contoh: "Jalan Rusak", "Susah Sinyal", "Bantuan Pendidikan", "Air Bersih", "Hak Ulayat", "Harga Sembako")
- "urgency": salah satu dari ["Tinggi","Sedang","Rendah"]
- "summary": ringkasan 1-2 kalimat bahasa Indonesia baku bergaya BUTIR ASPIRASI (sebut lokasi, keluhan/kendala yang dirasakan warga, dan harapan tindak lanjutnya), tanpa tanda em dash

Data berita:
${JSON.stringify(promptItems)}`;

  try {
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
      // Extra deterministic safety net: never let explicit police crime blotter slip through
      const combined = `${items[idx].title} ${items[idx].snippet ?? ''}`;
      const hardCrimeBlock =
        /pencabulan|cabuli|setubuhi|pemerkosaan|pembunuhan|curanmor|narkoba|sabu|ditreskrimum|satresnarkoba|tahan\s+oknum/i.test(
          combined
        );

      const isIssue = hardCrimeBlock
        ? false
        : typeof ai.isIssue === 'boolean'
          ? ai.isIssue
          : base.isIssue;
      const issueReason = hardCrimeBlock
        ? 'Berita kriminal/pidana polisi (bukan aspirasi masyarakat untuk DPD RI).'
        : typeof ai.issueReason === 'string' && ai.issueReason.trim().length > 3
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

/**
 * Gemini AI 2-stage screening (isIssue + Committee mapping + Aspiration Summary).
 * Automatically chunks large batches (e.g. rescreening 60+ items) into groups of 20.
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

  const CHUNK_SIZE = 20;
  if (items.length <= CHUNK_SIZE) {
    return classifySingleChunkWithGemini(items, fallback, apiKey, model);
  }

  const chunkPromises: Promise<ClassifiedBatchResult>[] = [];
  for (let start = 0; start < items.length; start += CHUNK_SIZE) {
    const sliceItems = items.slice(start, start + CHUNK_SIZE);
    const sliceFallback = fallback.slice(start, start + CHUNK_SIZE);
    chunkPromises.push(
      classifySingleChunkWithGemini(sliceItems, sliceFallback, apiKey, model)
    );
  }

  const chunkResults = await Promise.all(chunkPromises);
  const allResults: ClassifiedIssueResult[] = [];
  let usedGemini = false;
  let lastFallbackReason: string | undefined;

  for (const chunkRes of chunkResults) {
    allResults.push(...chunkRes.items);
    if (chunkRes.engine === 'gemini') usedGemini = true;
    if (chunkRes.fallbackReason) lastFallbackReason = chunkRes.fallbackReason;
  }

  return {
    items: allResults,
    engine: usedGemini ? 'gemini' : 'lokal',
    model: usedGemini ? model : 'aturan-lokal-pbd',
    fallbackReason: lastFallbackReason,
  };
}

export async function classifyIssuesBatch(
  items: { title: string; snippet?: string; sourceName?: string }[]
): Promise<ClassifiedIssueResult[]> {
  const result = await classifyIssuesBatchWithMeta(items);
  return result.items;
}
