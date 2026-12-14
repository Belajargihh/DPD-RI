import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { deleteCleaningTask, updateCleaningTask } from '@/lib/data/store';
import { cleaningTaskSchema } from '@/lib/validation';
import type { CleaningFrequency } from '@/types/portal';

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
    const parsed = cleaningTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Data tugas kebersihan tidak valid.' },
        { status: 400 }
      );
    }

    const updated = await updateCleaningTask(id, {
      area: parsed.data.area,
      taskName: parsed.data.taskName,
      frequency: parsed.data.frequency as CleaningFrequency,
      notes: parsed.data.notes,
    });

    if (!updated) {
      return NextResponse.json({ error: 'Tugas kebersihan tidak ditemukan.' }, { status: 404 });
    }

    return NextResponse.json({ data: updated });
  } catch {
    return NextResponse.json({ error: 'Gagal memperbarui tugas kebersihan.' }, { status: 500 });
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
  const ok = await deleteCleaningTask(id);
  if (!ok) {
    return NextResponse.json({ error: 'Tugas kebersihan tidak ditemukan.' }, { status: 404 });
  }
  return NextResponse.json({ success: true });
}
