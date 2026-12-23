import fs from 'fs';
import path from 'path';
import { unstable_cache, revalidatePath, revalidateTag } from 'next/cache';
import type {
  Aspiration,
  AspirationCategory,
  AspirationLog,
  AspirationStatus,
  CleaningCheckEntry,
  CleaningCheckReport,
  CleaningFrequency,
  CleaningShift,
  CleaningTask,
  InventoryCheckEntry,
  InventoryCheckReport,
  InventoryCondition,
  InventoryItem,
  IssueRadarCommittee,
  IssueRadarItem,
  IssueRadarRegency,
  IssueRadarSourceType,
  IssueRadarStatus,
  IssueRadarUrgency,
  Post,
  PostCategory,
  PostStatus,
  PublicTicketView,
  Regency,
  Senator,
  SignageItem,
  SignageMediaType,
  SignageNewsSummary,
  SignagePiketOfficer,
  SignagePublicPayload,
  SignageRemoteAction,
  SignageSettings,
} from '@/types/portal';
import { generateTicketCode, slugify } from '@/lib/utils';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { createSupabasePublicClient } from '@/lib/supabase/public';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { SEED_ASPIRATIONS, SEED_POSTS, SEED_SENATORS } from './seed';
import { SEED_INVENTORY_ITEMS } from './inventory-seed';
import { SEED_CLEANING_TASKS } from './cleaning-seed';
import { DEFAULT_SIGNAGE_SETTINGS, SEED_SIGNAGE_ITEMS } from './signage-seed';

interface LocalDb {
  senators: Senator[];
  posts: Post[];
  aspirations: Aspiration[];
  inventory?: InventoryItem[];
  inventoryCheckReports?: InventoryCheckReport[];
  cleaningTasks?: CleaningTask[];
  cleaningCheckReports?: CleaningCheckReport[];
  signageItems?: SignageItem[];
  signageSettings?: SignageSettings;
  issueRadarItems?: IssueRadarItem[];
}

const LOCAL_DB_PATH = path.join(process.cwd(), 'data', 'local-db.json');

function buildDefaultLocalDb(): LocalDb {
  return {
    senators: SEED_SENATORS,
    posts: SEED_POSTS,
    aspirations: SEED_ASPIRATIONS,
    inventory: SEED_INVENTORY_ITEMS,
    inventoryCheckReports: [],
    cleaningTasks: SEED_CLEANING_TASKS,
    cleaningCheckReports: [],
    signageItems: SEED_SIGNAGE_ITEMS,
    signageSettings: DEFAULT_SIGNAGE_SETTINGS,
  };
}

function ensureLocalDb(): LocalDb {
  try {
    const dir = path.dirname(LOCAL_DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(LOCAL_DB_PATH)) {
      const initial = buildDefaultLocalDb();
      fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(initial, null, 2), 'utf-8');
      return initial;
    }
    const raw = fs.readFileSync(LOCAL_DB_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as LocalDb;
    if (!parsed.inventory) {
      parsed.inventory = SEED_INVENTORY_ITEMS;
    }
    if (!parsed.cleaningTasks) {
      parsed.cleaningTasks = SEED_CLEANING_TASKS;
    }
    return parsed;
  } catch {
    // Vercel serverless filesystem (/var/task) is read-only; safely fall back to in-memory seed
    return buildDefaultLocalDb();
  }
}

function saveLocalDb(db: LocalDb): void {
  try {
    const dir = path.dirname(LOCAL_DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(db, null, 2), 'utf-8');
  } catch (err) {
    console.warn('saveLocalDb skipped (read-only filesystem):', err);
  }
}

// ============================================================================
// SENATORS
// ============================================================================
const SEED_BY_ORDER = new Map(SEED_SENATORS.map((s) => [s.displayOrder, s]));

function normalizeSenator(raw: Partial<Senator> & { id: string }): Senator {
  const displayOrder = Number(raw.displayOrder ?? 1);
  const fallback = SEED_BY_ORDER.get(displayOrder);
  return {
    id: raw.id,
    memberCode: raw.memberCode || fallback?.memberCode || `B-${148 + displayOrder}`,
    name: raw.name || fallback?.name || '',
    committee: raw.committee || fallback?.committee || '',
    alatKelengkapan:
      raw.alatKelengkapan && raw.alatKelengkapan.length > 0
        ? raw.alatKelengkapan
        : fallback?.alatKelengkapan ?? [raw.committee || ''].filter(Boolean),
    roleTitle: raw.roleTitle || fallback?.roleTitle || 'Anggota DPD RI Dapil Papua Barat Daya',
    bio: raw.bio || fallback?.bio || '',
    focusAreas: raw.focusAreas ?? fallback?.focusAreas ?? [],
    photoUrl: raw.photoUrl || fallback?.photoUrl || '/images/senators/paul_finsen_mayor.jpg',
    explainerHtmlUrl: raw.explainerHtmlUrl || fallback?.explainerHtmlUrl || null,
    displayOrder,
  };
}

function mapSupabaseSenatorRow(row: Record<string, unknown>): Senator {
  const displayOrder = Number(row.display_order ?? 1);
  const fallback = SEED_BY_ORDER.get(displayOrder);
  const rawAlkel = row.alat_kelengkapan;
  const alatKelengkapan =
    Array.isArray(rawAlkel) && rawAlkel.length > 0
      ? (rawAlkel as string[])
      : fallback?.alatKelengkapan ?? [String(row.committee ?? '')].filter(Boolean);

  return {
    id: String(row.id),
    memberCode: String(row.member_code || fallback?.memberCode || `B-${148 + displayOrder}`),
    name: String(row.name),
    committee: String(row.committee),
    alatKelengkapan,
    roleTitle: String(row.role_title ?? 'Anggota DPD RI Dapil Papua Barat Daya'),
    bio: String(row.bio),
    focusAreas: (row.focus_areas as string[]) ?? [],
    photoUrl: String(row.photo_url),
    explainerHtmlUrl:
      (row.explainer_html_url as string | null) || fallback?.explainerHtmlUrl || null,
    displayOrder,
  };
}

const fetchPublicSenatorsCached = unstable_cache(
  async (): Promise<Senator[]> => {
    const supabase = createSupabasePublicClient();
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('senators')
      .select('*')
      .order('display_order', { ascending: true });
    if (error) {
      console.error('Supabase getSenators error:', error.message);
      return [];
    }
    return (data ?? []).map((row) => mapSupabaseSenatorRow(row as Record<string, unknown>));
  },
  ['public-senators-v2'],
  { revalidate: 60, tags: ['senators'] }
);

export async function getSenators(): Promise<Senator[]> {
  if (isSupabaseConfigured()) {
    return fetchPublicSenatorsCached();
  }
  const db = ensureLocalDb();
  return [...db.senators]
    .map((s) => normalizeSenator(s))
    .sort((a, b) => a.displayOrder - b.displayOrder);
}

export async function getSenatorById(id: string): Promise<Senator | null> {
  const senators = await getSenators();
  return senators.find((s) => s.id === id) ?? null;
}

export async function updateSenator(
  id: string,
  payload: Partial<
    Pick<Senator, 'name' | 'committee' | 'alatKelengkapan' | 'roleTitle' | 'bio' | 'focusAreas'>
  >
): Promise<Senator | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const updatePayload: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };
      if (payload.name !== undefined) updatePayload.name = payload.name;
      if (payload.committee !== undefined) updatePayload.committee = payload.committee;
      if (payload.alatKelengkapan !== undefined) {
        updatePayload.alat_kelengkapan = payload.alatKelengkapan;
      }
      if (payload.roleTitle !== undefined) updatePayload.role_title = payload.roleTitle;
      if (payload.bio !== undefined) updatePayload.bio = payload.bio;
      if (payload.focusAreas !== undefined) updatePayload.focus_areas = payload.focusAreas;

      const { data, error } = await supabase
        .from('senators')
        .update(updatePayload)
        .eq('id', id)
        .select()
        .single();
      if (error || !data) {
        console.error('Supabase updateSenator error:', error?.message);
        return null;
      }
      revalidateTag('senators');
      revalidatePath('/');
      revalidatePath('/senator');
      revalidatePath(`/senator/${id}`);
      return mapSupabaseSenatorRow(data as Record<string, unknown>);
    }
  }

  const db = ensureLocalDb();
  const idx = db.senators.findIndex((s) => s.id === id);
  if (idx === -1) return null;
  db.senators[idx] = normalizeSenator({ ...db.senators[idx], ...payload });
  saveLocalDb(db);
  return db.senators[idx];
}

