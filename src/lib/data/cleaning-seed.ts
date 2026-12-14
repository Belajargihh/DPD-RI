import type { CleaningFrequency, CleaningTask } from '@/types/portal';

type RawCleaningSeed = [
  taskNo: number,
  area: string,
  taskName: string,
  frequency: CleaningFrequency,
  notes?: string,
];

const RAW_CLEANING_SEEDS: RawCleaningSeed[] = [
  [1, 'RUANG KERJA', 'Menyapu & mengepel seluruh lantai ruang kerja', 'HARIAN'],
  [2, 'RUANG KERJA', 'Membersihkan meja kerja, komputer, dan lemari dari debu', 'HARIAN'],
  [3, 'RUANG KERJA', 'Membuang sampah & mengganti plastik tempat sampah', 'HARIAN'],
  [4, 'RUANG KERJA', 'Membersihkan kaca jendela & pintu ruang kerja', 'MINGGUAN'],
  [5, 'RUANG TAMU', 'Menyapu & mengepel lantai ruang tamu / lobi', 'HARIAN'],
  [6, 'RUANG TAMU', 'Merapikan sofa, bantal sofa, dan mengelap meja tamu', 'HARIAN'],
  [7, 'RUANG TAMU', 'Membersihkan kaca pintu utama & meja resepsionis', 'HARIAN'],
  [8, 'RUANG AULA', 'Menyapu & mengepel lantai aula', 'HARIAN'],
  [9, 'RUANG AULA', 'Merapikan susunan kursi rapat & meja aula', 'HARIAN'],
  [10, 'RUANG AULA', 'Membersihkan TV, speaker, dan area podium dari debu', 'MINGGUAN'],
  [11, 'RUANG KEPALA KANTOR', 'Menyapu & mengepel lantai ruang kepala kantor', 'HARIAN'],
  [12, 'RUANG KEPALA KANTOR', 'Mengelap meja pimpinan, kursi, dan membuang sampah', 'HARIAN'],
  [13, 'RUANG ANGGOTA DPD', 'Menyapu & mengepel lantai ruang anggota DPD', 'HARIAN'],
  [14, 'RUANG ANGGOTA DPD', 'Membersihkan meja kerja & membuang sampah', 'HARIAN'],
  [15, 'TOILET', 'Menyikat lantai, kloset, dan membersihkan wastafel', 'HARIAN'],
  [16, 'TOILET', 'Mengisi ulang sabun cuci tangan, tisu, & pewangi ruangan', 'HARIAN'],
  [17, 'TOILET', 'Membuang sampah toilet & memastikan saluran tidak mampet', 'HARIAN'],
  [18, 'PANTRY / DAPUR', 'Mencuci gelas/piring dan mengelap meja pantry', 'HARIAN'],
  [19, 'PANTRY / DAPUR', 'Membersihkan galon/dispenser & membuang sampah dapur', 'HARIAN'],
  [20, 'HALAMAN & TERAS', 'Menyapu teras depan, area parkir, dan halaman kantor', 'HARIAN'],
  [21, 'HALAMAN & TERAS', 'Membuang sampah luar & menyiram tanaman', 'HARIAN'],
];

const SEED_TIMESTAMP = '2026-12-14T00:00:00.000Z';

export const SEED_CLEANING_TASKS: CleaningTask[] = RAW_CLEANING_SEEDS.map(
  ([taskNo, area, taskName, frequency, notes]) => ({
    id: `cln-${taskNo}`,
    taskNo,
    area,
    taskName,
    frequency,
    notes: notes ?? '',
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  })
);
