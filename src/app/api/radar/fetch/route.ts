import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { createIssueRadarItemsBulk, getIssueRadarItems } from '@/lib/data/store';
import { classifyIssuesBatchWithMeta } from '@/lib/radar/classifier';
import {
  fetchPbdNewsRss,
  normalizeTitleKey,
  type RadarFetchPeriod,
  type RadarFetchPreset,
} from '@/lib/radar/fetcher';

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
    }

    const body = (await request.json().catch(() => ({}))) as {
      preset?: RadarFetchPreset;
      period?: RadarFetchPeriod;
      customQuery?: string;
      limit?: number;
      onlyIssues?: boolean;
    };

    const onlyIssues = body.onlyIssues !== false;

    const rawItems = await fetchPbdNewsRss({
      preset: body.preset ?? 'kendala_pbd',
      period: body.period ?? '14d',
      customQuery: body.customQuery,
      limit: body.limit ?? 24,
    });

    if (rawItems.length === 0) {
      return NextResponse.json({
        data: [],
        fetchedCount: 0,
        insertedCount: 0,
        skippedDuplicates: 0,
        filteredOutCount: 0,
        filteredOutSamples: [],
        message: 'Tidak ada berita baru ditemukan.',
      });
    }

    const { items: existing, needsTableSetup } = await getIssueRadarItems();
    if (needsTableSetup) {
      return NextResponse.json(
        { error: 'Tabel issue_radar_items belum dibuat di Supabase.' },
        { status: 500 }
      );
    }

    const existingUrls = new Set(existing.map((e) => e.sourceUrl).filter(Boolean));
    const existingTitles = new Set(existing.map((e) => normalizeTitleKey(e.title)));

    const freshRaw = rawItems.filter((item) => {
      const titleKey = normalizeTitleKey(item.title);
      return !existingUrls.has(item.sourceUrl) && !existingTitles.has(titleKey);
    });

    const skippedDuplicates = rawItems.length - freshRaw.length;
    if (freshRaw.length === 0) {
      return NextResponse.json({
        data: [],
        fetchedCount: rawItems.length,
        insertedCount: 0,
        skippedDuplicates,
        filteredOutCount: 0,
        filteredOutSamples: [],
        message: 'Semua berita terbaru sudah ada.',
      });
    }

    const { items: classified, engine, model, fallbackReason } =
      await classifyIssuesBatchWithMeta(
        freshRaw.map((item) => ({
          title: item.title,
          snippet: item.snippet,
          sourceName: item.sourceName,
        }))
      );

    const screenedOut: Array<{ title: string; sourceName: string; reason: string; sourceUrl: string }> =
      [];
    const toInsert: Array<{
      title: string;
      summary: string;
      sourceName: string;
      sourceUrl: string;
      sourceType: 'berita_rss';
      regency: (typeof classified)[number]['regency'];
      committee: (typeof classified)[number]['committee'];
      senatorName: string;
      topicTag: string;
      urgency: (typeof classified)[number]['urgency'];
      status: 'baru';
      staffNotes: string;
      publishedAt: string;
    }> = [];

    freshRaw.forEach((raw, idx) => {
      const cls = classified[idx];
      if (onlyIssues && !cls.isIssue) {
        screenedOut.push({
          title: raw.title,
          sourceName: raw.sourceName,
          reason: cls.issueReason,
          sourceUrl: raw.sourceUrl,
        });
        return;
      }

      toInsert.push({
        title: raw.title,
        summary: cls.summary,
        sourceName: raw.sourceName,
        sourceUrl: raw.sourceUrl,
        sourceType: 'berita_rss',
        regency: cls.regency,
        committee: cls.committee,
        senatorName: cls.senatorName,
        topicTag: cls.topicTag,
        urgency: cls.urgency,
        status: 'baru',
        staffNotes: '',
        publishedAt: raw.publishedAt,
      });
    });

    const inserted = toInsert.length > 0 ? await createIssueRadarItemsBulk(toInsert) : [];

    const message =
      inserted.length > 0
        ? `Screening selesai: ${inserted.length} berita masuk.`
        : 'Screening selesai: tidak ada berita aspirasi baru.';

    return NextResponse.json({
      data: inserted,
      fetchedCount: rawItems.length,
      insertedCount: inserted.length,
      skippedDuplicates,
      filteredOutCount: screenedOut.length,
      filteredOutSamples: screenedOut.slice(0, 10),
      aiEngine: engine,
      aiModel: model,
      fallbackReason,
      message,
    });
  } catch (err) {
    console.error('POST /api/radar/fetch error:', err);
    return NextResponse.json(
      { error: 'Gagal menarik berita RSS daerah. Periksa koneksi internet server.' },
      { status: 500 }
    );
  }
}
