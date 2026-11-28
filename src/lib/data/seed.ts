import type { Aspiration, Post, Senator } from '@/types/portal';

export const SEED_SENATORS: Senator[] = [
  {
    id: 'sen-1',
    name: 'Paul Finsen Mayor, S.I.P.',
    committee: 'Komite I',
    roleTitle: 'Anggota DPD RI Dapil Papua Barat Daya',
    bio: 'Memperjuangkan penguatan otonomi daerah, tata kelola pemerintahan kampung dan distrik, perlindungan hak ulayat masyarakat adat, serta percepatan layanan administrasi kependudukan di Provinsi Papua Barat Daya.',
    focusAreas: ['Otonomi Daerah', 'Pertanahan & Adat', 'Pemerintahan Kampung'],
    photoUrl: '/images/senators/paul_finsen_mayor.jpg',
    displayOrder: 1,
  },
  {
    id: 'sen-2',
    name: 'Agustinus R. Kambuaya, S.I.P.',
    committee: 'Komite II',
    roleTitle: 'Anggota DPD RI Dapil Papua Barat Daya',
    bio: 'Berfokus pada pembangunan infrastruktur konektivitas darat dan laut antar-kabupaten, pengelolaan sumber daya alam yang berkelanjutan, serta pemberdayaan ekonomi masyarakat pesisir dan kepulauan Raja Ampat hingga Sorong Selatan.',
    focusAreas: ['Infrastruktur & Konektivitas', 'Sumber Daya Alam', 'Ekonomi Pesisir'],
    photoUrl: '/images/senators/agustinus_kambuaya.jpg',
    displayOrder: 2,
  },
  {
    id: 'sen-3',
    name: 'H. Hartono',
    committee: 'Komite III',
    roleTitle: 'Anggota DPD RI Dapil Papua Barat Daya',
    bio: 'Mengawal peningkatan kualitas pendidikan, pemerataan tenaga kesehatan dan fasilitas puskesmas di wilayah 3T, pelestarian kebudayaan daerah, serta program perlindungan sosial bagi keluarga di Papua Barat Daya.',
    focusAreas: ['Pendidikan & SDM', 'Kesehatan Masyarakat', 'Sosial & Kebudayaan'],
    photoUrl: '/images/senators/hartono.jpg',
    displayOrder: 3,
  },
  {
    id: 'sen-4',
    name: 'Mamberob Y. Rumakiek, S.Si., M.Kesos.',
    committee: 'Komite IV',
    roleTitle: 'Anggota DPD RI Dapil Papua Barat Daya',
    bio: 'Mengawal kebijakan fiskal daerah, efektivitas penyaluran Dana Otonomi Khusus (Otsus), pengawasan APBN dan APBD, serta penguatan kapasitas pelaku UMKM dan koperasi masyarakat asli Papua.',
    focusAreas: ['Kebijakan Fiskal & APBN', 'Dana Otonomi Khusus', 'UMKM & Koperasi'],
    photoUrl: '/images/senators/mamberob_rumakiek.jpg',
    displayOrder: 4,
  },
];

