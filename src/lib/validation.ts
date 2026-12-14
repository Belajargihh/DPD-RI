import { z } from 'zod';
import {
  ASPIRATION_CATEGORIES,
  ASPIRATION_STATUS_STEPS,
  CLEANING_FREQUENCIES,
  CLEANING_SHIFTS,
  CLEANING_STATUSES,
  INVENTORY_CONDITIONS,
  PBD_REGENCIES,
  POST_CATEGORIES,
} from './constants';

export const aspirationFormSchema = z.object({
  senderName: z
    .string()
    .trim()
    .min(3, 'Nama lengkap minimal 3 karakter')
    .max(100, 'Nama lengkap maksimal 100 karakter'),
  senderContact: z
    .string()
    .trim()
    .max(50, 'Kontak maksimal 50 karakter')
    .optional()
    .or(z.literal('')),
  regency: z.enum(PBD_REGENCIES as [string, ...string[]], {
    errorMap: () => ({ message: 'Pilih wilayah kabupaten/kota di Papua Barat Daya' }),
  }),
  category: z.enum(ASPIRATION_CATEGORIES as [string, ...string[]], {
    errorMap: () => ({ message: 'Pilih kategori isu aspirasi' }),
  }),
  subject: z
    .string()
    .trim()
    .min(8, 'Judul aspirasi minimal 8 karakter')
    .max(140, 'Judul aspirasi maksimal 140 karakter'),
  description: z
    .string()
    .trim()
    .min(25, 'Uraian aspirasi minimal 25 karakter agar dapat ditindaklanjuti')
    .max(3000, 'Uraian aspirasi maksimal 3000 karakter'),
  // Honeypot anti-spam tersembunyi (harus kosong)
  website: z.string().max(0, 'Permintaan tidak valid').optional().or(z.literal('')),
});

export type AspirationFormValues = z.infer<typeof aspirationFormSchema>;

export const ticketLookupSchema = z.object({
  ticketCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(
      /^ASP-PBD-\d{4}-\d{4}$/,
      'Format kode tiket tidak valid. Contoh: ASP-PBD-2026-0001'
    ),
});

export const updateAspirationStatusSchema = z.object({
  status: z.enum(ASPIRATION_STATUS_STEPS as [string, ...string[]]),
  publicNote: z
    .string()
    .trim()
    .max(1000, 'Catatan maksimal 1000 karakter')
    .optional()
    .or(z.literal('')),
});

export const postSchema = z.object({
  title: z.string().trim().min(5, 'Judul minimal 5 karakter').max(180),
  category: z.enum(POST_CATEGORIES as [string, ...string[]]),
  excerpt: z.string().trim().min(10, 'Ringkasan minimal 10 karakter').max(400),
  content: z.string().trim().min(20, 'Isi berita minimal 20 karakter'),
  thumbnailUrl: z.string().trim().min(1, 'URL thumbnail wajib diisi'),
  galleryUrls: z.array(z.string().trim().min(1)).optional(),
  senatorId: z.string().optional().nullable(),
  status: z.enum(['draft', 'published']),
});

export const senatorUpdateSchema = z.object({
  name: z.string().trim().min(3).max(120),
  committee: z.string().trim().min(3).max(80),
  alatKelengkapan: z.array(z.string().trim().min(2)).optional(),
  roleTitle: z.string().trim().min(3).max(120),
  bio: z.string().trim().min(15).max(1500),
  focusAreas: z.array(z.string().trim().min(2)).min(1),
});

export const inventoryItemSchema = z.object({
  name: z.string().trim().min(2, 'Nama barang minimal 2 karakter').max(180),
  specification: z.string().trim().max(1000).optional().default(''),
  quantity: z.coerce.number().int().min(1, 'Jumlah minimal 1').max(10000),
  unit: z.string().trim().min(1, 'Satuan wajib diisi').max(30),
  itemCode: z.string().trim().max(160).optional().default('Belum ada'),
  condition: z.enum(INVENTORY_CONDITIONS as [string, ...string[]]),
  location: z.string().trim().max(120).optional().default(''),
  notes: z.string().trim().max(500).optional().default(''),
  isChecked: z.boolean().optional(),
});

export const inventoryCheckEntrySchema = z.object({
  itemId: z.string().min(1),
  itemNo: z.number().int(),
  name: z.string().min(1),
  specification: z.string().optional().default(''),
  quantity: z.number().int().min(1),
  unit: z.string().min(1),
  itemCode: z.string().optional().default('Belum ada'),
  location: z.string().optional().default(''),
  checked: z.boolean(),
  condition: z.enum(INVENTORY_CONDITIONS as [string, ...string[]]),
  notes: z.string().max(500).optional().default(''),
});

