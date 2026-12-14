import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { createSignageItem, getSignageItems } from '@/lib/data/store';
import { signageItemSchema } from '@/lib/validation';
import type { SignageMediaType } from '@/types/portal';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
  }
  const items = await getSignageItems();
  return NextResponse.json({ data: items });
}

export async function POST(request: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = signageItemSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Data konten signage tidak valid.' },
        { status: 400 }
      );
    }

    const requiresMediaUrl =
      parsed.data.type === 'video' ||
      parsed.data.type === 'image' ||
      parsed.data.type === 'embed';
    if (requiresMediaUrl && !parsed.data.mediaUrl.trim()) {
      return NextResponse.json(
        { error: 'URL atau file media wajib diisi.' },
        { status: 400 }
      );
    }

    const created = await createSignageItem({
      title: parsed.data.title,
      subtitle: parsed.data.subtitle,
      badgeText: parsed.data.badgeText,
      type: parsed.data.type as SignageMediaType,
      mediaUrl: parsed.data.mediaUrl,
      durationSeconds: parsed.data.durationSeconds,
      isActive: parsed.data.isActive,
    });

    if (!created) {
      return NextResponse.json(
        { error: 'Gagal menyimpan konten signage.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ data: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Gagal memproses permintaan.' }, { status: 500 });
  }
}
