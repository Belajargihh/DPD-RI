import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdminAuthenticated } from '@/lib/auth';
import { deleteIssueRadarItem, updateIssueRadarItem } from '@/lib/data/store';
import { COMMITTEE_TO_SENATOR } from '@/lib/radar/classifier';
import type {
  IssueRadarCommittee,
  IssueRadarRegency,
  IssueRadarStatus,
  IssueRadarUrgency,
} from '@/types/portal';

const patchSchema = z.object({
  status: z.enum(['baru', 'aspirasi', 'ditindaklanjuti', 'diabaikan']).optional(),
  regency: z.string().optional(),
  committee: z.enum(['Komite I', 'Komite II', 'Komite III', 'Komite IV']).optional(),
  urgency: z.enum(['Tinggi', 'Sedang', 'Rendah']).optional(),
  topicTag: z.string().trim().max(60).optional(),
  summary: z.string().trim().max(1000).optional(),
  staffNotes: z.string().trim().max(600).optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Data pembaruan tidak valid.' }, { status: 400 });
    }

    const d = parsed.data;
    const updated = await updateIssueRadarItem(id, {
      status: d.status as IssueRadarStatus | undefined,
      regency: d.regency as IssueRadarRegency | undefined,
      committee: d.committee as IssueRadarCommittee | undefined,
      senatorName: d.committee ? COMMITTEE_TO_SENATOR[d.committee] : undefined,
      urgency: d.urgency as IssueRadarUrgency | undefined,
      topicTag: d.topicTag,
      summary: d.summary,
      staffNotes: d.staffNotes,
    });

    if (!updated) {
      return NextResponse.json({ error: 'Item radar isu tidak ditemukan.' }, { status: 404 });
    }

    return NextResponse.json({ data: updated });
  } catch {
    return NextResponse.json({ error: 'Gagal memperbarui item radar isu.' }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
  }

  const { id } = await params;
  const ok = await deleteIssueRadarItem(id);
  if (!ok) {
    return NextResponse.json({ error: 'Item radar isu tidak ditemukan.' }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