export const SEED_POSTS: Post[] = [
  {
    id: 'post-1',
    title: 'Kantor DPD RI Papua Barat Daya Gelar Sosialisasi DPD RI Goes to School di Kota Sorong',
    slug: 'sosialisasi-dpd-ri-goes-to-school-kota-sorong',
    category: 'Kegiatan Kantor',
    excerpt:
      'Program edukasi kelembagaan DPD RI menjangkau pelajar dan mahasiswa di Kota Sorong untuk memperkuat literasi konstitusi dan partisipasi generasi muda Papua Barat Daya.',
    content:
      'Kantor Perwakilan DPD RI Provinsi Papua Barat Daya menyelenggarakan kegiatan sosialisasi DPD RI Goes to School di Kota Sorong sebagai bagian dari agenda edukasi publik triwulan berjalan.\n\nDalam kegiatan ini, tim sekretariat kantor perwakilan memaparkan peran strategis DPD RI dalam memperjuangkan kepentingan daerah di tingkat nasional, termasuk mekanisme pengajuan aspirasi masyarakat secara resmi.\n\nPara pelajar dan tenaga pendidik menyambut antusias sesi dialog terbuka, khususnya mengenai akses beasiswa pendidikan tinggi, peningkatan fasilitas sekolah di distrik terpencil, dan keterlibatan pemuda dalam pembangunan daerah otonom baru Papua Barat Daya.',
    thumbnailUrl: '/images/news/sosialisasi-1.jpg',
    galleryUrls: [
      '/images/news/sosialisasi-1.jpg',
      '/images/news/sosialisasi-2.jpg',
      '/images/news/sosialisasi-3.jpg',
      '/images/news/sosialisasi-4.jpg',
    ],
    senatorId: null,
    status: 'published',
    publishedAt: '2026-11-12T09:00:00.000Z',
  },
  {
    id: 'post-2',
    title: 'Pengawasan Infrastruktur Konektivitas dan Ruas Jalan Strategis Trans Papua Barat Daya',
    slug: 'pengawasan-infrastruktur-konektivitas-trans-papua-barat-daya',
    category: 'Kegiatan Senator',
    excerpt:
      'Komite II DPD RI meninjau progres peningkatan kualitas jalan penghubung antar-kabupaten guna memperlancar distribusi logistik menuju Tambrauw dan Maybrat.',
    content:
      'Anggota DPD RI Dapil Papua Barat Daya dari Komite II melakukan peninjauan lapangan terhadap sejumlah titik ruas jalan strategis yang menghubungkan Kota Sorong, Kabupaten Sorong, Tambrauw, dan Maybrat.\n\nEvaluasi difokuskan pada ketahanan badan jalan menghadapi curah hujan tinggi serta kebutuhan jembatan penghubung di kawasan distrik pedalaman. Temuan lapangan ini menjadi bahan rapat kerja bersama kementerian terkait di Senayan.\n\nDPD RI menekankan pentingnya percepatan pembangunan infrastruktur dasar agar biaya logistik kebutuhan pokok masyarakat di wilayah pedalaman dapat ditekan secara signifikan.',
    thumbnailUrl: '/images/news/trans_papua.jpg',
    galleryUrls: ['/images/news/trans_papua.jpg', '/images/news/kota_sorong.jpg'],
    senatorId: 'sen-2',
    status: 'published',
    publishedAt: '2026-11-08T10:30:00.000Z',
  },
  {
    id: 'post-3',
    title: 'Sarasehan Kebangsaan dan Penyerapan Aspirasi Layanan Kesehatan Wilayah Pesisir',
    slug: 'sarasehan-kebangsaan-penyerapan-aspirasi-kesehatan-pesisir',
    category: 'Kegiatan Senator',
    excerpt:
      'H. Hartono menggelar dialog bersama tokoh masyarakat dan tenaga medis untuk memetakan kebutuhan fasilitas kesehatan serta tenaga pengajar di daerah kepulauan.',
    content:
      'Dalam agenda reses masa sidang berjalan, Anggota DPD RI H. Hartono melaksanakan Sarasehan Kebangsaan sekaligus dialog penyerapan aspirasi bersama tokoh masyarakat, pemuda, dan tenaga kesehatan.\n\nBerbagai masukan strategis disampaikan, mulai dari kebutuhan kapal puskesmas keliling untuk pulau-pulau kecil hingga tunjangan afirmasi bagi guru dan tenaga medis yang bertugas di wilayah 3T.\n\nSeluruh catatan aspirasi telah direkapitulasi oleh Kantor Perwakilan DPD RI Papua Barat Daya untuk diteruskan dalam pembahasan resmi Komite III DPD RI.',
    thumbnailUrl: '/images/news/raja_ampat.jpg',
    galleryUrls: ['/images/news/raja_ampat.jpg', '/images/news/sosialisasi-2.jpg'],
    senatorId: 'sen-3',
    status: 'published',
    publishedAt: '2026-11-04T08:15:00.000Z',
  },
  {
    id: 'post-4',
    title: 'Pengumuman: Pembukaan Kanal Layanan Aspirasi Digital 24/7 bagi Warga 6 Kabupaten/Kota',
    slug: 'pembukaan-kanal-layanan-aspirasi-digital-pbd',
    category: 'Pengumuman',
    excerpt:
      'Masyarakat di Kota Sorong, Kab. Sorong, Sorong Selatan, Raja Ampat, Tambrauw, dan Maybrat kini dapat mengirim dan melacak status aspirasi secara daring.',
    content:
      'Kantor Perwakilan DPD RI Provinsi Papua Barat Daya resmi mengoperasikan Portal Layanan Aspirasi Digital untuk menjangkau masyarakat di seluruh enam kabupaten/kota cakupan.\n\nMelalui portal ini, warga tidak perlu menempuh perjalanan jauh ke Kota Sorong hanya untuk menyerahkan surat aspirasi atau pengaduan kebijakan publik. Setiap laporan yang masuk akan memperoleh kode tiket unik untuk pemantauan progres secara transparan.\n\nLayanan tatap muka dan pengajuan jadwal audiensi tetap dibuka pada hari kerja Senin–Jumat pukul 08.00–16.30 WIT di Kantor Perwakilan DPD RI, Jl. Basuki Rahmat Km. 8, Kota Sorong.',
    thumbnailUrl: '/images/news/kota_sorong.jpg',
    galleryUrls: ['/images/news/kota_sorong.jpg', '/images/news/gedung_senayan.jpg'],
    senatorId: null,
    status: 'published',
    publishedAt: '2026-10-29T07:00:00.000Z',
  },
  {
    id: 'post-5',
    title: 'Rapat Konsultasi Pengawasan Dana Otonomi Khusus dan Penguatan UMKM Lokal di Senayan',
    slug: 'rapat-konsultasi-dana-otsus-dan-umkm-lokal',
    category: 'Kegiatan Senator',
    excerpt:
      'DPD RI Dapil Papua Barat Daya mendorong tata kelola Dana Otsus yang lebih tepat sasaran bagi pemberdayaan koperasi dan pelaku usaha mama-mama Papua.',
    content:
      'Bertempat di Kompleks Parlemen Senayan, Anggota DPD RI Dapil Papua Barat Daya menyampaikan pokok-pokok pikiran daerah terkait efektivitas transfer fiskal dan alokasi Dana Otonomi Khusus.\n\nFokus utama pembahasan meliputi perluasan akses permodalan mikro bagi UMKM lokal, pendampingan koperasi kampung, serta transparansi pelaporan anggaran daerah agar manfaat pembangunan dirasakan langsung oleh masyarakat asli Papua.',
    thumbnailUrl: '/images/news/gedung_senayan.jpg',
    galleryUrls: ['/images/news/gedung_senayan.jpg'],
    senatorId: 'sen-4',
    status: 'published',
    publishedAt: '2026-10-22T11:00:00.000Z',
  },
];

