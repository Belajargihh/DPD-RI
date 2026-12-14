import { NextResponse } from 'next/server';
import { getPublicSignageData } from '@/lib/data/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const data = await getPublicSignageData();
    return NextResponse.json({ data }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    return NextResponse.json({ error: 'Gagal memuat data display TV.' }, { status: 500 });
  }
}
