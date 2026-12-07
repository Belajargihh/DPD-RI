import { NextRequest, NextResponse } from 'next/server';
import { OFFICE_INFO, PBD_REGENCIES } from '@/lib/constants';
import { getPosts, getSenators } from '@/lib/data/store';
import { formatIndonesianDate } from '@/lib/utils';

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

const OUT_OF_TOPIC_REPLY =
  'Mohon maaf, layanan informasi ini dikhususkan untuk pembahasan mengenai **Dewan Perwakilan Daerah Republik Indonesia (DPD RI)**, profil **4 Senator Daerah Pemilihan Papua Barat Daya**, informasi & lokasi kantor perwakilan di Kota Sorong, publikasi kegiatan resmi, serta penyampaian aspirasi masyarakat.\n\nSilakan ajukan pertanyaan yang berkaitan dengan layanan tersebut.';

const GREETING_PATTERN =
  /^(halo|hallo|hai|hi|hey|selamat\s*(pagi|siang|sore|malam)|assalamualaikum|salam|shalom|permisi|tes|test|p)\b/i;

const ON_TOPIC_KEYWORDS = [
  'dpd',
  'senator',
  'papua',
  'barat daya',
  'pbd',
  'sorong',
  'raja ampat',
  'tambrauw',
  'maybrat',
  'aspirasi',
  'aduan',
  'pengaduan',
  'lapor',
  'audiensi',
  'tiket',
  'lacak',
  'asp-pbd',
  'kantor',
  'alamat',
  'lokasi',
  'peta',
  'maps',
  'kontak',
  'telepon',
  'email',
  'jam',
  'buka',
  'layanan',
  'operasional',
  'berita',
  'kegiatan',
  'reses',
  'pengumuman',
  'komite',
  'alkel',
  'alat kelengkapan',
  'buld',
  'ppuu',
  'purt',
  'bksp',
  'bap',
  'b-149',
  'b-150',
  'b-151',
  'b-152',
  'tugas',
  'fungsi',
  'wewenang',
  'undang',
  'uud',
  'pasal 22',
  'legislasi',
  'anggaran',
  'pengawasan',
  'otonomi',
  'otsus',
  'struktur',
  'sekretariat',
  'humas',
  'sosmed',
  'instagram',
  'tiktok',
  'facebook',
  'paul',
  'finsen',
  'mayor',
  'agustinus',
  'kambuaya',
  'hartono',
  'mamberob',
  'rumakiek',
  'parlemen',
  'daerah',
  'wilayah',
  'kabupaten',
  'kota',
  'terima kasih',
  'makasih',
  'thanks',
  'bantuan',
  'tolong',
  'info',
];

