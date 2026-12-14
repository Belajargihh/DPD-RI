import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { reorderSignageItems } from '@/lib/data/store';
import { signageReorderSchema } from '@/lib/validation';

export async function POST(request: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = signageReorderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Daftar urutan tidak valid.' },
        { status: 400 }
      );
    }

    const ok = await reorderSignageItems(parsed.data.orderedIds);
    if (!ok) {
      return NextResponse.json({ error: 'Gagal menyimpan urutan playlist.' }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Gagal memproses urutan playlist.' }, { status: 500 });
  }
}