// ============================================================================
// POSTS (BERITA & GALERI)
// ============================================================================
const fetchPublicPostsCached = unstable_cache(
  async (): Promise<Post[]> => {
    const supabase = createSupabasePublicClient();
    if (!supabase) return [];
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .eq('status', 'published')
      .order('published_at', { ascending: false, nullsFirst: false });
    if (error) {
      console.error('Supabase getPosts error:', error.message);
      return [];
    }
    return (data ?? []).map((row: Record<string, unknown>) => ({
      id: String(row.id),
      title: String(row.title),
      slug: String(row.slug),
      category: row.category as PostCategory,
      excerpt: String(row.excerpt),
      content: String(row.content),
      thumbnailUrl: String(row.thumbnail_url),
      galleryUrls: (row.gallery_urls as string[]) ?? [],
      senatorId: (row.senator_id as string | null) ?? null,
      status: row.status as PostStatus,
      publishedAt: String(row.published_at ?? row.created_at),
    }));
  },
  ['public-posts'],
  { revalidate: 60, tags: ['posts'] }
);

export async function getPosts(options?: {
  includeDrafts?: boolean;
  category?: PostCategory | 'Semua';
  search?: string;
  senatorId?: string;
}): Promise<Post[]> {
  let items: Post[] = [];

  if (isSupabaseConfigured()) {
    if (!options?.includeDrafts) {
      items = await fetchPublicPostsCached();
    } else {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const { data, error } = await supabase
          .from('posts')
          .select('*')
          .order('published_at', { ascending: false, nullsFirst: false });
        if (error) {
          console.error('Supabase getPosts (admin) error:', error.message);
          return [];
        }
        items = (data ?? []).map((row) => ({
          id: row.id,
          title: row.title,
          slug: row.slug,
          category: row.category,
          excerpt: row.excerpt,
          content: row.content,
          thumbnailUrl: row.thumbnail_url,
          galleryUrls: row.gallery_urls ?? [],
          senatorId: row.senator_id,
          status: row.status,
          publishedAt: row.published_at ?? row.created_at,
        }));
      }
    }
  } else {
    const db = ensureLocalDb();
    items = [...db.posts].sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );
    if (!options?.includeDrafts) {
      items = items.filter((p) => p.status === 'published');
    }
  }

  if (options?.category && options.category !== 'Semua') {
    items = items.filter((p) => p.category === options.category);
  }
  if (options?.senatorId) {
    items = items.filter((p) => p.senatorId === options.senatorId);
  }
  if (options?.search?.trim()) {
    const q = options.search.trim().toLowerCase();
    items = items.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }

  return items;
}

export async function getPostBySlug(slug: string): Promise<Post | null> {
  const posts = await getPosts({ includeDrafts: false });
  return posts.find((p) => p.slug === slug) ?? null;
}

export async function createPost(input: {
  title: string;
  category: PostCategory;
  excerpt: string;
  content: string;
  thumbnailUrl: string;
  galleryUrls?: string[];
  senatorId?: string | null;
  status: PostStatus;
}): Promise<Post | null> {
  const now = new Date().toISOString();
  const baseSlug = slugify(input.title) || `berita-${Date.now()}`;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from('posts')
        .insert({
          title: input.title,
          slug: `${baseSlug}-${Date.now().toString().slice(-4)}`,
          category: input.category,
          excerpt: input.excerpt,
          content: input.content,
          thumbnail_url: input.thumbnailUrl,
          gallery_urls: input.galleryUrls?.length ? input.galleryUrls : [input.thumbnailUrl],
          senator_id: input.senatorId || null,
          status: input.status,
          author_id: user?.id ?? null,
          published_at: input.status === 'published' ? now : null,
        })
        .select()
        .single();
      if (error || !data) {
        console.error('Supabase createPost error:', error?.message);
        return null;
      }
      revalidateTag('posts');
      revalidatePath('/');
      revalidatePath('/berita');
      return {
        id: data.id,
        title: data.title,
        slug: data.slug,
        category: data.category,
        excerpt: data.excerpt,
        content: data.content,
        thumbnailUrl: data.thumbnail_url,
        galleryUrls: data.gallery_urls ?? [],
        senatorId: data.senator_id,
        status: data.status,
        publishedAt: data.published_at ?? data.created_at,
      };
    }
  }

  const db = ensureLocalDb();
  const slugExists = db.posts.some((p) => p.slug === baseSlug);
  const newPost: Post = {
    id: `post-${Date.now()}`,
    title: input.title,
    slug: slugExists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug,
    category: input.category,
    excerpt: input.excerpt,
    content: input.content,
    thumbnailUrl: input.thumbnailUrl,
    galleryUrls: input.galleryUrls?.length ? input.galleryUrls : [input.thumbnailUrl],
    senatorId: input.senatorId || null,
    status: input.status,
    publishedAt: now,
  };
  db.posts.unshift(newPost);
  saveLocalDb(db);
  return newPost;
}

export async function updatePost(
  id: string,
  input: Partial<Omit<Post, 'id' | 'slug'>>
): Promise<Post | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const updatePayload: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };
      if (input.title !== undefined) updatePayload.title = input.title;
      if (input.category !== undefined) updatePayload.category = input.category;
      if (input.excerpt !== undefined) updatePayload.excerpt = input.excerpt;
      if (input.content !== undefined) updatePayload.content = input.content;
      if (input.thumbnailUrl !== undefined) updatePayload.thumbnail_url = input.thumbnailUrl;
      if (input.senatorId !== undefined) updatePayload.senator_id = input.senatorId;
      if (input.status !== undefined) {
        updatePayload.status = input.status;
        if (input.status === 'published') {
          updatePayload.published_at = new Date().toISOString();
        }
      }

      const { data, error } = await supabase
        .from('posts')
        .update(updatePayload)
        .eq('id', id)
        .select()
        .single();
      if (error || !data) {
        console.error('Supabase updatePost error:', error?.message);
        return null;
      }
      revalidateTag('posts');
      revalidatePath('/');
      revalidatePath('/berita');
      revalidatePath(`/berita/${data.slug}`);
      return {
        id: data.id,
        title: data.title,
        slug: data.slug,
        category: data.category,
        excerpt: data.excerpt,
        content: data.content,
        thumbnailUrl: data.thumbnail_url,
        galleryUrls: data.gallery_urls ?? [],
        senatorId: data.senator_id,
        status: data.status,
        publishedAt: data.published_at ?? data.created_at,
      };
    }
  }

  const db = ensureLocalDb();
  const idx = db.posts.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  db.posts[idx] = { ...db.posts[idx], ...input };
  saveLocalDb(db);
  return db.posts[idx];
}

export async function deletePost(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.from('posts').delete().eq('id', id);
      if (error) {
        console.error('Supabase deletePost error:', error.message);
        return false;
      }
      revalidateTag('posts');
      revalidatePath('/');
      revalidatePath('/berita');
      return true;
    }
  }

  const db = ensureLocalDb();
  const before = db.posts.length;
  db.posts = db.posts.filter((p) => p.id !== id);
  saveLocalDb(db);
  return db.posts.length < before;
}

// ============================================================================
// ASPIRATIONS (LAYANAN ASPIRASI & LACAK TIKET)
// ============================================================================
export async function createAspiration(input: {
  senderName: string;
  senderContact?: string;
  regency: Regency;
  category: AspirationCategory;
  subject: string;
  description: string;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
}): Promise<Aspiration | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase.rpc('submit_public_aspiration', {
        p_sender_name: input.senderName,
        p_sender_contact: input.senderContact ?? '',
        p_regency: input.regency,
        p_category: input.category,
        p_subject: input.subject,
        p_description: input.description,
        p_attachment_url: input.attachmentUrl ?? null,
        p_attachment_name: input.attachmentName ?? null,
      });

      if (error || !data) {
        console.error('Supabase submit_public_aspiration error:', error?.message);
        return null;
      }

      return data as Aspiration;
    }
  }

  const now = new Date().toISOString();
  const db = ensureLocalDb();
  const ticketCode = generateTicketCode(db.aspirations.length + 1);
  const aspId = `asp-${Date.now()}`;
  const newAsp: Aspiration = {
    id: aspId,
    ticketCode,
    senderName: input.senderName,
    senderContact: input.senderContact || null,
    regency: input.regency,
    category: input.category,
    subject: input.subject,
    description: input.description,
    attachmentUrl: input.attachmentUrl || null,
    attachmentName: input.attachmentName || null,
    status: 'Masuk',
    createdAt: now,
    updatedAt: now,
    logs: [
      {
        id: `log-${Date.now()}`,
        aspirationId: aspId,
        status: 'Masuk',
        publicNote: 'Aspirasi telah diterima oleh sistem layanan digital Kantor DPD RI PBD.',
        createdAt: now,
      },
    ],
  };

  db.aspirations.unshift(newAsp);
  saveLocalDb(db);
  return newAsp;
}

