import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { createCleaningTask, getCleaningTasks } from '@/lib/data/store';
import { cleaningTaskSchema } from '@/lib/validation';
import type { CleaningFrequency } from '@/types/portal';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
  }

  const { tasks, needsTableSetup } = await getCleaningTasks();
  return NextResponse.json({ data: tasks, needsTableSetup });
}

export async function POST(request: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = cleaningTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Data tugas kebersihan tidak valid.' },
        { status: 400 }
      );
    }

    const created = await createCleaningTask({
      area: parsed.data.area,
      taskName: parsed.data.taskName,
      frequency: parsed.data.frequency as CleaningFrequency,
      notes: parsed.data.notes,
    });

    if (!created) {
      return NextResponse.json(
        { error: 'Gagal menyimpan tugas kebersihan. Pastikan tabel cleaning_tasks sudah dibuat.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ data: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Gagal memproses permintaan.' }, { status: 500 });
  }
}
