import type {
  AspirationCategory,
  AspirationStatus,
  CleaningFrequency,
  CleaningShift,
  CleaningStatus,
  InventoryCondition,
  PostCategory,
  Regency,
} from '@/types/portal';

export const PBD_REGENCIES: Regency[] = [
  'Kota Sorong',
  'Kabupaten Sorong',
  'Kabupaten Sorong Selatan',
  'Kabupaten Raja Ampat',
  'Kabupaten Tambrauw',
  'Kabupaten Maybrat',
];

export const ASPIRATION_CATEGORIES: AspirationCategory[] = [
  'Infrastruktur',
  'Pendidikan',
  'Kesehatan',
  'Adat',
  'Ekonomi',
  'Lainnya',
];

export const ASPIRATION_STATUS_STEPS: AspirationStatus[] = [
  'Masuk',
  'Diverifikasi Admin',
  'Diteruskan ke Senator/Komite',
  'Selesai',
];

export const POST_CATEGORIES: PostCategory[] = [
  'Kegiatan Kantor',
  'Kegiatan Senator',
  'Pengumuman',
];

export const INVENTORY_CONDITIONS: InventoryCondition[] = [
  'BAIK',
  'RUSAK RINGAN',
  'RUSAK BERAT',
  'PERLU SERVIS',
  'BELUM ADA',
];

export const INVENTORY_LOCATIONS: string[] = [
  'RUANG KERJA',
  'RUANG KERJA ANGGOTA DPD',
  'RUANG KERJA KEPALA KANTOR',
  'RUANG TAMU',
  'RUANG AULA',
  'GUDANG KANTOR',
  'SETIAP SUDUT KANTOR',
  'LAINNYA',
];

export const INVENTORY_UNITS: string[] = ['UNIT', 'PCS', 'PASANG', 'SET', 'BUAH'];

export const CLEANING_STATUSES: CleaningStatus[] = [
  'BERSIH',
  'PERLU PERHATIAN',
  'KOTOR / BELUM',
];

export const CLEANING_FREQUENCIES: CleaningFrequency[] = [
  'HARIAN',
  'MINGGUAN',
  'KONDISIONAL',
];

export const CLEANING_SHIFTS: CleaningShift[] = ['Pagi', 'Siang', 'Sore'];

export const CLEANING_AREAS: string[] = [
  'RUANG KERJA',
  'RUANG TAMU',
  'RUANG AULA',
  'RUANG KEPALA KANTOR',
  'RUANG ANGGOTA DPD',
  'TOILET',
  'PANTRY / DAPUR',
  'HALAMAN & TERAS',
  'LAINNYA',
];

export interface AlatKelengkapanEntry {
  no: number;
  alatKelengkapan: string;
  memberCode: string | null;
  memberName: string;
  isPending?: boolean;
}

export const ALAT_KELENGKAPAN_META = {
  documentLabel: 'Lampiran II · Nomor: B/PD.02.02/1630/DPDRI/VII/2026',
  documentDate: '20 Juli 2026',
  sessionYear: 'Tahun Sidang 2026–2027',
};