export async function lookupPublicTicket(ticketCode: string): Promise<PublicTicketView | null> {
  const normalized = ticketCode.trim().toUpperCase();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase.rpc('lookup_public_ticket', {
        p_ticket_code: normalized,
      });
      if (error || !data) {
        if (error) console.error('Supabase lookup_public_ticket error:', error.message);
        return null;
      }
      return data as PublicTicketView;
    }
  }

  // Fallback lokal: Hanya kembalikan field non-sensitif
  const db = ensureLocalDb();
  const found = db.aspirations.find((a) => a.ticketCode.toUpperCase() === normalized);
  if (!found) return null;

  return {
    ticketCode: found.ticketCode,
    regency: found.regency,
    category: found.category,
    subject: found.subject,
    status: found.status,
    createdAt: found.createdAt,
    updatedAt: found.updatedAt,
    logs: found.logs,
  };
}

export async function getAllAspirations(filters?: {
  regency?: Regency | 'Semua';
  status?: AspirationStatus | 'Semua';
}): Promise<Aspiration[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      let query = supabase
        .from('aspirations')
        .select('*, aspiration_logs(*)')
        .order('created_at', { ascending: false });

      if (filters?.regency && filters.regency !== 'Semua') {
        query = query.eq('regency', filters.regency);
      }
      if (filters?.status && filters.status !== 'Semua') {
        query = query.eq('status', filters.status);
      }

      const { data, error } = await query;
      if (error) {
        console.error('Supabase getAllAspirations error:', error.message);
        return [];
      }

      const mapped = await Promise.all(
        (data ?? []).map(async (row) => {
          let resolvedAttachmentUrl: string | null = row.attachment_url;
          if (row.attachment_url && !row.attachment_url.startsWith('http') && !row.attachment_url.startsWith('/')) {
            const { data: signed } = await supabase.storage
              .from('aspirations-attachments')
              .createSignedUrl(row.attachment_url, 3600);
            resolvedAttachmentUrl = signed?.signedUrl ?? null;
          }

          const rawLogs = Array.isArray(row.aspiration_logs) ? row.aspiration_logs : [];
          const logs: AspirationLog[] = rawLogs
            .map((l: Record<string, string>) => ({
              id: l.id,
              aspirationId: l.aspiration_id,
              status: l.status as AspirationStatus,
              publicNote: l.public_note,
              createdAt: l.created_at,
            }))
            .sort(
              (a: AspirationLog, b: AspirationLog) =>
                new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
            );

          return {
            id: row.id,
            ticketCode: row.ticket_code,
            senderName: row.sender_name,
            senderContact: row.sender_contact,
            regency: row.regency as Regency,
            category: row.category as AspirationCategory,
            subject: row.subject,
            description: row.description,
            attachmentUrl: resolvedAttachmentUrl,
            attachmentName: row.attachment_name,
            status: row.status as AspirationStatus,
            createdAt: row.created_at,
            updatedAt: row.updated_at,
            logs,
          };
        })
      );

      return mapped;
    }
  }

  const db = ensureLocalDb();
  let items = [...db.aspirations].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  if (filters?.regency && filters.regency !== 'Semua') {
    items = items.filter((a) => a.regency === filters.regency);
  }
  if (filters?.status && filters.status !== 'Semua') {
    items = items.filter((a) => a.status === filters.status);
  }
  return items;
}

export async function updateAspirationStatus(
  id: string,
  status: AspirationStatus,
  publicNote: string
): Promise<Aspiration | null> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const { error: updErr } = await supabase
        .from('aspirations')
        .update({ status, updated_at: now })
        .eq('id', id);
      if (updErr) {
        console.error('Supabase updateAspirationStatus error:', updErr.message);
        return null;
      }

      const { error: logErr } = await supabase.from('aspiration_logs').insert({
        aspiration_id: id,
        status,
        public_note: publicNote,
        updated_by: user?.id ?? null,
      });
      if (logErr) {
        console.error('Supabase insert aspiration_log error:', logErr.message);
        return null;
      }

      const all = await getAllAspirations();
      return all.find((a) => a.id === id) ?? null;
    }
  }

  const db = ensureLocalDb();
  const idx = db.aspirations.findIndex((a) => a.id === id);
  if (idx === -1) return null;

  const newLog = {
    id: `log-${Date.now()}`,
    aspirationId: id,
    status,
    publicNote,
    createdAt: now,
  };

  db.aspirations[idx] = {
    ...db.aspirations[idx],
    status,
    updatedAt: now,
    logs: [...db.aspirations[idx].logs, newLog],
  };

  saveLocalDb(db);
  return db.aspirations[idx];
}

// ============================================================================
// INVENTORY (Inventaris & Ceklis Stok Opname Kantor)
// ============================================================================
function mapSupabaseInventoryRow(row: Record<string, unknown>): InventoryItem {
  return {
    id: String(row.id),
    itemNo: Number(row.item_no ?? 1),
    name: String(row.name ?? ''),
    specification: String(row.specification ?? ''),
    quantity: Number(row.quantity ?? 1),
    unit: String(row.unit ?? 'UNIT'),
    itemCode: String(row.item_code ?? 'Belum ada'),
    condition: (row.condition as InventoryCondition) ?? 'BAIK',
    location: String(row.location ?? ''),
    notes: String(row.notes ?? ''),
    isChecked: Boolean(row.is_checked),
    checkedAt: row.checked_at ? String(row.checked_at) : null,
    checkedBy: row.checked_by ? String(row.checked_by) : null,
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

export async function getInventoryItems(): Promise<{
  items: InventoryItem[];
  needsTableSetup: boolean;
}> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('inventory_items')
        .select('*')
        .order('item_no', { ascending: true })
        .order('created_at', { ascending: true });

      if (error) {
        console.warn('Supabase getInventoryItems fallback:', error.message);
        return { items: SEED_INVENTORY_ITEMS, needsTableSetup: true };
      }

      if (data && data.length > 0) {
        return { items: data.map(mapSupabaseInventoryRow), needsTableSetup: false };
      }

      // Auto-seed 63 item awal dari spreadsheet ke tabel inventory_items jika masih kosong
      const seedRows = SEED_INVENTORY_ITEMS.map((item) => ({
        item_no: item.itemNo,
        name: item.name,
        specification: item.specification,
        quantity: item.quantity,
        unit: item.unit,
        item_code: item.itemCode,
        condition: item.condition,
        location: item.location,
        notes: item.notes,
        is_checked: false,
      }));
      const { data: inserted, error: seedErr } = await supabase
        .from('inventory_items')
        .insert(seedRows)
        .select('*');

      if (!seedErr && inserted) {
        const mapped = inserted.map(mapSupabaseInventoryRow).sort((a, b) => a.itemNo - b.itemNo);
        return { items: mapped, needsTableSetup: false };
      }
      console.warn('Supabase seed inventory_items error:', seedErr?.message);
      return { items: SEED_INVENTORY_ITEMS, needsTableSetup: true };
    }
  }

  const db = ensureLocalDb();
  const list = [...(db.inventory ?? SEED_INVENTORY_ITEMS)].sort((a, b) => a.itemNo - b.itemNo);
  return { items: list, needsTableSetup: false };
}

