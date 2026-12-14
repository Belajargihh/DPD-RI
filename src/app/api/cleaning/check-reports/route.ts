import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { createCleaningCheckReport, getCleaningCheckReports } from '@/lib/data/store';
import { cleaningCheckReportSchema } from '@/lib/validation';
import type { CleaningCheckEntry, CleaningShift } from '@/types/portal';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
  }
  const reports = await getCleaningCheckReports();
  return NextResponse.json({ data: reports });
}

// POST publik: petugas piket mengirim laporan cek kebersihan dari /cek-kebersihan
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = cleaningCheckReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Data laporan piket tidak valid.' },
        { status: 400 }
      );
    }

    const created = await createCleaningCheckReport({
      checkDate: parsed.data.checkDate,
      shift: parsed.data.shift as CleaningShift,
      officerName: parsed.data.officerName,
      generalNotes: parsed.data.generalNotes,
      entries: parsed.data.entries as CleaningCheckEntry[],
    });

    if (!created) {
      return NextResponse.json(
        {
          error:
            'Gagal menyimpan laporan kebersihan. Pastikan tabel cleaning_check_reports sudah dibuat di Supabase.',
        },
        { status: 500 }
      );
    }

    return NextResponse.json({ data: created }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Gagal memproses laporan kebersihan.' }, { status: 500 });
  }
}
