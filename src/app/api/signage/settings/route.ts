import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { getSignageSettings, updateSignageSettings } from '@/lib/data/store';
import { signageSettingsSchema } from '@/lib/validation';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
  }
  const settings = await getSignageSettings();
  return NextResponse.json({ data: settings });
}

export async function PATCH(request: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = signageSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Pengaturan tidak valid.' },
        { status: 400 }
      );
    }

    const updated = await updateSignageSettings({
      runningText: parsed.data.runningText,
      showPiketWidget: parsed.data.showPiketWidget,
      showHeaderBar: parsed.data.showHeaderBar,
      showNewsSidebar: parsed.data.showNewsSidebar,
    });

    if (!updated) {
      return NextResponse.json({ error: 'Gagal menyimpan pengaturan.' }, { status: 500 });
    }

    return NextResponse.json({ data: updated });
  } catch {
    return NextResponse.json({ error: 'Gagal memproses pengaturan.' }, { status: 500 });
  }
}