export async function createInventoryItem(input: {
  name: string;
  specification: string;
  quantity: number;
  unit: string;
  itemCode: string;
  condition: InventoryCondition;
  location: string;
  notes: string;
}): Promise<InventoryItem | null> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data: maxRow } = await supabase
        .from('inventory_items')
        .select('item_no')
        .order('item_no', { ascending: false })
        .limit(1)
        .maybeSingle();

      const nextNo = Number(maxRow?.item_no ?? 0) + 1;
      const { data, error } = await supabase
        .from('inventory_items')
        .insert({
          item_no: nextNo,
          name: input.name,
          specification: input.specification,
          quantity: input.quantity,
          unit: input.unit.toUpperCase(),
          item_code: input.itemCode || 'Belum ada',
          condition: input.condition,
          location: input.location,
          notes: input.notes,
          is_checked: false,
        })
        .select('*')
        .single();

      if (!error && data) {
        return mapSupabaseInventoryRow(data);
      }
      console.error('Supabase createInventoryItem error:', error?.message);
      return null;
    }
  }

  const db = ensureLocalDb();
  const current = db.inventory ?? [...SEED_INVENTORY_ITEMS];
  const maxNo = current.reduce((max, item) => Math.max(max, item.itemNo), 0);
  const created: InventoryItem = {
    id: `inv-${Date.now()}`,
    itemNo: maxNo + 1,
    name: input.name,
    specification: input.specification,
    quantity: input.quantity,
    unit: input.unit.toUpperCase(),
    itemCode: input.itemCode || 'Belum ada',
    condition: input.condition,
    location: input.location,
    notes: input.notes,
    isChecked: false,
    checkedAt: null,
    checkedBy: null,
    createdAt: now,
    updatedAt: now,
  };
  db.inventory = [...current, created];
  saveLocalDb(db);
  return created;
}

export async function updateInventoryItem(
  id: string,
  patch: Partial<{
    name: string;
    specification: string;
    quantity: number;
    unit: string;
    itemCode: string;
    condition: InventoryCondition;
    location: string;
    notes: string;
    isChecked: boolean;
  }>,
  adminEmail?: string | null
): Promise<InventoryItem | null> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const payload: Record<string, unknown> = { updated_at: now };
      if (patch.name !== undefined) payload.name = patch.name;
      if (patch.specification !== undefined) payload.specification = patch.specification;
      if (patch.quantity !== undefined) payload.quantity = patch.quantity;
      if (patch.unit !== undefined) payload.unit = patch.unit.toUpperCase();
      if (patch.itemCode !== undefined) payload.item_code = patch.itemCode || 'Belum ada';
      if (patch.condition !== undefined) payload.condition = patch.condition;
      if (patch.location !== undefined) payload.location = patch.location;
      if (patch.notes !== undefined) payload.notes = patch.notes;
      if (patch.isChecked !== undefined) {
        payload.is_checked = patch.isChecked;
        payload.checked_at = patch.isChecked ? now : null;
        payload.checked_by = patch.isChecked ? (adminEmail ?? 'Admin') : null;
      }

      const { data, error } = await supabase
        .from('inventory_items')
        .update(payload)
        .eq('id', id)
        .select('*')
        .single();

      if (!error && data) {
        return mapSupabaseInventoryRow(data);
      }
      console.error('Supabase updateInventoryItem error:', error?.message);
      return null;
    }
  }

  const db = ensureLocalDb();
  const current = db.inventory ?? [...SEED_INVENTORY_ITEMS];
  const idx = current.findIndex((item) => item.id === id);
  if (idx === -1) return null;

  const existing = current[idx];
  const updated: InventoryItem = {
    ...existing,
    name: patch.name ?? existing.name,
    specification: patch.specification ?? existing.specification,
    quantity: patch.quantity ?? existing.quantity,
    unit: patch.unit ? patch.unit.toUpperCase() : existing.unit,
    itemCode: patch.itemCode !== undefined ? patch.itemCode || 'Belum ada' : existing.itemCode,
    condition: patch.condition ?? existing.condition,
    location: patch.location ?? existing.location,
    notes: patch.notes ?? existing.notes,
    isChecked: patch.isChecked !== undefined ? patch.isChecked : existing.isChecked,
    checkedAt:
      patch.isChecked !== undefined
        ? patch.isChecked
          ? now
          : null
        : existing.checkedAt,
    checkedBy:
      patch.isChecked !== undefined
        ? patch.isChecked
          ? adminEmail ?? 'Admin'
          : null
        : existing.checkedBy,
    updatedAt: now,
  };
  current[idx] = updated;
  db.inventory = current;
  saveLocalDb(db);
  return updated;
}

export async function deleteInventoryItem(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.from('inventory_items').delete().eq('id', id);
      if (!error) return true;
      console.error('Supabase deleteInventoryItem error:', error.message);
      return false;
    }
  }

  const db = ensureLocalDb();
  const current = db.inventory ?? [...SEED_INVENTORY_ITEMS];
  const next = current.filter((item) => item.id !== id);
  if (next.length === current.length) return false;
  db.inventory = next;
  saveLocalDb(db);
  return true;
}

export async function resetInventoryChecks(): Promise<boolean> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase
        .from('inventory_items')
        .update({
          is_checked: false,
          checked_at: null,
          checked_by: null,
          updated_at: now,
        })
        .eq('is_checked', true);
      if (!error) return true;
      console.error('Supabase resetInventoryChecks error:', error.message);
      return false;
    }
  }

  const db = ensureLocalDb();
  const current = db.inventory ?? [...SEED_INVENTORY_ITEMS];
  db.inventory = current.map((item) => ({
    ...item,
    isChecked: false,
    checkedAt: null,
    checkedBy: null,
    updatedAt: now,
  }));
  saveLocalDb(db);
  return true;
}

// ============================================================================
// INVENTORY CHECK REPORTS (Laporan Cek Mingguan Gaya Google Form)
// ============================================================================
function mapSupabaseCheckReportRow(row: Record<string, unknown>): InventoryCheckReport {
  return {
    id: String(row.id),
    weekLabel: String(row.week_label ?? ''),
    checkDate: String(row.check_date ?? ''),
    inspectorName: String(row.inspector_name ?? ''),
    locationFilter: String(row.location_filter ?? 'Semua Ruangan'),
    totalItems: Number(row.total_items ?? 0),
    checkedCount: Number(row.checked_count ?? 0),
    issueCount: Number(row.issue_count ?? 0),
    generalNotes: String(row.general_notes ?? ''),
    entries: Array.isArray(row.entries) ? (row.entries as InventoryCheckEntry[]) : [],
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

export async function getPublicInventoryItems(): Promise<InventoryItem[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('inventory_items')
        .select('*')
        .order('item_no', { ascending: true })
        .order('created_at', { ascending: true });

      if (!error && data && data.length > 0) {
        return data.map(mapSupabaseInventoryRow);
      }
    }
  }

  const db = ensureLocalDb();
  return [...(db.inventory ?? SEED_INVENTORY_ITEMS)].sort((a, b) => a.itemNo - b.itemNo);
}

export async function getInventoryCheckReports(): Promise<InventoryCheckReport[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('inventory_check_reports')
        .select('*')
        .order('check_date', { ascending: false })
        .order('created_at', { ascending: false });

      if (!error && data) {
        return data.map(mapSupabaseCheckReportRow);
      }
      console.warn('Supabase getInventoryCheckReports fallback:', error?.message);
      return [];
    }
  }

  const db = ensureLocalDb();
  return [...(db.inventoryCheckReports ?? [])].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}

