import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { deleteSignageItem, updateSignageItem } from '@/lib/data/store';
import { signageItemUpdateSchema } from '@/lib/validation';
import type { SignageMediaType } from '@/types/portal';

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
    const parsed = signageItemUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Data pembaruan tidak valid.' },
        { status: 400 }
      );
    }

    const updated = await updateSignageItem(id, {
      ...parsed.data,
      type: parsed.data.type as SignageMediaType | undefined,
    });

    if (!updated) {
      return NextResponse.json({ error: 'Konten tidak ditemukan.' }, { status: 404 });
    }

    return NextResponse.json({ data: updated });
  } catch {
    return NextResponse.json({ error: 'Gagal memperbarui konten signage.' }, { status: 500 });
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
  const ok = await deleteSignageItem(id);
  if (!ok) {
    return NextResponse.json({ error: 'Konten tidak ditemukan.' }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
