import { NextRequest, NextResponse } from 'next/server';
import { updateAspirationStatus } from '@/lib/data/store';
import { updateAspirationStatusSchema } from '@/lib/validation';
import { isAdminAuthenticated } from '@/lib/auth';
import type { AspirationStatus } from '@/types/portal';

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
    const parsed = updateAspirationStatusSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Input pembaruan status tidak valid.' },
        { status: 400 }
      );
    }

    const noteText =
      parsed.data.publicNote && parsed.data.publicNote.trim().length > 0
        ? parsed.data.publicNote.trim()
        : `Status aspirasi diperbarui menjadi ${parsed.data.status}.`;

    const updated = await updateAspirationStatus(
      id,
      parsed.data.status as AspirationStatus,
      noteText
    );

    if (!updated) {
      return NextResponse.json({ error: 'Aspirasi tidak ditemukan.' }, { status: 404 });
    }

    return NextResponse.json({ data: updated });
  } catch {
    return NextResponse.json({ error: 'Gagal memperbarui status.' }, { status: 500 });
  }
}
