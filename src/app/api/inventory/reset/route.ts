import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { resetInventoryChecks } from '@/lib/data/store';

export async function POST() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
  }

  const ok = await resetInventoryChecks();
  if (!ok) {
    return NextResponse.json(
      { error: 'Gagal mereset status ceklis inventaris.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ success: true });
}