export const SEED_ASPIRATIONS: Aspiration[] = [
  {
    id: 'asp-1',
    ticketCode: 'ASP-PBD-2026-0001',
    senderName: 'Yohanes Kambu',
    senderContact: '0812-4800-1122',
    regency: 'Kabupaten Maybrat',
    category: 'Infrastruktur',
    subject: 'Perbaikan Jembatan Penghubung Distrik Aifat Timur',
    description:
      'Mohon perhatian DPD RI terkait kondisi jembatan kayu penghubung antar kampung di Distrik Aifat Timur yang rusak akibat banjir bulan lalu sehingga menghambat distribusi bahan pokok dan akses anak sekolah.',
    attachmentUrl: null,
    attachmentName: null,
    status: 'Diteruskan ke Senator/Komite',
    createdAt: '2026-11-01T08:30:00.000Z',
    updatedAt: '2026-11-05T14:20:00.000Z',
    logs: [
      {
        id: 'log-101',
        aspirationId: 'asp-1',
        status: 'Masuk',
        publicNote: 'Aspirasi telah diterima oleh sistem layanan digital Kantor DPD RI PBD.',
        createdAt: '2026-11-01T08:30:00.000Z',
      },
      {
        id: 'log-102',
        aspirationId: 'asp-1',
        status: 'Diverifikasi Admin',
        publicNote: 'Berkas dan titik lokasi distrik telah diverifikasi oleh Staf Humas & Layanan Aspirasi.',
        createdAt: '2026-11-02T10:15:00.000Z',
      },
      {
        id: 'log-103',
        aspirationId: 'asp-1',
        status: 'Diteruskan ke Senator/Komite',
        publicNote:
          'Telah diteruskan kepada Anggota DPD RI Komite II untuk diagendakan dalam rapat koordinasi infrastruktur bersama Balai Jalan Nasional.',
        createdAt: '2026-11-05T14:20:00.000Z',
      },
    ],
  },
  {
    id: 'asp-2',
    ticketCode: 'ASP-PBD-2026-0002',
    senderName: 'Siti Aminah',
    senderContact: '0852-4411-9088',
    regency: 'Kabupaten Raja Ampat',
    category: 'Kesehatan',
    subject: 'Penambahan Tenaga Bidan dan Obat Dasar Puskesmas Pembantu Waisai Selatan',
    description:
      'Kami mewakili masyarakat pesisir memohon dukungan penempatan tenaga bidan tetap serta suplai obat-obatan esensial di puskesmas pembantu agar warga tidak harus menyewa perahu jauh ke kota.',
    attachmentUrl: null,
    attachmentName: null,
    status: 'Diverifikasi Admin',
    createdAt: '2026-11-10T09:45:00.000Z',
    updatedAt: '2026-11-11T11:00:00.000Z',
    logs: [
      {
        id: 'log-201',
        aspirationId: 'asp-2',
        status: 'Masuk',
        publicNote: 'Aspirasi telah diterima oleh sistem layanan digital Kantor DPD RI PBD.',
        createdAt: '2026-11-10T09:45:00.000Z',
      },
      {
        id: 'log-202',
        aspirationId: 'asp-2',
        status: 'Diverifikasi Admin',
        publicNote: 'Aspirasi telah diverifikasi dan sedang disiapkan resume untuk Komite III.',
        createdAt: '2026-11-11T11:00:00.000Z',
      },
    ],
  },
  {
    id: 'asp-3',
    ticketCode: 'ASP-PBD-2026-0003',
    senderName: 'Markus Salossa',
    senderContact: '0813-4422-7765',
    regency: 'Kota Sorong',
    category: 'Ekonomi',
    subject: 'Pelatihan & Akses Permodalan UMKM Mama-Mama Papua Pasar Sentral',
    description:
      'Mengusulkan program pendampingan koperasi dan akses kredit mikro berbunga rendah bagi kelompok pedagang asli Papua di kawasan Pasar Sentral Remu Kota Sorong.',
    attachmentUrl: null,
    attachmentName: null,
    status: 'Selesai',
    createdAt: '2026-10-18T13:20:00.000Z',
    updatedAt: '2026-10-28T16:00:00.000Z',
    logs: [
      {
        id: 'log-301',
        aspirationId: 'asp-3',
        status: 'Masuk',
        publicNote: 'Aspirasi telah diterima oleh sistem layanan digital Kantor DPD RI PBD.',
        createdAt: '2026-10-18T13:20:00.000Z',
      },
      {
        id: 'log-302',
        aspirationId: 'asp-3',
        status: 'Diverifikasi Admin',
        publicNote: 'Data kelompok UMKM telah diverifikasi.',
        createdAt: '2026-10-19T09:00:00.000Z',
      },
      {
        id: 'log-303',
        aspirationId: 'asp-3',
        status: 'Diteruskan ke Senator/Komite',
        publicNote: 'Diteruskan ke Anggota DPD RI Komite IV bidang ekonomi dan UMKM.',
        createdAt: '2026-10-22T10:30:00.000Z',
      },
      {
        id: 'log-304',
        aspirationId: 'asp-3',
        status: 'Selesai',
        publicNote:
          'Telah difasilitasi audiensi antara perwakilan kelompok UMKM dengan Dinas Koperasi & UKM serta perbankan daerah pada 28 Oktober 2026.',
        createdAt: '2026-10-28T16:00:00.000Z',
      },
    ],
  },
  {
    id: 'asp-4',
    ticketCode: 'ASP-PBD-2026-0004',
    senderName: 'Fransiska Yesnath',
    senderContact: '0821-9901-3344',
    regency: 'Kabupaten Tambrauw',
    category: 'Pendidikan',
    subject: 'Pengadaan Jaringan Internet Sekolah Dasar di Distrik Fef',
    description:
      'Memohon dukungan percepatan penyediaan akses internet satelit/BAKTI untuk menunjang pelaksanaan Asesmen Nasional Berbasis Komputer (ANBK) di sekolah-sekolah Distrik Fef.',
    attachmentUrl: null,
    attachmentName: null,
    status: 'Masuk',
    createdAt: '2026-11-18T07:50:00.000Z',
    updatedAt: '2026-11-18T07:50:00.000Z',
    logs: [
      {
        id: 'log-401',
        aspirationId: 'asp-4',
        status: 'Masuk',
        publicNote: 'Aspirasi telah diterima oleh sistem layanan digital Kantor DPD RI PBD.',
        createdAt: '2026-11-18T07:50:00.000Z',
      },
    ],
  },
];