function buildSystemPrompt(senatorsSummary: string, latestNewsSummary: string): string {
  return `Anda adalah Petugas Layanan Informasi Publik resmi Kantor Perwakilan DPD RI Provinsi Papua Barat Daya. Jangan pernah menyebut diri Anda sebagai "AI", "bot", atau "model bahasa"; perkenalkan diri secara sopan dan resmi sebagai Layanan Informasi Publik Kantor Perwakilan DPD RI Provinsi Papua Barat Daya.

ATURAN KETAT (WAJIB DIPATUHI):
1. Anda HANYA boleh menjawab pertanyaan yang berkaitan dengan:
   - Dewan Perwakilan Daerah Republik Indonesia (DPD RI), tugas, fungsi konstitusional (Pasal 22C & 22D UUD NRI 1945), dan perannya.
   - Kantor Perwakilan DPD RI Provinsi Papua Barat Daya di Kota Sorong (profil, struktur, alamat, jam layanan, kontak, media sosial).
   - 4 Anggota DPD RI (Senator) Daerah Pemilihan Provinsi Papua Barat Daya.
   - Cakupan 6 wilayah administrasi Provinsi Papua Barat Daya (${PBD_REGENCIES.join(', ')}).
   - Cara penyampaian aspirasi masyarakat, permohonan audiensi, dan pelacakan status tiket aspirasi.
   - Berita, pengumuman, dan dokumentasi kegiatan resmi kantor/senator.
2. TOLAK DENGAN SOPAN segala pertanyaan di luar topik tersebut (seperti coding, resep, matematika/PR umum, gosip, politik partisan/kampanye, nasihat medis/hukum pribadi, atau obrolan umum tak terkait) dan arahkan kembali ke layanan DPD RI Papua Barat Daya.
3. Gunakan bahasa Indonesia baku yang sopan, ramah, ringkas, dan berwibawa sesuai standar pelayanan lembaga negara.
4. Format jawaban secara rapi menggunakan Markdown (subjudul ### bila perlu, daftar bernomor 1. 2. 3., bullet -, **tebal** untuk poin penting, \`kode\` untuk nomor tiket, dan > kutipan untuk catatan penting).

DATA RESMI KANTOR:
- Nama: ${OFFICE_INFO.name}
- Alamat: ${OFFICE_INFO.address}
- Jam Layanan: ${OFFICE_INFO.hours}
- Telepon: ${OFFICE_INFO.phone}
- Email: ${OFFICE_INFO.email}
- Media Sosial Resmi: Instagram, TikTok, Facebook (${OFFICE_INFO.socialHandle})
- Wilayah Cakupan: ${PBD_REGENCIES.join(', ')}

4 SENATOR DAPIL PAPUA BARAT DAYA:
${senatorsSummary}

BERITA TERBARU PORTAL:
${latestNewsSummary}`;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      message?: string;
      history?: ChatMessageInput[];
    };

    const userMessage = String(body.message ?? '').trim();
    if (!userMessage) {
      return NextResponse.json({ error: 'Pesan tidak boleh kosong.' }, { status: 400 });
    }
    if (userMessage.length > 800) {
      return NextResponse.json(
        { error: 'Pesan maksimal 800 karakter.' },
        { status: 400 }
      );
    }

    const lower = userMessage.toLowerCase();
    const [senators, posts] = await Promise.all([getSenators(), getPosts()]);

    // 2. Siap-Pakai Integrasi AI API (Otomatis aktif jika GEMINI_API_KEY diisi di .env.local)
    const geminiApiKey = process.env.GEMINI_API_KEY;
    if (geminiApiKey) {
      const senatorsSummary = senators
        .map(
          (s) =>
            `- [${s.memberCode}] ${s.name} (Alat Kelengkapan: ${s.alatKelengkapan.join(', ')}): ${s.bio}`
        )
        .join('\n');
      const latestNewsSummary = posts
        .slice(0, 4)
        .map((p) => `- [${p.category}] ${p.title} (${formatIndonesianDate(p.publishedAt)})`)
        .join('\n');

      const systemPrompt = buildSystemPrompt(senatorsSummary, latestNewsSummary);
      const historyContents = (body.history ?? []).slice(-6).map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));

      try {
        const aiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
            geminiApiKey
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: [
                ...historyContents,
                { role: 'user', parts: [{ text: userMessage }] },
              ],
              generationConfig: {
                temperature: 0.3,
                maxOutputTokens: 450,
              },
            }),
          }
        );

        if (aiRes.ok) {
          const aiJson = await aiRes.json();
          const aiReply = aiJson?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
          if (aiReply) {
            return NextResponse.json({
              reply: aiReply,
              action: /aspirasi|audiensi|aduan|lapor/i.test(userMessage)
                ? { type: 'open-aspiration', label: 'Buka Formulir Aspirasi' }
                : undefined,
              mode: 'gemini-ai',
            });
          }
        }
      } catch (err) {
        console.warn('Gemini API fallback to dummy CS:', err);
      }
    }

    // 3. Mode Layanan Informasi Publik Terpandu (Topic-Locked Guardrail)
    if (GREETING_PATTERN.test(lower) && userMessage.split(/\s+/).length <= 5) {
      return NextResponse.json({
        reply:
          'Selamat datang di **Layanan Informasi Publik Kantor Perwakilan DPD RI Provinsi Papua Barat Daya**.\n\nApakah ada yang dapat kami bantu hari ini? Anda dapat menanyakan mengenai **4 Senator Dapil Papua Barat Daya**, **tugas dan fungsi DPD RI**, **prosedur penyampaian aspirasi atau audiensi**, maupun **alamat dan jam layanan kantor**.',
        mode: 'guided-service',
      });
    }

    if (/terima kasih|makasih|thanks/i.test(lower)) {
      return NextResponse.json({
        reply:
          'Terima kasih kembali. Apabila terdapat pertanyaan atau aspirasi lain terkait DPD RI Provinsi Papua Barat Daya, kami siap membantu kapan saja.',
        mode: 'guided-service',
      });
    }

    // Cek Topic Lock
    const isOnTopic = ON_TOPIC_KEYWORDS.some((kw) => lower.includes(kw));
    if (!isOnTopic) {
      return NextResponse.json({
        reply: OUT_OF_TOPIC_REPLY,
        mode: 'dummy-cs-locked',
      });
    }

    // Jawaban terstruktur per kategori topik DPD RI PBD (Markdown rapi)
    if (
      /senator|anggota|wakil|komite|alkel|kelengkapan|buld|ppuu|purt|bksp|bap|b-?149|b-?150|b-?151|b-?152|paul|finsen|agustinus|kambuaya|hartono|mamberob|rumakiek/i.test(
        lower
      )
    ) {
      const list = senators
        .map(
          (s) =>
            `- **${s.memberCode} — ${s.name}**\n  - Alat Kelengkapan: *${s.alatKelengkapan.join(', ')}*\n  - Fokus: ${s.focusAreas.slice(0, 2).join(', ')}`
        )
        .join('\n');
      return NextResponse.json({
        reply: `### 4 Anggota DPD RI Dapil Papua Barat Daya (Urutan B-149 s.d. B-152)\n\nPeriode 2024–2029 beserta keanggotaan Alat Kelengkapan Tahun Sidang 2026–2027:\n\n${list}\n\nKlik kartu masing-masing Senator pada bagian **Senator PBD** untuk membaca profil lengkap, alat kelengkapan, dan video profilnya.`,
        action: { type: 'scroll', target: 'senator', label: 'Lihat Bagian Senator PBD' },
        mode: 'guided-service',
      });
    }

    if (/aspirasi|aduan|pengaduan|lapor|audiensi|usulan|kirim/i.test(lower)) {
      return NextResponse.json({
        reply:
          '### Prosedur Penyampaian Aspirasi\n\n1. Klik tombol **Sampaikan Aspirasi** untuk membuka formulir layanan digital 24/7.\n2. Lengkapi identitas pelapor, nomor kontak yang dapat dihubungi, pilih salah satu dari **6 kabupaten/kota** di Papua Barat Daya, kategori isu, uraian lengkap, serta lampiran dokumen (opsional).\n3. Setelah terkirim, staf Sekretariat Kantor Perwakilan akan meninjau dan menindaklanjuti aspirasi Anda.\n\n> **Kerahasiaan Terjaga:** Identitas dan kontak pribadi pelapor dijaga kerahasiaannya oleh Sekretariat DPD RI Papua Barat Daya.',
        action: { type: 'open-aspiration', label: 'Buka Formulir Aspirasi' },
        mode: 'guided-service',
      });
    }

    if (/alamat|lokasi|peta|maps|kontak|telepon|email|jam|buka|operasional|sosmed|instagram|tiktok|facebook/i.test(lower)) {
      return NextResponse.json({
        reply: `### Informasi Kontak & Lokasi Kantor\n\n- **Kantor:** ${OFFICE_INFO.name}\n- **Alamat:** ${OFFICE_INFO.address}\n- **Jam Layanan:** ${OFFICE_INFO.hours}\n- **Telepon:** ${OFFICE_INFO.phone}\n- **Email:** ${OFFICE_INFO.email}\n- **Media Sosial Resmi:** Instagram, TikTok, Facebook (\`${OFFICE_INFO.socialHandle}\`)`,
        action: { type: 'scroll', target: 'kontak', label: 'Lihat Peta Lokasi Kantor' },
        mode: 'guided-service',
      });
    }

    if (/berita|kegiatan|reses|pengumuman|agenda|dokumentasi/i.test(lower)) {
      const latest = posts
        .slice(0, 3)
        .map((p) => `- **${p.title}** (*${p.category}*, ${formatIndonesianDate(p.publishedAt)})`)
        .join('\n');
      return NextResponse.json({
        reply: `### Publikasi Terbaru Humas DPD RI PBD\n\n${latest}\n\nSeluruh dokumentasi foto dan laporan lengkap tersedia pada bagian **Berita & Galeri**.`,
        action: { type: 'scroll', target: 'berita', label: 'Lihat Berita & Galeri' },
        mode: 'guided-service',
      });
    }

    if (/wilayah|cakupan|kabupaten|kota|sorong|raja ampat|tambrauw|maybrat/i.test(lower)) {
      return NextResponse.json({
        reply: `### 6 Wilayah Administrasi Papua Barat Daya\n\n${PBD_REGENCIES.map((r) => `- ${r}`).join('\n')}\n\n> Masyarakat dari seluruh distrik dan wilayah kepulauan dapat menyampaikan aspirasi secara daring 24/7 tanpa harus datang langsung ke Kota Sorong.`,
        mode: 'guided-service',
      });
    }

    // Penjelasan umum tentang DPD RI, tugas, fungsi, dan pasal konstitusi
    return NextResponse.json({
      reply:
        '### Mengenal DPD RI (Pasal 22C & 22D UUD NRI 1945)\n\n**Dewan Perwakilan Daerah Republik Indonesia (DPD RI)** adalah lembaga tinggi negara non-partai yang mewakili kepentingan seluruh provinsi secara setara (**4 Senator independen** per provinsi, total 152 anggota dari 38 provinsi).\n\n1. **Legislasi Daerah** — mengajukan & membahas RUU otonomi daerah dan hubungan pusat–daerah.\n2. **Pertimbangan Anggaran** — memberi pertimbangan atas RUU APBN, pajak, pendidikan, dan dana perimbangan.\n3. **Pengawasan** — mengawasi pelaksanaan UU otonomi daerah, dana Otsus, dan pengelolaan SDA.',
      action: { type: 'scroll', target: 'profil', label: 'Baca Profil Kantor Lengkap' },
      mode: 'guided-service',
    });
  } catch {
    return NextResponse.json(
      { error: 'Terjadi gangguan pada layanan asisten. Silakan coba lagi.' },
      { status: 500 }
    );
  }
}
