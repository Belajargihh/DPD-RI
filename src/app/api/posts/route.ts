import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { createPost, getPosts } from '@/lib/data/store';
import { postSchema } from '@/lib/validation';
import { isAdminAuthenticated } from '@/lib/auth';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { PostCategory, PostStatus } from '@/types/portal';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB per foto
const MAX_PHOTOS_PER_POST = 10;

async function uploadNewsPhoto(file: File, index: number): Promise<string> {
  const extFromName = path.extname(file.name).toLowerCase();
  const ext =
    extFromName && ['.jpg', '.jpeg', '.png', '.webp'].includes(extFromName)
      ? extFromName
      : file.type === 'image/png'
      ? '.png'
      : file.type === 'image/webp'
      ? '.webp'
      : '.jpg';

  const safeName = `berita-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const storagePath = `news/${safeName}`;
        const { error } = await supabase.storage
          .from('portal-media')
          .upload(storagePath, buffer, {
            contentType: file.type,
            upsert: false,
          });
        if (!error) {
          const { data: pub } = supabase.storage.from('portal-media').getPublicUrl(storagePath);
          if (pub?.publicUrl) {
            return pub.publicUrl;
          }
        } else {
          console.warn('Supabase portal-media upload fallback to local:', error.message);
        }
      }
    } catch (err) {
      console.warn('Supabase storage upload error, falling back to local:', err);
    }
  }

  const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'news');
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  fs.writeFileSync(path.join(uploadDir, safeName), buffer);
  return `/uploads/news/${safeName}`;
}

export async function GET() {
  const isAdmin = await isAdminAuthenticated();
  const posts = await getPosts({ includeDrafts: isAdmin });
  return NextResponse.json({ data: posts });
}

export async function POST(request: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
    }

    const contentType = request.headers.get('content-type') ?? '';
    let rawPayload: Record<string, unknown>;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const uploadedFiles = formData
        .getAll('photos')
        .filter((item): item is File => item instanceof File && item.size > 0);

      if (uploadedFiles.length > MAX_PHOTOS_PER_POST) {
        return NextResponse.json(
          { error: `Maksimal ${MAX_PHOTOS_PER_POST} foto per berita.` },
          { status: 400 }
        );
      }

      for (const file of uploadedFiles) {
        if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
          return NextResponse.json(
            { error: 'Semua foto harus berformat JPG, PNG, atau WEBP.' },
            { status: 400 }
          );
        }
        if (file.size > MAX_IMAGE_BYTES) {
          return NextResponse.json(
            { error: `Ukuran foto "${file.name}" melebihi batas maksimal 8 MB.` },
            { status: 400 }
          );
        }
      }

      const uploadedUrls: string[] = [];
      for (let i = 0; i < uploadedFiles.length; i += 1) {
        const url = await uploadNewsPhoto(uploadedFiles[i], i + 1);
        uploadedUrls.push(url);
      }

      const fallbackThumb = String(formData.get('thumbnailUrl') ?? '').trim();
      const finalGallery =
        uploadedUrls.length > 0 ? uploadedUrls : fallbackThumb ? [fallbackThumb] : [];
      const finalThumb = finalGallery[0] ?? '';

      rawPayload = {
        title: String(formData.get('title') ?? ''),
        category: String(formData.get('category') ?? ''),
        excerpt: String(formData.get('excerpt') ?? ''),
        content: String(formData.get('content') ?? ''),
        thumbnailUrl: finalThumb,
        galleryUrls: finalGallery,
        senatorId: String(formData.get('senatorId') ?? '') || null,
        status: String(formData.get('status') ?? 'published'),
      };
    } else {
      rawPayload = (await request.json()) as Record<string, unknown>;
    }

    const parsed = postSchema.safeParse(rawPayload);
    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      const firstMessage =
        Object.values(fieldErrors).flat()[0] ?? 'Data berita tidak valid.';
      return NextResponse.json(
        { error: firstMessage, issues: fieldErrors },
        { status: 400 }
      );
    }

    const galleryUrls =
      parsed.data.galleryUrls && parsed.data.galleryUrls.length > 0
        ? parsed.data.galleryUrls
        : [parsed.data.thumbnailUrl];

    const created = await createPost({
      title: parsed.data.title,
      category: parsed.data.category as PostCategory,
      excerpt: parsed.data.excerpt,
      content: parsed.data.content,
      thumbnailUrl: parsed.data.thumbnailUrl,
      galleryUrls,
      senatorId: parsed.data.senatorId ?? null,
      status: parsed.data.status as PostStatus,
    });

    if (!created) {
      return NextResponse.json({ error: 'Gagal menyimpan berita.' }, { status: 500 });
    }

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    console.error('POST /api/posts error:', err);
    return NextResponse.json({ error: 'Gagal menyimpan berita.' }, { status: 500 });
  }
}
