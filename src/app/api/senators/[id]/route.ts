import { NextRequest, NextResponse } from 'next/server';
import { updateSenator } from '@/lib/data/store';
import { senatorUpdateSchema } from '@/lib/validation';
import { isAdminAuthenticated } from '@/lib/auth';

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
    const parsed = senatorUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Data senator tidak valid.' }, { status: 400 });
    }

    const updated = await updateSenator(id, parsed.data);
    if (!updated) {
      return NextResponse.json({ error: 'Senator tidak ditemukan.' }, { status: 404 });
    }
    return NextResponse.json({ data: updated });
  } catch {
    return NextResponse.json({ error: 'Gagal memperbarui profil senator.' }, { status: 500 });
  }
}
