import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { sendSignageRemoteCommand } from '@/lib/data/store';
import { signageCommandSchema } from '@/lib/validation';

export async function POST(request: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = signageCommandSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Perintah remote tidak valid.' },
        { status: 400 }
      );
    }

    const updated = await sendSignageRemoteCommand({
      action: parsed.data.action,
      activeItemId: parsed.data.activeItemId ?? null,
    });

    if (!updated) {
      return NextResponse.json(
        { error: 'Gagal mengirim perintah ke layar TV.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ data: updated });
  } catch {
    return NextResponse.json({ error: 'Gagal memproses perintah remote.' }, { status: 500 });
  }
}
