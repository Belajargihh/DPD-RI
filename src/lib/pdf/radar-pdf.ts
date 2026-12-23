import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { IssueRadarCommittee, IssueRadarItem, IssueRadarStatus } from '@/types/portal';
import { groupItemsByCommittee } from '@/lib/radar/recap';

const STATUS_LABELS: Record<IssueRadarStatus, string> = {
  baru: 'Perlu Ditinjau',
  aspirasi: 'Bahan Aspirasi',
  ditindaklanjuti: 'Diteruskan',
  diabaikan: 'Diabaikan',
};

export interface RadarExportOptions {
  filterLabel?: string;
  periodLabel?: string;
  committeeOnly?: IssueRadarCommittee;
}

function formatDateId(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatReadableUrl(rawUrl: string): string {
  if (!rawUrl) return '-';
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, '');
    if (rawUrl.length <= 48) return rawUrl.replace(/^https?:\/\//, '');
    return `${host}/... (klik tautan)`;
  } catch {
    return rawUrl.length > 48 ? `${rawUrl.slice(0, 45)}...` : rawUrl;
  }
}

export function exportRadarPdf(
  items: IssueRadarItem[],
  optionsOrLabel?: string | RadarExportOptions
) {
  const options: RadarExportOptions =
    typeof optionsOrLabel === 'string'
      ? { filterLabel: optionsOrLabel }
      : (optionsOrLabel ?? {});

  const filterLabel = options.filterLabel || 'Semua Isu Aktif';
  const periodLabel = options.periodLabel || 'Semua Tanggal';
  const committeeOnly = options.committeeOnly;

  const sections = groupItemsByCommittee(items, committeeOnly);
  const totalCount = sections.reduce((sum, s) => sum + s.items.length, 0);
  const highUrgencyCount = sections.reduce((sum, s) => sum + s.highUrgencyCount, 0);
  const curatedCount = sections.reduce((sum, s) => sum + s.curatedCount, 0);

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const todayStr = new Date().toISOString().slice(0, 10);

  // Header Lembaga (Deep Ocean Teal + Senator Gold Rule)
  doc.setFillColor(9, 38, 48);
  doc.rect(0, 0, pageWidth, 25, 'F');
  doc.setFillColor(196, 146, 69);
  doc.rect(0, 25, pageWidth, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  const mainTitle = committeeOnly
    ? `LAPORAN REKAP KENDALA DAERAH: ${committeeOnly.toUpperCase()}`
    : 'LAPORAN REKAP SCREENING BERITA KENDALA DAERAH PER KOMITE';
  doc.text(mainTitle, 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(230, 202, 168);
  doc.text('Kantor Perwakilan DPD RI Provinsi Papua Barat Daya (Kota Sorong)', 14, 18.5);

  doc.setTextColor(65, 90, 99);
  doc.setFontSize(8.5);
  doc.text(
    `Periode: ${periodLabel}  |  Cakupan: ${filterLabel}  |  Total: ${totalCount} temuan  |  Urgensi Tinggi: ${highUrgencyCount}  |  Terkurasi: ${curatedCount}  |  Dicetak: ${formatDateId(new Date().toISOString())}`,
    14,
    33
  );

  let cursorY = 37;

  // Ringkasan Eksekutif per Komite (hanya saat export semua komite)
  if (!committeeOnly) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 61, 76);
    doc.text('RINGKASAN EKSEKUTIF PER KOMITE DPD RI', 14, cursorY + 3);

    autoTable(doc, {
      startY: cursorY + 5.5,
      head: [
        [
          'Komite',
          'Senator Pengampu (PBD)',
          'Jumlah',
          'Urgensi Tinggi',
          'Sorotan Kendala Utama',
        ],
      ],
      body: sections.map((sec) => [
        sec.committee,
        `${sec.senatorName} (${sec.memberCode})`,
        String(sec.items.length),
        String(sec.highUrgencyCount),
        sec.executiveBrief,
      ]),
      theme: 'grid',
      styles: {
        fontSize: 7.8,
        cellPadding: 2.3,
        textColor: [14, 34, 41],
        lineColor: [212, 225, 229],
        lineWidth: 0.2,
        valign: 'middle',
      },
      headStyles: {
        fillColor: [15, 61, 76],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8,
      },
      columnStyles: {
        0: { cellWidth: 24, fontStyle: 'bold' },
        1: { cellWidth: 64 },
        2: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
        3: { cellWidth: 25, halign: 'center' },
        4: { cellWidth: 138 },
      },
      margin: { left: 14, right: 14 },
    });

    const lastAutoTable = (doc as unknown as { lastAutoTable?: { finalY: number } })
      .lastAutoTable;
    cursorY = (lastAutoTable?.finalY ?? cursorY + 32) + 8;
  }

  // Tabel Detail Dikelompokkan per Komite (Lengkap dengan Link Aktif)
  for (const sec of sections) {
    if (cursorY > pageHeight - 42) {
      doc.addPage();
      cursorY = 16;
    }

    // Banner Judul Komite
    doc.setFillColor(234, 244, 246);
    doc.rect(14, cursorY, pageWidth - 28, 12, 'F');
    doc.setFillColor(196, 146, 69);
    doc.rect(14, cursorY, 2.2, 12, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 61, 76);
    doc.text(
      `${sec.committee.toUpperCase()}  (${sec.items.length} Temuan)  |  Senator: ${sec.senatorName} (${sec.memberCode})`,
      19,
      cursorY + 5
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(65, 90, 99);
    doc.text(`Bidang: ${sec.shortScope}`, 19, cursorY + 9.8);

    cursorY += 13.5;

    if (sec.items.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.setTextColor(82, 107, 116);
      doc.text(
        'Belum ada temuan berita kendala pada komite ini untuk periode/filter terpilih.',
        19,
        cursorY + 4
      );
      cursorY += 10;
      continue;
    }

    const rowUrls = sec.items.map((item) => item.sourceUrl || '');

    autoTable(doc, {
      startY: cursorY,
      head: [
        [
          'No',
          'Tanggal',
          'Wilayah PBD',
          'Topik & Kendala / Ringkasan Berita',
          'Urgensi & Status',
          'Sumber & Link Berita (Klik)',
        ],
      ],
      body: sec.items.map((item, idx) => {
        const detailLines = [
          `[${item.topicTag}] ${item.title}`,
          item.summary,
          item.staffNotes ? `Catatan/Tindak Lanjut: ${item.staffNotes}` : '',
        ].filter(Boolean);

        const linkLabel = item.sourceUrl
          ? `${item.sourceName}\nBuka Berita: ${formatReadableUrl(item.sourceUrl)}`
          : `${item.sourceName}\n(Tanpa tautan)`;

        return [
          String(idx + 1),
          formatDateId(item.publishedAt),
          item.regency,
          detailLines.join('\n'),
          `${item.urgency}\n${STATUS_LABELS[item.status]}`,
          linkLabel,
        ];
      }),
      theme: 'grid',
      styles: {
        fontSize: 7.5,
        cellPadding: 2.4,
        textColor: [14, 34, 41],
        lineColor: [212, 225, 229],
        lineWidth: 0.2,
        valign: 'top',
        overflow: 'linebreak',
      },
      headStyles: {
        fillColor: [9, 38, 48],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 7.8,
      },
      columnStyles: {
        0: { cellWidth: 9, halign: 'center' },
        1: { cellWidth: 21 },
        2: { cellWidth: 32 },
        3: { cellWidth: 122 },
        4: { cellWidth: 27, halign: 'center' },
        5: { cellWidth: 58, textColor: [15, 61, 76] },
      },
      didDrawCell: (data) => {
        if (data.section === 'body' && data.column.index === 5) {
          const url = rowUrls[data.row.index];
          if (url && /^https?:\/\//i.test(url)) {
            doc.link(
              data.cell.x + 0.5,
              data.cell.y + 0.5,
              data.cell.width - 1,
              data.cell.height - 1,
              { url }
            );
          }
        }
      },
      margin: { left: 14, right: 14, bottom: 16 },
    });

    const lastAutoTable = (doc as unknown as { lastAutoTable?: { finalY: number } })
      .lastAutoTable;
    cursorY = (lastAutoTable?.finalY ?? cursorY + 25) + 7;
  }

  // Footer nomor halaman di setiap halaman
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(212, 225, 229);
    doc.setLineWidth(0.25);
    doc.line(14, pageHeight - 11, pageWidth - 14, pageHeight - 11);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(82, 107, 116);
    doc.text(
      'Dokumen Internal Screening & Rekap Kendala Daerah | Kantor Perwakilan DPD RI Provinsi Papua Barat Daya',
      14,
      pageHeight - 6.5
    );
    doc.text(`Halaman ${p} dari ${totalPages}`, pageWidth - 14, pageHeight - 6.5, {
      align: 'right',
    });
  }

  const slugSuffix = committeeOnly
    ? committeeOnly.replace(/\s+/g, '-')
    : 'Per-Komite';
  doc.save(`Rekap-Kendala-${slugSuffix}-DPD-PBD-${todayStr}.pdf`);
}
