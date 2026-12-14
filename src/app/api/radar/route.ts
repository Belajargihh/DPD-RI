import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { isAdminAuthenticated } from '@/lib/auth';
import { createIssueRadarItemsBulk, getIssueRadarItems } from '@/lib/data/store';
import {
  classifyIssuesBatch,
  COMMITTEE_TO_SENATOR,
  RADAR_COMMITTEES,
  RADAR_REGENCIES,
  RADAR_URGENCIES,
} from '@/lib/radar/classifier';
import type {
  IssueRadarCommittee,
  IssueRadarRegency,
  IssueRadarSourceType,
  IssueRadarStatus,
  IssueRadarUrgency,
} from '@/types/portal';

const createClipSchema = z.object({
  title: z.string().trim().min(5, 'Judul isu minimal 5 karakter.').max(260),
  summary: z.string().trim().max(1000).optional().default(''),
  sourceName: z.string().trim().min(2, 'Nama sumber/platform wajib diisi.').max(120),
  sourceUrl: z.string().trim().max(600).optional().default(''),
  sourceType: z
    .enum(['berita_rss', 'sosmed_clip', 'youtube', 'laporan_staf'])
    .default('sosmed_clip'),
  regency: z.string().optional(),
  committee: z.string().optional(),
  topicTag: z.string().trim().max(60).optional(),
  urgency: z.string().optional(),
  status: z.enum(['baru', 'aspirasi', 'ditindaklanjuti', 'diabaikan']).default('aspirasi'),
  staffNotes: z.string().trim().max(600).optional().default(''),
  autoClassify: z.boolean().optional().default(true),
});

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
  }

  const { items, needsTableSetup } = await getIssueRadarItems();
  return NextResponse.json({ data: items, needsTableSetup });
}

export async function POST(request: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = createClipSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Isian kliping isu tidak valid.' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const [auto] = await classifyIssuesBatch([
      { title: d.title, snippet: d.summary, sourceName: d.sourceName },
    ]);

    const regency: IssueRadarRegency =
      !d.autoClassify && d.regency && RADAR_REGENCIES.includes(d.regency as IssueRadarRegency)
        ? (d.regency as IssueRadarRegency)
        : d.regency && RADAR_REGENCIES.includes(d.regency as IssueRadarRegency)
          ? (d.regency as IssueRadarRegency)
          : auto.regency;

    const committee: IssueRadarCommittee =
      d.committee && RADAR_COMMITTEES.includes(d.committee as IssueRadarCommittee)
        ? (d.committee as IssueRadarCommittee)
        : auto.committee;

    const urgency: IssueRadarUrgency =
      d.urgency && RADAR_URGENCIES.includes(d.urgency as IssueRadarUrgency)
        ? (d.urgency as IssueRadarUrgency)
        : auto.urgency;

    const created = await createIssueRadarItemsBulk([
      {
        title: d.title.replace(/\u2014/g, '-'),
        summary: (d.summary || auto.summary).replace(/\u2014/g, '-'),
        sourceName: d.sourceName,
        sourceUrl: d.sourceUrl,
        sourceType: d.sourceType as IssueRadarSourceType,
        regency,
        committee,
        senatorName: COMMITTEE_TO_SENATOR[committee],
        topicTag: d.topicTag || auto.topicTag,
        urgency,
        status: d.status as IssueRadarStatus,
        staffNotes: d.staffNotes,
      },
    ]);

    if (created.length === 0) {
      return NextResponse.json(
        { error: 'Gagal menyimpan kliping isu. Pastikan tabel issue_radar_items tersedia.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ data: created[0] }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Gagal memproses permintaan.' }, { status: 500 });
  }
}