export const ALAT_KELENGKAPAN_PBD: AlatKelengkapanEntry[] = [
  {
    no: 1,
    alatKelengkapan: 'Komite I',
    memberCode: 'B-149',
    memberName: 'Paul Finsen Mayor, S.I.P., CM.NNLP',
  },
  {
    no: 2,
    alatKelengkapan: 'Komite II',
    memberCode: 'B-151',
    memberName: 'Agustinus R. Kambuaya, S.I.P., S.H.',
  },
  {
    no: 3,
    alatKelengkapan: 'Komite III',
    memberCode: 'B-152',
    memberName: 'H. Hartono',
  },
  {
    no: 4,
    alatKelengkapan: 'Komite IV',
    memberCode: 'B-150',
    memberName: 'Pdt. Mamberob Y. Rumakiek, S.Si., M.Kesos.',
  },
  {
    no: 5,
    alatKelengkapan: 'Panitia Perancang Undang-Undang (PPUU)',
    memberCode: 'B-151',
    memberName: 'Agustinus R. Kambuaya, S.I.P., S.H.',
  },
  {
    no: 6,
    alatKelengkapan: 'Panitia Urusan Rumah Tangga (PURT)',
    memberCode: 'B-150',
    memberName: 'Pdt. Mamberob Y. Rumakiek, S.Si., M.Kesos.',
  },
  {
    no: 7,
    alatKelengkapan: 'Badan Kerja Sama Parlemen (BKSP)',
    memberCode: 'B-151',
    memberName: 'Agustinus R. Kambuaya, S.I.P., S.H.',
  },
  {
    no: 8,
    alatKelengkapan: 'Badan Urusan Legislasi Daerah (BULD)',
    memberCode: 'B-149',
    memberName: 'Paul Finsen Mayor, S.I.P., CM.NNLP',
  },
  {
    no: 9,
    alatKelengkapan: 'Badan Akuntabilitas Publik (BAP)',
    memberCode: 'B-152',
    memberName: 'H. Hartono',
  },
  {
    no: 10,
    alatKelengkapan: 'Badan Kehormatan (BK)',
    memberCode: null,
    memberName: '*) Menunggu hasil rapat sub wilayah pemilihan anggota BK',
    isPending: true,
  },
  {
    no: 11,
    alatKelengkapan: 'Panitia Musyawarah (Panmus)',
    memberCode: null,
    memberName: '*) Menunggu hasil rapat pemilihan pimpinan alat kelengkapan',
    isPending: true,
  },
];

export const OFFICE_INFO = {
  name: 'Kantor Perwakilan DPD RI Provinsi Papua Barat Daya',
  shortName: 'DPD RI Papua Barat Daya',
  address: 'Kota Sorong, Provinsi Papua Barat Daya',
  email: 'papua.baratdaya@dpd.go.id',
  phone: '(0951) 321-456',
  hours: 'Senin – Jumat, 08.00 – 16.30 WIT',
  socialHandle: '@dpdripapuabaratdaya',
  coordinates: {
    lat: -0.9012531388931185,
    lng: 131.3288055090465,
  },
  mapsEmbedUrl:
    'https://maps.google.com/maps?q=-0.9012531388931185,131.3288055090465&t=k&z=17&output=embed',
  mapsDirectUrl:
    'https://www.google.com/maps?q=-0.9012531388931185,131.3288055090465',
  socials: [
    {
      platform: 'instagram' as const,
      label: 'Instagram',
      handle: '@dpdripapuabaratdaya',
      url: 'https://www.instagram.com/dpdripapuabaratdaya/',
    },
    {
      platform: 'tiktok' as const,
      label: 'TikTok',
      handle: '@dpdripapuabaratdaya',
      url: 'https://www.tiktok.com/@dpdripapuabaratdaya',
    },
    {
      platform: 'facebook' as const,
      label: 'Facebook',
      handle: 'dpdripapuabaratdaya',
      url: 'https://www.facebook.com/dpdripapuabaratdaya',
    },
  ],
};

export const STATUS_BADGE_STYLES: Record<
  AspirationStatus,
  { bg: string; text: string; border: string }
> = {
  Masuk: {
    bg: 'bg-stone-100',
    text: 'text-stone-700',
    border: 'border-stone-300',
  },
  'Diverifikasi Admin': {
    bg: 'bg-amber-50',
    text: 'text-status-amber',
    border: 'border-amber-200',
  },
  'Diteruskan ke Senator/Komite': {
    bg: 'bg-navy-subtle',
    text: 'text-navy',
    border: 'border-navy/25',
  },
  Selesai: {
    bg: 'bg-emerald-50',
    text: 'text-status-green',
    border: 'border-emerald-200',
  },
};