export const inventoryCheckReportSchema = z.object({
  weekLabel: z.string().trim().min(3, 'Label minggu wajib diisi').max(120),
  checkDate: z.string().trim().min(8, 'Tanggal cek wajib diisi').max(30),
  inspectorName: z.string().trim().min(2, 'Nama petugas pemeriksa minimal 2 karakter').max(120),
  locationFilter: z.string().trim().max(120).optional().default('Semua Ruangan'),
  generalNotes: z.string().trim().max(1000).optional().default(''),
  entries: z.array(inventoryCheckEntrySchema).min(1, 'Minimal 1 item dicek'),
});

export const inventoryCheckReportUpdateSchema = z.object({
  checkDate: z.string().trim().min(8, 'Tanggal cek wajib diisi').max(30),
  inspectorName: z.string().trim().min(2, 'Nama petugas pemeriksa minimal 2 karakter').max(120),
  generalNotes: z.string().trim().max(1000).optional().default(''),
  entries: z.array(inventoryCheckEntrySchema).min(1, 'Minimal 1 item'),
});

export const cleaningTaskSchema = z.object({
  area: z.string().trim().min(2, 'Area / ruangan minimal 2 karakter').max(120),
  taskName: z.string().trim().min(3, 'Nama tugas kebersihan minimal 3 karakter').max(220),
  frequency: z.enum(CLEANING_FREQUENCIES as [string, ...string[]]).default('HARIAN'),
  notes: z.string().trim().max(500).optional().default(''),
});

export const cleaningCheckEntrySchema = z.object({
  taskId: z.string().min(1),
  taskNo: z.number().int(),
  area: z.string().min(1),
  taskName: z.string().min(1),
  frequency: z.enum(CLEANING_FREQUENCIES as [string, ...string[]]),
  checked: z.boolean(),
  status: z.enum(CLEANING_STATUSES as [string, ...string[]]),
  notes: z.string().max(500).optional().default(''),
});

export const cleaningCheckReportSchema = z.object({
  checkDate: z.string().trim().min(8, 'Tanggal piket wajib diisi').max(30),
  shift: z.enum(CLEANING_SHIFTS as [string, ...string[]]).default('Pagi'),
  officerName: z.string().trim().min(2, 'Nama petugas piket minimal 2 karakter').max(120),
  generalNotes: z.string().trim().max(1000).optional().default(''),
  entries: z.array(cleaningCheckEntrySchema).min(1, 'Minimal 1 tugas kebersihan dicek'),
});

export const cleaningCheckReportUpdateSchema = z.object({
  checkDate: z.string().trim().min(8, 'Tanggal piket wajib diisi').max(30),
  shift: z.enum(CLEANING_SHIFTS as [string, ...string[]]).default('Pagi'),
  officerName: z.string().trim().min(2, 'Nama petugas piket minimal 2 karakter').max(120),
  generalNotes: z.string().trim().max(1000).optional().default(''),
  entries: z.array(cleaningCheckEntrySchema).min(1, 'Minimal 1 tugas'),
});

export const signageItemSchema = z.object({
  title: z.string().trim().min(2, 'Judul konten minimal 2 karakter').max(180),
  subtitle: z.string().trim().max(500).optional().default(''),
  badgeText: z.string().trim().max(80).optional().default(''),
  type: z.enum(['video', 'image', 'embed', 'banner', 'news']),
  mediaUrl: z.string().trim().max(1000).optional().default(''),
  durationSeconds: z.coerce.number().int().min(3, 'Durasi minimal 3 detik').max(600).default(12),
  isActive: z.boolean().optional().default(true),
});

export const signageItemUpdateSchema = z.object({
  title: z.string().trim().min(2, 'Judul konten minimal 2 karakter').max(180).optional(),
  subtitle: z.string().trim().max(500).optional(),
  badgeText: z.string().trim().max(80).optional(),
  type: z.enum(['video', 'image', 'embed', 'banner', 'news']).optional(),
  mediaUrl: z.string().trim().max(1000).optional(),
  durationSeconds: z.coerce.number().int().min(3).max(600).optional(),
  orderIndex: z.coerce.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

export const signageReorderSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1),
});

export const signageSettingsSchema = z.object({
  runningText: z.string().trim().max(1000).default(''),
  showPiketWidget: z.boolean(),
  showHeaderBar: z.boolean().optional(),
  showNewsSidebar: z.boolean().optional(),
});

export const signageCommandSchema = z.object({
  action: z.enum(['play_item', 'next', 'reload']),
  activeItemId: z.string().min(1).nullable().optional(),
});
