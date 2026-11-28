import { NextRequest, NextResponse } from 'next/server';
import { lookupPublicTicket } from '@/lib/data/store';
import { ticketLookupSchema } from '@/lib/validation';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawCode = searchParams.get('code') ?? '';
  const parsed = ticketLookupSchema.safeParse({ ticketCode: rawCode });

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Format kode tiket tidak valid.' },
      { status: 400 }
    );
  }

  const ticket = await lookupPublicTicket(parsed.data.ticketCode);
  if (!ticket) {
    return NextResponse.json(
      { error: `Tiket ${parsed.data.ticketCode} tidak ditemukan.` },
      { status: 404 }
    );
  }

  return NextResponse.json({ data: ticket });
}
