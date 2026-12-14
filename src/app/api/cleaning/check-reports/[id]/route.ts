import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { deleteCleaningCheckReport, updateCleaningCheckReport } from '@/lib/data/store';
import { cleaningCheckReportUpdateSchema } from '@/lib/validation';
import type { CleaningCheckEntry, CleaningShift } from '@/types/portal';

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
    const parsed = cleaningCheckReportUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Data laporan tidak valid.' },
        { status: 400 }
      );
    }

    const updated = await updateCleaningCheckReport(id, {
      checkDate: parsed.data.checkDate,
      shift: parsed.data.shift as CleaningShift,
      officerName: parsed.data.officerName,
      generalNotes: parsed.data.generalNotes,
      entries: parsed.data.entries as CleaningCheckEntry[],
    });

    if (!updated) {
      return NextResponse.json({ error: 'Laporan kebersihan tidak ditemukan.' }, { status: 404 });
    }

    return NextResponse.json({ data: updated });
  } catch {
    return NextResponse.json({ error: 'Gagal memperbarui laporan kebersihan.' }, { status: 500 });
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
  const ok = await deleteCleaningCheckReport(id);
  if (!ok) {
    return NextResponse.json({ error: 'Laporan kebersihan tidak ditemukan.' }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
