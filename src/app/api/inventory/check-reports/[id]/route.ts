import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { deleteInventoryCheckReport, updateInventoryCheckReport } from '@/lib/data/store';
import { inventoryCheckReportUpdateSchema } from '@/lib/validation';
import type { InventoryCheckEntry } from '@/types/portal';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = inventoryCheckReportUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Data laporan tidak valid.' },
        { status: 400 }
      );
    }

    const updated = await updateInventoryCheckReport(id, {
      checkDate: parsed.data.checkDate,
      inspectorName: parsed.data.inspectorName,
      generalNotes: parsed.data.generalNotes,
      entries: parsed.data.entries as InventoryCheckEntry[],
    });

    if (!updated) {
      return NextResponse.json({ error: 'Laporan tidak ditemukan.' }, { status: 404 });
    }
    return NextResponse.json({ data: updated });
  } catch {
    return NextResponse.json({ error: 'Gagal memperbarui laporan cek.' }, { status: 500 });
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
  const ok = await deleteInventoryCheckReport(id);
  if (!ok) {
    return NextResponse.json({ error: 'Laporan tidak ditemukan.' }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