export async function createInventoryCheckReport(input: {
  weekLabel: string;
  checkDate: string;
  inspectorName: string;
  locationFilter: string;
  generalNotes: string;
  entries: InventoryCheckEntry[];
}): Promise<InventoryCheckReport | null> {
  const now = new Date().toISOString();
  const totalItems = input.entries.length;
  const checkedCount = input.entries.filter((e) => e.checked).length;
  const issueCount = input.entries.filter((e) => e.condition !== 'BAIK').length;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('inventory_check_reports')
        .insert({
          week_label: input.weekLabel,
          check_date: input.checkDate,
          inspector_name: input.inspectorName,
          location_filter: input.locationFilter,
          total_items: totalItems,
          checked_count: checkedCount,
          issue_count: issueCount,
          general_notes: input.generalNotes,
          entries: input.entries,
        })
        .select('*')
        .single();

      if (error || !data) {
        console.error('Supabase createInventoryCheckReport error:', error?.message);
        return null;
      }

      // Sinkronkan status cek, kondisi, & catatan terbaru ke master inventory_items
      await Promise.all(
        input.entries.map((entry) =>
          supabase
            .from('inventory_items')
            .update({
              is_checked: entry.checked,
              checked_at: entry.checked ? now : null,
              checked_by: entry.checked ? input.inspectorName : null,
              condition: entry.condition,
              notes: entry.notes,
              updated_at: now,
            })
            .eq('id', entry.itemId)
        )
      );

      return mapSupabaseCheckReportRow(data);
    }
  }

  const db = ensureLocalDb();
  const report: InventoryCheckReport = {
    id: `chk-${Date.now()}`,
    weekLabel: input.weekLabel,
    checkDate: input.checkDate,
    inspectorName: input.inspectorName,
    locationFilter: input.locationFilter,
    totalItems,
    checkedCount,
    issueCount,
    generalNotes: input.generalNotes,
    entries: input.entries,
    createdAt: now,
  };
  db.inventoryCheckReports = [report, ...(db.inventoryCheckReports ?? [])];

  const entryMap = new Map(input.entries.map((e) => [e.itemId, e]));
  const currentInv = db.inventory ?? [...SEED_INVENTORY_ITEMS];
  db.inventory = currentInv.map((item) => {
    const e = entryMap.get(item.id);
    if (!e) return item;
    return {
      ...item,
      isChecked: e.checked,
      checkedAt: e.checked ? now : null,
      checkedBy: e.checked ? input.inspectorName : null,
      condition: e.condition,
      notes: e.notes,
      updatedAt: now,
    };
  });

  saveLocalDb(db);
  return report;
}

export async function updateInventoryCheckReport(
  id: string,
  input: {
    checkDate: string;
    inspectorName: string;
    generalNotes: string;
    entries: InventoryCheckEntry[];
  }
): Promise<InventoryCheckReport | null> {
  const totalItems = input.entries.length;
  const checkedCount = input.entries.filter((e) => e.checked).length;
  const issueCount = input.entries.filter((e) => !e.checked || e.condition !== 'BAIK').length;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('inventory_check_reports')
        .update({
          check_date: input.checkDate,
          inspector_name: input.inspectorName,
          total_items: totalItems,
          checked_count: checkedCount,
          issue_count: issueCount,
          general_notes: input.generalNotes,
          entries: input.entries,
        })
        .eq('id', id)
        .select('*')
        .single();

      if (error || !data) {
        console.error('Supabase updateInventoryCheckReport error:', error?.message);
        return null;
      }

      return mapSupabaseCheckReportRow(data);
    }
  }

  const db = ensureLocalDb();
  const prev = db.inventoryCheckReports ?? [];
  const idx = prev.findIndex((r) => r.id === id);
  if (idx === -1) return null;

  const updated: InventoryCheckReport = {
    ...prev[idx],
    checkDate: input.checkDate,
    inspectorName: input.inspectorName,
    totalItems,
    checkedCount,
    issueCount,
    generalNotes: input.generalNotes,
    entries: input.entries,
  };
  const next = [...prev];
  next[idx] = updated;
  db.inventoryCheckReports = next;
  saveLocalDb(db);
  return updated;
}

export async function deleteInventoryCheckReport(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase
        .from('inventory_check_reports')
        .delete()
        .eq('id', id);
      if (!error) return true;
      console.error('Supabase deleteInventoryCheckReport error:', error.message);
      return false;
    }
  }

  const db = ensureLocalDb();
  const prev = db.inventoryCheckReports ?? [];
  const next = prev.filter((r) => r.id !== id);
  if (next.length === prev.length) return false;
  db.inventoryCheckReports = next;
  saveLocalDb(db);
  return true;
}

// ============================================================================
// CLEANING TASKS & CHECK REPORTS (Piket & Cek Kebersihan Kantor)
// ============================================================================
function mapSupabaseCleaningTaskRow(row: Record<string, unknown>): CleaningTask {
  return {
    id: String(row.id),
    taskNo: Number(row.task_no ?? 1),
    area: String(row.area ?? ''),
    taskName: String(row.task_name ?? ''),
    frequency: (String(row.frequency ?? 'HARIAN') as CleaningFrequency) || 'HARIAN',
    notes: String(row.notes ?? ''),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

function mapSupabaseCleaningReportRow(row: Record<string, unknown>): CleaningCheckReport {
  return {
    id: String(row.id),
    checkDate: String(row.check_date ?? ''),
    shift: (String(row.shift ?? 'Pagi') as CleaningShift) || 'Pagi',
    officerName: String(row.officer_name ?? ''),
    totalTasks: Number(row.total_tasks ?? 0),
    completedCount: Number(row.completed_count ?? 0),
    issueCount: Number(row.issue_count ?? 0),
    generalNotes: String(row.general_notes ?? ''),
    entries: Array.isArray(row.entries) ? (row.entries as CleaningCheckEntry[]) : [],
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

export async function getCleaningTasks(): Promise<{
  tasks: CleaningTask[];
  needsTableSetup: boolean;
}> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('cleaning_tasks')
        .select('*')
        .order('task_no', { ascending: true })
        .order('created_at', { ascending: true });

      if (error) {
        console.warn('Supabase getCleaningTasks fallback:', error.message);
        return { tasks: SEED_CLEANING_TASKS, needsTableSetup: true };
      }

      if (data && data.length > 0) {
        return { tasks: data.map(mapSupabaseCleaningTaskRow), needsTableSetup: false };
      }

      const seedRows = SEED_CLEANING_TASKS.map((t) => ({
        task_no: t.taskNo,
        area: t.area,
        task_name: t.taskName,
        frequency: t.frequency,
        notes: t.notes,
      }));
      const { data: inserted, error: seedErr } = await supabase
        .from('cleaning_tasks')
        .insert(seedRows)
        .select('*');

      if (!seedErr && inserted) {
        const mapped = inserted.map(mapSupabaseCleaningTaskRow).sort((a, b) => a.taskNo - b.taskNo);
        return { tasks: mapped, needsTableSetup: false };
      }
      console.warn('Supabase seed cleaning_tasks error:', seedErr?.message);
      return { tasks: SEED_CLEANING_TASKS, needsTableSetup: true };
    }
  }

  const db = ensureLocalDb();
  const list = [...(db.cleaningTasks ?? SEED_CLEANING_TASKS)].sort((a, b) => a.taskNo - b.taskNo);
  return { tasks: list, needsTableSetup: false };
}

export async function getPublicCleaningTasks(): Promise<CleaningTask[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('cleaning_tasks')
        .select('*')
        .order('task_no', { ascending: true })
        .order('created_at', { ascending: true });

      if (!error && data && data.length > 0) {
        return data.map(mapSupabaseCleaningTaskRow);
      }
      return SEED_CLEANING_TASKS;
    }
  }

  const db = ensureLocalDb();
  return [...(db.cleaningTasks ?? SEED_CLEANING_TASKS)].sort((a, b) => a.taskNo - b.taskNo);
}

export async function createCleaningTask(input: {
  area: string;
  taskName: string;
  frequency: CleaningFrequency;
  notes: string;
}): Promise<CleaningTask | null> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data: maxRow } = await supabase
        .from('cleaning_tasks')
        .select('task_no')
        .order('task_no', { ascending: false })
        .limit(1)
        .maybeSingle();

      const nextNo = Number(maxRow?.task_no ?? 0) + 1;
      const { data, error } = await supabase
        .from('cleaning_tasks')
        .insert({
          task_no: nextNo,
          area: input.area.toUpperCase(),
          task_name: input.taskName,
          frequency: input.frequency,
          notes: input.notes,
        })
        .select('*')
        .single();

      if (!error && data) {
        return mapSupabaseCleaningTaskRow(data);
      }
      console.error('Supabase createCleaningTask error:', error?.message);
      return null;
    }
  }

  const db = ensureLocalDb();
  const current = db.cleaningTasks ?? [...SEED_CLEANING_TASKS];
  const maxNo = current.reduce((max, t) => Math.max(max, t.taskNo), 0);
  const created: CleaningTask = {
    id: `cln-${Date.now()}`,
    taskNo: maxNo + 1,
    area: input.area.toUpperCase(),
    taskName: input.taskName,
    frequency: input.frequency,
    notes: input.notes,
    createdAt: now,
    updatedAt: now,
  };
  db.cleaningTasks = [...current, created];
  saveLocalDb(db);
  return created;
}

