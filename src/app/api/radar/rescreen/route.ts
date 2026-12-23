import { NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import {
  deleteIssueRadarItemsBulk,
  getIssueRadarItems,
  updateIssueRadarItem,
} from '@/lib/data/store';
import { classifyIssuesBatchWithMeta } from '@/lib/radar/classifier';
import type { IssueRadarItem } from '@/types/portal';

/**
 * Re-screens all currently stored radar items using the strict PBD Citizen Aspiration filter:
 * - Removes crime blotter, ceremonial, routine political, and non-PBD items.
 * - Updates retained items with sharper aspiration-style summaries and Komite I-IV routing.
 */
export async function POST() {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: 'Tidak memiliki akses.' }, { status: 401 });
    }

    const { items: existing, needsTableSetup } = await getIssueRadarItems();
    if (needsTableSetup) {
      return NextResponse.json(
        { error: 'Tabel issue_radar_items belum dibuat di Supabase.' },
        { status: 500 }
      );
    }

    if (existing.length === 0) {
      return NextResponse.json({
        data: [],
        totalChecked: 0,
        keptCount: 0,
        removedCount: 0,
        removedSamples: [],
        message: 'Belum ada data berita tersimpan untuk disaring ulang.',
      });
    }

    const { items: classified, engine, model, fallbackReason } =
      await classifyIssuesBatchWithMeta(
        existing.map((item) => ({
          title: item.title,
          snippet: item.summary,
          sourceName: item.sourceName,
        }))
      );

    const idsToDelete: string[] = [];
    const removedSamples: Array<{
      title: string;
      sourceName: string;
      reason: string;
      sourceUrl: string;
    }> = [];
    const keptUpdates: Array<{ original: IssueRadarItem; cls: (typeof classified)[number] }> = [];

    existing.forEach((item, idx) => {
      const cls = classified[idx];
      // Preserve manual staff clips/notes; strictly filter RSS scraped news
      if (item.sourceType === 'berita_rss' && !cls.isIssue) {
        idsToDelete.push(item.id);
        removedSamples.push({
          title: item.title,
          sourceName: item.sourceName,
          reason: cls.issueReason,
          sourceUrl: item.sourceUrl,
        });
      } else {
        keptUpdates.push({ original: item, cls });
      }
    });

    if (idsToDelete.length > 0) {
      await deleteIssueRadarItemsBulk(idsToDelete);
    }

    const updatedKept: IssueRadarItem[] = [];
    for (const entry of keptUpdates) {
      const updated = await updateIssueRadarItem(entry.original.id, {
        regency: entry.cls.regency,
        committee: entry.cls.committee,
        senatorName: entry.cls.senatorName,
        topicTag: entry.cls.topicTag,
        urgency: entry.cls.urgency,
        summary: entry.cls.summary,
      });
      updatedKept.push(updated ?? entry.original);
    }

    updatedKept.sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );

    const engineNote = engine === 'gemini' ? `via Gemini (${model})` : 'via aturan lokal';
    const message =
      idsToDelete.length > 0
        ? `Saring ulang selesai ${engineNote}: ${updatedKept.length} berita aspirasi warga PBD dipertahankan, ${idsToDelete.length} berita random/kriminal/seremonial dibersihkan.`
        : `Saring ulang selesai ${engineNote}: seluruh ${updatedKept.length} berita tersimpan sudah sesuai kriteria aspirasi PBD.`;

    return NextResponse.json({
      data: updatedKept,
      totalChecked: existing.length,
      keptCount: updatedKept.length,
      removedCount: idsToDelete.length,
      removedSamples: removedSamples.slice(0, 15),
      aiEngine: engine,
      aiModel: model,
      fallbackReason,
      message,
    });
  } catch (err) {
    console.error('POST /api/radar/rescreen error:', err);
    return NextResponse.json(
      { error: 'Gagal menyaring ulang data tersimpan. Silakan coba lagi.' },
      { status: 500 }
    );
  }
}
