import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import {
  createInventoryCheckReport,
  getInventoryCheckReports,
} from '@/lib/data/store';
import { inventoryCheckReportSchema } from '@/lib/validation';
import type { InventoryCheckEntry, InventoryCondition } from '@/types/portal';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
  }

  const reports = await getInventoryCheckReports();
  return NextResponse.json({ data: reports });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = inventoryCheckReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Data laporan cek tidak valid.' },
        { status: 400 }
      );
    }

    const entries: InventoryCheckEntry[] = parsed.data.entries.map((e) => ({
      ...e,
      condition: e.condition as InventoryCondition,
    }));

    const created = await createInventoryCheckReport({
      weekLabel: parsed.data.weekLabel,
      checkDate: parsed.data.checkDate,
      inspectorName: parsed.data.inspectorName,
      locationFilter: parsed.data.locationFilter,
      generalNotes: parsed.data.generalNotes,
      entries,
    });

    if (!created) {
      return NextResponse.json(
        { error: 'Gagal menyimpan laporan pengecekan mingguan.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ data: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Gagal memproses laporan cek.' }, { status: 500 });
  }
}
