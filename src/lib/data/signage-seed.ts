import type { SignageItem, SignageSettings } from '@/types/portal';

const SEED_TS = '2026-12-14T00:00:00.000Z';

export const SEED_SIGNAGE_ITEMS: SignageItem[] = [
  {
    id: 'sig-1',
    title: 'Profil Kantor Perwakilan DPD RI Papua Barat Daya',
    type: 'embed',
    mediaUrl: '/explainer/dpd-pbd-16x9.html',
    durationSeconds: 45,
    orderIndex: 0,
    isActive: true,
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
  {
    id: 'sig-2',
    title: 'Profil Senator — Paul Finsen Mayor, S.I.P., CM.NNLP',
    type: 'embed',
    mediaUrl: '/explainer/senators/paul-finsen-mayor/index.html',
    durationSeconds: 35,
    orderIndex: 1,
    isActive: true,
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
  {
    id: 'sig-3',
    title: 'Profil Senator — Pdt. Mamberob Y. Rumakiek, S.Si., M.Kesos.',
    type: 'embed',
    mediaUrl: '/explainer/senators/mamberob-rumakiek/index.html',
    durationSeconds: 35,
    orderIndex: 2,
    isActive: true,
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
  {
    id: 'sig-4',
    title: 'Profil Senator — Agustinus R. Kambuaya, S.I.P., S.H.',
    type: 'embed',
    mediaUrl: '/explainer/senators/agustinus-kambuaya/index.html',
    durationSeconds: 35,
    orderIndex: 3,
    isActive: true,
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
  {
    id: 'sig-5',
    title: 'Profil Senator — H. Hartono',
    type: 'embed',
    mediaUrl: '/explainer/senators/hartono/index.html',
    durationSeconds: 35,
    orderIndex: 4,
    isActive: true,
    createdAt: SEED_TS,
    updatedAt: SEED_TS,
  },
];

export const DEFAULT_SIGNAGE_SETTINGS: SignageSettings = {
  id: 1,
  runningText:
    'Selamat Datang di Kantor Perwakilan DPD RI Provinsi Papua Barat Daya — Melayani Aspirasi Masyarakat 6 Kabupaten/Kota di Papua Barat Daya.',
  showPiketWidget: true,
  updatedAt: SEED_TS,
};
