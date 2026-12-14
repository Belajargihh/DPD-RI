export type Regency =
  | 'Kota Sorong'
  | 'Kabupaten Sorong'
  | 'Kabupaten Sorong Selatan'
  | 'Kabupaten Raja Ampat'
  | 'Kabupaten Tambrauw'
  | 'Kabupaten Maybrat';

export type AspirationCategory =
  | 'Infrastruktur'
  | 'Pendidikan'
  | 'Kesehatan'
  | 'Adat'
  | 'Ekonomi'
  | 'Lainnya';

export type AspirationStatus =
  | 'Masuk'
  | 'Diverifikasi Admin'
  | 'Diteruskan ke Senator/Komite'
  | 'Selesai';

export type PostCategory = 'Kegiatan Kantor' | 'Kegiatan Senator' | 'Pengumuman';

export type PostStatus = 'draft' | 'published';

export interface Senator {
  id: string;
  memberCode: string;
  name: string;
  committee: string;
  alatKelengkapan: string[];
  roleTitle: string;
  bio: string;
  focusAreas: string[];
  photoUrl: string;
  explainerHtmlUrl?: string | null;
  displayOrder: number;
}

export interface Post {
  id: string;
  title: string;
  slug: string;
  category: PostCategory;
  excerpt: string;
  content: string;
  thumbnailUrl: string;
  galleryUrls: string[];
  senatorId?: string | null;
  status: PostStatus;
  publishedAt: string;
}

export interface AspirationLog {
  id: string;
  aspirationId: string;
  status: AspirationStatus;
  publicNote: string;
  createdAt: string;
}

export interface Aspiration {
  id: string;
  ticketCode: string;
  senderName: string;
  senderContact?: string | null;
  regency: Regency;
  category: AspirationCategory;
  subject: string;
  description: string;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
  status: AspirationStatus;
  createdAt: string;
  updatedAt: string;
  logs: AspirationLog[];
}

export interface PublicTicketView {
  ticketCode: string;
  regency: Regency;
  category: AspirationCategory;
  subject: string;
  status: AspirationStatus;
  createdAt: string;
  updatedAt: string;
  logs: AspirationLog[];
}

export type InventoryCondition =
  | 'BAIK'
  | 'RUSAK RINGAN'
  | 'RUSAK BERAT'
  | 'PERLU SERVIS'
  | 'BELUM ADA';

export interface InventoryItem {
  id: string;
  itemNo: number;
  name: string;
  specification: string;
  quantity: number;
  unit: string;
  itemCode: string;
  condition: InventoryCondition;
  location: string;
  notes: string;
  isChecked: boolean;
  checkedAt?: string | null;
  checkedBy?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryCheckEntry {
  itemId: string;
  itemNo: number;
  name: string;
  specification: string;
  quantity: number;
  unit: string;
  itemCode: string;
  location: string;
  checked: boolean;
  condition: InventoryCondition;
  notes: string;
}

export interface InventoryCheckReport {
  id: string;
  weekLabel: string;
  checkDate: string;
  inspectorName: string;
  locationFilter: string;
  totalItems: number;
  checkedCount: number;
  issueCount: number;
  generalNotes: string;
  entries: InventoryCheckEntry[];
  createdAt: string;
}

export type CleaningStatus = 'BERSIH' | 'PERLU PERHATIAN' | 'KOTOR / BELUM';
export type CleaningFrequency = 'HARIAN' | 'MINGGUAN' | 'KONDISIONAL';
export type CleaningShift = 'Pagi' | 'Siang' | 'Sore';

export interface CleaningTask {
  id: string;
  taskNo: number;
  area: string;
  taskName: string;
  frequency: CleaningFrequency;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface CleaningCheckEntry {
  taskId: string;
  taskNo: number;
  area: string;
  taskName: string;
  frequency: CleaningFrequency;
  checked: boolean;
  status: CleaningStatus;
  notes: string;
}

export interface CleaningCheckReport {
  id: string;
  checkDate: string;
  shift: CleaningShift;
  officerName: string;
  totalTasks: number;
  completedCount: number;
  issueCount: number;
  generalNotes: string;
  entries: CleaningCheckEntry[];
  createdAt: string;
}

export type SignageMediaType = 'video' | 'image' | 'embed' | 'banner' | 'news';
export type SignageRemoteAction = 'none' | 'play_item' | 'next' | 'reload';

export interface SignageItem {
  id: string;
  title: string;
  subtitle: string;
  badgeText: string;
  type: SignageMediaType;
  mediaUrl: string;
  durationSeconds: number;
  orderIndex: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SignageSettings {
  id: number;
  runningText: string;
  showPiketWidget: boolean;
  showHeaderBar: boolean;
  showNewsSidebar: boolean;
  activeItemId: string | null;
  commandAction: SignageRemoteAction;
  commandSeq: number;
  updatedAt: string;
}

export interface SignagePiketOfficer {
  officerName: string;
  shift: CleaningShift;
  checkDate: string;
  completedCount: number;
  totalTasks: number;
}

export interface SignageNewsSummary {
  id: string;
  title: string;
  category: PostCategory;
  excerpt: string;
  thumbnailUrl: string;
  publishedAt: string | null;
}

export interface SignagePublicPayload {
  items: SignageItem[];
  settings: SignageSettings;
  todayPiket: SignagePiketOfficer[];
  latestPosts: SignageNewsSummary[];
  serverDate: string;
}

export type IssueRadarSourceType = 'berita_rss' | 'sosmed_clip' | 'youtube' | 'laporan_staf';
export type IssueRadarCommittee = 'Komite I' | 'Komite II' | 'Komite III' | 'Komite IV';
export type IssueRadarUrgency = 'Tinggi' | 'Sedang' | 'Rendah';
export type IssueRadarStatus = 'baru' | 'aspirasi' | 'ditindaklanjuti' | 'diabaikan';
export type IssueRadarRegency = Regency | 'Tingkat Provinsi PBD';

export interface IssueRadarItem {
  id: string;
  title: string;
  summary: string;
  sourceName: string;
  sourceUrl: string;
  sourceType: IssueRadarSourceType;
  regency: IssueRadarRegency;
  committee: IssueRadarCommittee;
  senatorName: string;
  topicTag: string;
  urgency: IssueRadarUrgency;
  status: IssueRadarStatus;
  staffNotes: string;
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
}
