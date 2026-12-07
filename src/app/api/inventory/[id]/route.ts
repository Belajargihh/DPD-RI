import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdminEmail, isAdminAuthenticated } from '@/lib/auth';
import { deleteInventoryItem, updateInventoryItem } from '@/lib/data/store';
import { inventoryItemSchema } from '@/lib/validation';
import type { InventoryCondition } from '@/types/portal';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const adminEmail = await getAuthenticatedAdminEmail();
    if (!adminEmail) {
      return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const parsed = inventoryItemSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Data pembaruan tidak valid.' },
        { status: 400 }
      );
    }

    const updated = await updateInventoryItem(
      id,
      {
        ...parsed.data,
        condition: parsed.data.condition as InventoryCondition | undefined,
      },
      adminEmail
    );

    if (!updated) {
      return NextResponse.json(
        { error: 'Item inventaris tidak ditemukan atau gagal diperbarui.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ data: updated });
  } catch {
    return NextResponse.json({ error: 'Gagal memperbarui item inventaris.' }, { status: 500 });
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
  const ok = await deleteInventoryItem(id);
  if (!ok) {
    return NextResponse.json({ error: 'Item inventaris tidak ditemukan.' }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
