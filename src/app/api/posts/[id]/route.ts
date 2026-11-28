import { NextRequest, NextResponse } from 'next/server';
import { deletePost, updatePost } from '@/lib/data/store';
import { postSchema } from '@/lib/validation';
import { isAdminAuthenticated } from '@/lib/auth';
import type { PostCategory, PostStatus } from '@/types/portal';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = postSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Data pembaruan tidak valid.' }, { status: 400 });
    }

    const updated = await updatePost(id, {
      ...parsed.data,
      category: parsed.data.category as PostCategory | undefined,
      status: parsed.data.status as PostStatus | undefined,
    });

    if (!updated) {
      return NextResponse.json({ error: 'Berita tidak ditemukan.' }, { status: 404 });
    }
    return NextResponse.json({ data: updated });
  } catch {
    return NextResponse.json({ error: 'Gagal memperbarui berita.' }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
  }

  const { id } = await context.params;
  const ok = await deletePost(id);
  if (!ok) {
    return NextResponse.json({ error: 'Berita tidak ditemukan.' }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