export async function updateCleaningTask(
  id: string,
  patch: Partial<{
    area: string;
    taskName: string;
    frequency: CleaningFrequency;
    notes: string;
  }>
): Promise<CleaningTask | null> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const payload: Record<string, unknown> = { updated_at: now };
      if (patch.area !== undefined) payload.area = patch.area.toUpperCase();
      if (patch.taskName !== undefined) payload.task_name = patch.taskName;
      if (patch.frequency !== undefined) payload.frequency = patch.frequency;
      if (patch.notes !== undefined) payload.notes = patch.notes;

      const { data, error } = await supabase
        .from('cleaning_tasks')
        .update(payload)
        .eq('id', id)
        .select('*')
        .single();

      if (!error && data) {
        return mapSupabaseCleaningTaskRow(data);
      }
      console.error('Supabase updateCleaningTask error:', error?.message);
      return null;
    }
  }

  const db = ensureLocalDb();
  const current = db.cleaningTasks ?? [...SEED_CLEANING_TASKS];
  const idx = current.findIndex((t) => t.id === id);
  if (idx === -1) return null;

  const existing = current[idx];
  const updated: CleaningTask = {
    ...existing,
    area: patch.area !== undefined ? patch.area.toUpperCase() : existing.area,
    taskName: patch.taskName ?? existing.taskName,
    frequency: patch.frequency ?? existing.frequency,
    notes: patch.notes ?? existing.notes,
    updatedAt: now,
  };
  current[idx] = updated;
  db.cleaningTasks = current;
  saveLocalDb(db);
  return updated;
}

export async function deleteCleaningTask(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.from('cleaning_tasks').delete().eq('id', id);
      if (!error) return true;
      console.error('Supabase deleteCleaningTask error:', error?.message);
      return false;
    }
  }

  const db = ensureLocalDb();
  const current = db.cleaningTasks ?? [...SEED_CLEANING_TASKS];
  const next = current.filter((t) => t.id !== id);
  if (next.length === current.length) return false;
  db.cleaningTasks = next;
  saveLocalDb(db);
  return true;
}

export async function getCleaningCheckReports(): Promise<CleaningCheckReport[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('cleaning_check_reports')
        .select('*')
        .order('check_date', { ascending: false })
        .order('created_at', { ascending: false });

      if (!error && data) {
        return data.map(mapSupabaseCleaningReportRow);
      }
      console.warn('Supabase getCleaningCheckReports fallback:', error?.message);
      return [];
    }
  }

  const db = ensureLocalDb();
  return [...(db.cleaningCheckReports ?? [])].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
}

export async function createCleaningCheckReport(input: {
  checkDate: string;
  shift: CleaningShift;
  officerName: string;
  generalNotes: string;
  entries: CleaningCheckEntry[];
}): Promise<CleaningCheckReport | null> {
  const now = new Date().toISOString();
  const totalTasks = input.entries.length;
  const completedCount = input.entries.filter(
    (e) => e.checked && e.status === 'BERSIH'
  ).length;
  const issueCount = totalTasks - completedCount;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('cleaning_check_reports')
        .insert({
          check_date: input.checkDate,
          shift: input.shift,
          officer_name: input.officerName,
          total_tasks: totalTasks,
          completed_count: completedCount,
          issue_count: issueCount,
          general_notes: input.generalNotes,
          entries: input.entries,
        })
        .select('*')
        .single();

      if (error || !data) {
        console.error('Supabase createCleaningCheckReport error:', error?.message);
        return null;
      }

      return mapSupabaseCleaningReportRow(data);
    }
  }

  const db = ensureLocalDb();
  const report: CleaningCheckReport = {
    id: `clnchk-${Date.now()}`,
    checkDate: input.checkDate,
    shift: input.shift,
    officerName: input.officerName,
    totalTasks,
    completedCount,
    issueCount,
    generalNotes: input.generalNotes,
    entries: input.entries,
    createdAt: now,
  };
  db.cleaningCheckReports = [report, ...(db.cleaningCheckReports ?? [])];
  saveLocalDb(db);
  return report;
}

export async function updateCleaningCheckReport(
  id: string,
  input: {
    checkDate: string;
    shift: CleaningShift;
    officerName: string;
    generalNotes: string;
    entries: CleaningCheckEntry[];
  }
): Promise<CleaningCheckReport | null> {
  const totalTasks = input.entries.length;
  const completedCount = input.entries.filter(
    (e) => e.checked && e.status === 'BERSIH'
  ).length;
  const issueCount = totalTasks - completedCount;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('cleaning_check_reports')
        .update({
          check_date: input.checkDate,
          shift: input.shift,
          officer_name: input.officerName,
          total_tasks: totalTasks,
          completed_count: completedCount,
          issue_count: issueCount,
          general_notes: input.generalNotes,
          entries: input.entries,
        })
        .eq('id', id)
        .select('*')
        .single();

      if (error || !data) {
        console.error('Supabase updateCleaningCheckReport error:', error?.message);
        return null;
      }

      return mapSupabaseCleaningReportRow(data);
    }
  }

  const db = ensureLocalDb();
  const prev = db.cleaningCheckReports ?? [];
  const idx = prev.findIndex((r) => r.id === id);
  if (idx === -1) return null;

  const updated: CleaningCheckReport = {
    ...prev[idx],
    checkDate: input.checkDate,
    shift: input.shift,
    officerName: input.officerName,
    totalTasks,
    completedCount,
    issueCount,
    generalNotes: input.generalNotes,
    entries: input.entries,
  };
  const next = [...prev];
  next[idx] = updated;
  db.cleaningCheckReports = next;
  saveLocalDb(db);
  return updated;
}

export async function deleteCleaningCheckReport(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase
        .from('cleaning_check_reports')
        .delete()
        .eq('id', id);
      if (!error) return true;
      console.error('Supabase deleteCleaningCheckReport error:', error?.message);
      return false;
    }
  }

  const db = ensureLocalDb();
  const prev = db.cleaningCheckReports ?? [];
  const next = prev.filter((r) => r.id !== id);
  if (next.length === prev.length) return false;
  db.cleaningCheckReports = next;
  saveLocalDb(db);
  return true;
}

// ============================================================================
// DIGITAL SIGNAGE (DISPLAY TV LOBI)
// ============================================================================
function mapSupabaseSignageItemRow(row: Record<string, unknown>): SignageItem {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    subtitle: String(row.subtitle ?? ''),
    badgeText: String(row.badge_text ?? ''),
    type: (String(row.type ?? 'video') as SignageMediaType) || 'video',
    mediaUrl: String(row.media_url ?? ''),
    durationSeconds: Number(row.duration_seconds ?? 10),
    orderIndex: Number(row.order_index ?? 0),
    isActive: Boolean(row.is_active ?? true),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

function mapSupabaseSignageSettingsRow(row: Record<string, unknown>): SignageSettings {
  return {
    id: Number(row.id ?? 1),
    runningText: String(row.running_text ?? ''),
    showPiketWidget: Boolean(row.show_piket_widget ?? true),
    showHeaderBar: row.show_header_bar !== undefined ? Boolean(row.show_header_bar) : true,
    showNewsSidebar: row.show_news_sidebar !== undefined ? Boolean(row.show_news_sidebar) : true,
    activeItemId: row.active_item_id ? String(row.active_item_id) : null,
    commandAction: (String(row.command_action ?? 'none') as SignageRemoteAction) || 'none',
    commandSeq: Number(row.command_seq ?? 0),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

function getTodayWitDateString(): string {
  // Papua Barat Daya menggunakan WIT (Asia/Jayapura, UTC+9)
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jayapura',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}

export async function getSignageItems(): Promise<SignageItem[]> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('signage_items')
        .select('*')
        .order('order_index', { ascending: true })
        .order('created_at', { ascending: true });

      if (error) {
        console.warn('Supabase getSignageItems fallback:', error.message);
        return SEED_SIGNAGE_ITEMS;
      }

      if (data && data.length > 0) {
        return data.map(mapSupabaseSignageItemRow);
      }

      // Auto-seed 5 profil kantor & senator jika tabel masih kosong
      const seedRows = SEED_SIGNAGE_ITEMS.map((item) => ({
        title: item.title,
        type: item.type,
        media_url: item.mediaUrl,
        duration_seconds: item.durationSeconds,
        order_index: item.orderIndex,
        is_active: item.isActive,
      }));
      const { data: inserted, error: seedErr } = await supabase
        .from('signage_items')
        .insert(seedRows)
        .select('*');

      if (!seedErr && inserted) {
        return inserted
          .map(mapSupabaseSignageItemRow)
          .sort((a, b) => a.orderIndex - b.orderIndex);
      }
      return SEED_SIGNAGE_ITEMS;
    }
  }

  const db = ensureLocalDb();
  return [...(db.signageItems ?? SEED_SIGNAGE_ITEMS)].sort(
    (a, b) => a.orderIndex - b.orderIndex
  );
}

export async function getSignageSettings(): Promise<SignageSettings> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('signage_settings')
        .select('*')
        .eq('id', 1)
        .maybeSingle();

      if (!error && data) {
        return mapSupabaseSignageSettingsRow(data);
      }
      return DEFAULT_SIGNAGE_SETTINGS;
    }
  }

  const db = ensureLocalDb();
  return db.signageSettings ?? DEFAULT_SIGNAGE_SETTINGS;
}

