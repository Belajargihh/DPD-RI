import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { createIssueRadarItemsBulk, getIssueRadarItems } from '@/lib/data/store';
import { classifyIssuesBatchWithMeta } from '@/lib/radar/classifier';
import {
  fetchPbdNewsRss,
  normalizeTitleKey,
  type RadarFetchPreset,
} from '@/lib/radar/fetcher';

export async function POST(request: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
    }

    const body = (await request.json().catch(() => ({}))) as {
      preset?: RadarFetchPreset;
      customQuery?: string;
      limit?: number;
    };

    const rawItems = await fetchPbdNewsRss({
      preset: body.preset ?? 'semua',
      customQuery: body.customQuery,
      limit: body.limit ?? 18,
    });

    if (rawItems.length === 0) {
      return NextResponse.json({
        data: [],
        fetchedCount: 0,
        insertedCount: 0,
        skippedDuplicates: 0,
        message: 'Tidak ditemukan berita baru dari sumber RSS saat ini.',
      });
    }

    // Deduplicate against existing database entries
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
        message: `Semua ${rawItems.length} berita terbaru sudah ada di Radar Isu.`,
      });
    }

    const { items: classified, engine, model } = await classifyIssuesBatchWithMeta(
      freshRaw.map((item) => ({
        title: item.title,
        snippet: item.snippet,
        sourceName: item.sourceName,
      }))
    );

    const toInsert = freshRaw.map((raw, idx) => {
      const cls = classified[idx];
      return {
        title: raw.title,
        summary: cls.summary,
        sourceName: raw.sourceName,
        sourceUrl: raw.sourceUrl,
        sourceType: 'berita_rss' as const,
        regency: cls.regency,
        committee: cls.committee,
        senatorName: cls.senatorName,
        topicTag: cls.topicTag,
        urgency: cls.urgency,
        status: 'baru' as const,
        staffNotes: '',
        publishedAt: raw.publishedAt,
      };
    });

    const inserted = await createIssueRadarItemsBulk(toInsert);
    const engineNote = engine === 'gemini' ? ` via ${model}` : ' via klasifikasi lokal';

    return NextResponse.json({
      data: inserted,
      fetchedCount: rawItems.length,
      insertedCount: inserted.length,
      skippedDuplicates,
      aiEngine: engine,
      aiModel: model,
      message: `${inserted.length} berita daerah baru berhasil ditarik dan diklasifikasikan${engineNote}${
        skippedDuplicates > 0 ? ` (${skippedDuplicates} duplikat dilewati)` : ''
      }.`,
    });
  } catch (err) {
    console.error('POST /api/radar/fetch error:', err);
    return NextResponse.json(
      { error: 'Gagal menarik berita RSS daerah. Periksa koneksi internet server.' },
      { status: 500 }
    );
  }
}
