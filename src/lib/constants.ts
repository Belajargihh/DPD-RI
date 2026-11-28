import type {
  AspirationCategory,
  AspirationStatus,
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