export async function getPublicSignageData(): Promise<SignagePublicPayload> {
  const serverDate = getTodayWitDateString();
  const [allItems, settings, allCleaningReports, publishedPosts] = await Promise.all([
    getSignageItems(),
    getSignageSettings(),
    getCleaningCheckReports(),
    getPosts({ includeDrafts: false }),
  ]);

  const activeItems = allItems
    .filter((i) => i.isActive)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const todayReports = allCleaningReports.filter((r) => r.checkDate === serverDate);
  const todayPiket: SignagePiketOfficer[] = todayReports.map((r) => ({
    officerName: r.officerName,
    shift: r.shift,
    checkDate: r.checkDate,
    completedCount: r.completedCount,
    totalTasks: r.totalTasks,
  }));

  const latestPosts: SignageNewsSummary[] = publishedPosts.slice(0, 4).map((p) => ({
    id: p.id,
    title: p.title,
    category: p.category,
    excerpt: p.excerpt,
    thumbnailUrl: p.thumbnailUrl,
    publishedAt: p.publishedAt,
  }));

  return {
    items: activeItems,
    settings,
    todayPiket,
    latestPosts,
    serverDate,
  };
}

export async function createSignageItem(input: {
  title: string;
  subtitle?: string;
  badgeText?: string;
  type: SignageMediaType;
  mediaUrl: string;
  durationSeconds: number;
  isActive: boolean;
}): Promise<SignageItem | null> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data: maxRow } = await supabase
        .from('signage_items')
        .select('order_index')
        .order('order_index', { ascending: false })
        .limit(1)
        .maybeSingle();

      const nextOrder = maxRow ? Number(maxRow.order_index) + 1 : 0;
      const { data, error } = await supabase
        .from('signage_items')
        .insert({
          title: input.title,
          subtitle: input.subtitle ?? '',
          badge_text: input.badgeText ?? '',
          type: input.type,
          media_url: input.mediaUrl,
          duration_seconds: input.durationSeconds,
          order_index: nextOrder,
          is_active: input.isActive,
        })
        .select('*')
        .single();

      if (!error && data) {
        return mapSupabaseSignageItemRow(data);
      }
      console.error('Supabase createSignageItem error:', error?.message);
      return null;
    }
  }

  const db = ensureLocalDb();
  const current = db.signageItems ?? [...SEED_SIGNAGE_ITEMS];
  const maxOrder = current.reduce((m, i) => Math.max(m, i.orderIndex), -1);
  const created: SignageItem = {
    id: `sig-${Date.now()}`,
    title: input.title,
    subtitle: input.subtitle ?? '',
    badgeText: input.badgeText ?? '',
    type: input.type,
    mediaUrl: input.mediaUrl,
    durationSeconds: input.durationSeconds,
    orderIndex: maxOrder + 1,
    isActive: input.isActive,
    createdAt: now,
    updatedAt: now,
  };
  db.signageItems = [...current, created];
  saveLocalDb(db);
  return created;
}

export async function updateSignageItem(
  id: string,
  patch: Partial<{
    title: string;
    subtitle: string;
    badgeText: string;
    type: SignageMediaType;
    mediaUrl: string;
    durationSeconds: number;
    orderIndex: number;
    isActive: boolean;
  }>
): Promise<SignageItem | null> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const payload: Record<string, unknown> = { updated_at: now };
      if (patch.title !== undefined) payload.title = patch.title;
      if (patch.subtitle !== undefined) payload.subtitle = patch.subtitle;
      if (patch.badgeText !== undefined) payload.badge_text = patch.badgeText;
      if (patch.type !== undefined) payload.type = patch.type;
      if (patch.mediaUrl !== undefined) payload.media_url = patch.mediaUrl;
      if (patch.durationSeconds !== undefined) payload.duration_seconds = patch.durationSeconds;
      if (patch.orderIndex !== undefined) payload.order_index = patch.orderIndex;
      if (patch.isActive !== undefined) payload.is_active = patch.isActive;

      const { data, error } = await supabase
        .from('signage_items')
        .update(payload)
        .eq('id', id)
        .select('*')
        .single();

      if (!error && data) {
        return mapSupabaseSignageItemRow(data);
      }
      console.error('Supabase updateSignageItem error:', error?.message);
      return null;
    }
  }

  const db = ensureLocalDb();
  const current = db.signageItems ?? [...SEED_SIGNAGE_ITEMS];
  const idx = current.findIndex((i) => i.id === id);
  if (idx === -1) return null;

  const updated: SignageItem = {
    ...current[idx],
    ...patch,
    updatedAt: now,
  };
  current[idx] = updated;
  db.signageItems = current;
  saveLocalDb(db);
  return updated;
}

export async function deleteSignageItem(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.from('signage_items').delete().eq('id', id);
      if (!error) return true;
      console.error('Supabase deleteSignageItem error:', error?.message);
      return false;
    }
  }

  const db = ensureLocalDb();
  const current = db.signageItems ?? [...SEED_SIGNAGE_ITEMS];
  const next = current.filter((i) => i.id !== id);
  if (next.length === current.length) return false;
  db.signageItems = next;
  saveLocalDb(db);
  return true;
}

export async function reorderSignageItems(orderedIds: string[]): Promise<boolean> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const results = await Promise.all(
        orderedIds.map((id, index) =>
          supabase
            .from('signage_items')
            .update({ order_index: index, updated_at: now })
            .eq('id', id)
        )
      );
      return results.every((r) => !r.error);
    }
  }

  const db = ensureLocalDb();
  const current = db.signageItems ?? [...SEED_SIGNAGE_ITEMS];
  const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
  db.signageItems = current
    .map((item) => ({
      ...item,
      orderIndex: orderMap.has(item.id) ? orderMap.get(item.id)! : item.orderIndex,
      updatedAt: now,
    }))
    .sort((a, b) => a.orderIndex - b.orderIndex);
  saveLocalDb(db);
  return true;
}

export async function updateSignageSettings(input: {
  runningText: string;
  showPiketWidget: boolean;
  showHeaderBar?: boolean;
  showNewsSidebar?: boolean;
}): Promise<SignageSettings | null> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const payload: Record<string, unknown> = {
        id: 1,
        running_text: input.runningText,
        show_piket_widget: input.showPiketWidget,
        updated_at: now,
      };
      if (input.showHeaderBar !== undefined) payload.show_header_bar = input.showHeaderBar;
      if (input.showNewsSidebar !== undefined) payload.show_news_sidebar = input.showNewsSidebar;

      const { data, error } = await supabase
        .from('signage_settings')
        .upsert(payload, { onConflict: 'id' })
        .select('*')
        .single();

      if (!error && data) {
        return mapSupabaseSignageSettingsRow(data);
      }
      console.error('Supabase updateSignageSettings error:', error?.message);
      return null;
    }
  }

  const db = ensureLocalDb();
  const prev = db.signageSettings ?? DEFAULT_SIGNAGE_SETTINGS;
  const updated: SignageSettings = {
    ...prev,
    id: 1,
    runningText: input.runningText,
    showPiketWidget: input.showPiketWidget,
    showHeaderBar: input.showHeaderBar ?? prev.showHeaderBar,
    showNewsSidebar: input.showNewsSidebar ?? prev.showNewsSidebar,
    updatedAt: now,
  };
  db.signageSettings = updated;
  saveLocalDb(db);
  return updated;
}

