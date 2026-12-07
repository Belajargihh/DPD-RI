import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { deleteInventoryCheckReport } from '@/lib/data/store';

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