export async function sendSignageRemoteCommand(input: {
  action: 'play_item' | 'next' | 'reload';
  activeItemId?: string | null;
}): Promise<SignageSettings | null> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const current = await getSignageSettings();
      const nextSeq = (current.commandSeq || 0) + 1;
      const { data, error } = await supabase
        .from('signage_settings')
        .upsert(
          {
            id: 1,
            running_text: current.runningText,
            show_piket_widget: current.showPiketWidget,
            show_header_bar: current.showHeaderBar,
            show_news_sidebar: current.showNewsSidebar,
            active_item_id: input.activeItemId ?? null,
            command_action: input.action,
            command_seq: nextSeq,
            updated_at: now,
          },
          { onConflict: 'id' }
        )
        .select('*')
        .single();

      if (!error && data) {
        return mapSupabaseSignageSettingsRow(data);
      }
      console.error('Supabase sendSignageRemoteCommand error:', error?.message);
      return null;
    }
  }

  const db = ensureLocalDb();
  const prev = db.signageSettings ?? DEFAULT_SIGNAGE_SETTINGS;
  const updated: SignageSettings = {
    ...prev,
    activeItemId: input.activeItemId ?? null,
    commandAction: input.action,
    commandSeq: (prev.commandSeq || 0) + 1,
    updatedAt: now,
  };
  db.signageSettings = updated;
  saveLocalDb(db);
  return updated;
}


// ============================================================================
// RADAR ISU & ASPIRASI PUBLIK PBD (MEDIA MONITORING & QUICK CLIPPER)
// ============================================================================

function mapSupabaseIssueRadarRow(row: Record<string, unknown>): IssueRadarItem {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    summary: String(row.summary ?? ''),
    sourceName: String(row.source_name ?? 'Media Online'),
    sourceUrl: String(row.source_url ?? ''),
    sourceType: (row.source_type as IssueRadarSourceType) ?? 'berita_rss',
    regency: (row.regency as IssueRadarRegency) ?? 'Tingkat Provinsi PBD',
    committee: (row.committee as IssueRadarCommittee) ?? 'Komite I',
    senatorName: String(row.senator_name ?? ''),
    topicTag: String(row.topic_tag ?? 'Pemerintahan'),
    urgency: (row.urgency as IssueRadarUrgency) ?? 'Sedang',
    status: (row.status as IssueRadarStatus) ?? 'baru',
    staffNotes: String(row.staff_notes ?? ''),
    publishedAt: String(row.published_at ?? row.created_at ?? new Date().toISOString()),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

export async function getIssueRadarItems(): Promise<{
  items: IssueRadarItem[];
  needsTableSetup: boolean;
}> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase
        .from('issue_radar_items')
        .select('*')
        .order('published_at', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(200);

      if (!error && data) {
        return {
          items: data.map((r) => mapSupabaseIssueRadarRow(r as Record<string, unknown>)),
          needsTableSetup: false,
        };
      }
      if (error?.message?.toLowerCase().includes('issue_radar_items')) {
        return { items: [], needsTableSetup: true };
      }
      console.error('Supabase getIssueRadarItems error:', error?.message);
    }
  }

  const db = ensureLocalDb();
  const list = [...(db.issueRadarItems ?? [])].sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );
  return { items: list, needsTableSetup: false };
}

export async function createIssueRadarItemsBulk(
  inputs: Array<{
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
    status?: IssueRadarStatus;
    staffNotes?: string;
    publishedAt?: string;
  }>
): Promise<IssueRadarItem[]> {
  if (inputs.length === 0) return [];
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const rows = inputs.map((item) => ({
        title: item.title,
        summary: item.summary,
        source_name: item.sourceName,
        source_url: item.sourceUrl,
        source_type: item.sourceType,
        regency: item.regency,
        committee: item.committee,
        senator_name: item.senatorName,
        topic_tag: item.topicTag,
        urgency: item.urgency,
        status: item.status ?? 'baru',
        staff_notes: item.staffNotes ?? '',
        published_at: item.publishedAt ?? now,
        created_at: now,
        updated_at: now,
      }));

      const { data, error } = await supabase
        .from('issue_radar_items')
        .insert(rows)
        .select('*');

      if (!error && data) {
        return data.map((r) => mapSupabaseIssueRadarRow(r as Record<string, unknown>));
      }
      console.error('Supabase createIssueRadarItemsBulk error:', error?.message);
      return [];
    }
  }

  const db = ensureLocalDb();
  const created: IssueRadarItem[] = inputs.map((item, idx) => ({
    id: `rad-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    title: item.title,
    summary: item.summary,
    sourceName: item.sourceName,
    sourceUrl: item.sourceUrl,
    sourceType: item.sourceType,
    regency: item.regency,
    committee: item.committee,
    senatorName: item.senatorName,
    topicTag: item.topicTag,
    urgency: item.urgency,
    status: item.status ?? 'baru',
    staffNotes: item.staffNotes ?? '',
    publishedAt: item.publishedAt ?? now,
    createdAt: now,
    updatedAt: now,
  }));
  db.issueRadarItems = [...created, ...(db.issueRadarItems ?? [])];
  saveLocalDb(db);
  return created;
}

export async function updateIssueRadarItem(
  id: string,
  patch: Partial<{
    status: IssueRadarStatus;
    regency: IssueRadarRegency;
    committee: IssueRadarCommittee;
    senatorName: string;
    urgency: IssueRadarUrgency;
    topicTag: string;
    summary: string;
    staffNotes: string;
  }>
): Promise<IssueRadarItem | null> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const payload: Record<string, unknown> = { updated_at: now };
      if (patch.status !== undefined) payload.status = patch.status;
      if (patch.regency !== undefined) payload.regency = patch.regency;
      if (patch.committee !== undefined) payload.committee = patch.committee;
      if (patch.senatorName !== undefined) payload.senator_name = patch.senatorName;
      if (patch.urgency !== undefined) payload.urgency = patch.urgency;
      if (patch.topicTag !== undefined) payload.topic_tag = patch.topicTag;
      if (patch.summary !== undefined) payload.summary = patch.summary;
      if (patch.staffNotes !== undefined) payload.staff_notes = patch.staffNotes;

      const { data, error } = await supabase
        .from('issue_radar_items')
        .update(payload)
        .eq('id', id)
        .select('*')
        .single();

      if (!error && data) {
        return mapSupabaseIssueRadarRow(data as Record<string, unknown>);
      }
      console.error('Supabase updateIssueRadarItem error:', error?.message);
      return null;
    }
  }

  const db = ensureLocalDb();
  const list = db.issueRadarItems ?? [];
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) return null;

  const updated: IssueRadarItem = {
    ...list[idx],
    ...patch,
    updatedAt: now,
  };
  list[idx] = updated;
  db.issueRadarItems = list;
  saveLocalDb(db);
  return updated;
}

export async function deleteIssueRadarItem(id: string): Promise<boolean> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.from('issue_radar_items').delete().eq('id', id);
      if (!error) return true;
      console.error('Supabase deleteIssueRadarItem error:', error?.message);
      return false;
    }
  }

  const db = ensureLocalDb();
  const list = db.issueRadarItems ?? [];
  const next = list.filter((item) => item.id !== id);
  if (next.length === list.length) return false;
  db.issueRadarItems = next;
  saveLocalDb(db);
  return true;
}

export async function deleteIssueRadarItemsBulk(ids: string[]): Promise<number> {
  if (ids.length === 0) return 0;

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.from('issue_radar_items').delete().in('id', ids);
      if (!error) return ids.length;
      console.error('Supabase deleteIssueRadarItemsBulk error:', error?.message);
      return 0;
    }
  }

  const idSet = new Set(ids);
  const db = ensureLocalDb();
  const list = db.issueRadarItems ?? [];
  const next = list.filter((item) => !idSet.has(item.id));
  const removedCount = list.length - next.length;
  db.issueRadarItems = next;
  saveLocalDb(db);
  return removedCount;
}
