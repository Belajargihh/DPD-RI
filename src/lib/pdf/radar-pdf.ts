import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { IssueRadarItem, IssueRadarStatus } from '@/types/portal';

const STATUS_LABELS: Record<IssueRadarStatus, string> = {
  baru: 'Perlu Ditinjau',
  aspirasi: 'Bahan Aspirasi',
  ditindaklanjuti: 'Diteruskan',
  diabaikan: 'Diabaikan',
};

function formatDateId(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function exportRadarPdf(items: IssueRadarItem[], filterLabel = 'Semua Isu') {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const todayStr = new Date().toISOString().slice(0, 10);

  // Header Lembaga
  doc.setFillColor(9, 38, 48);
  doc.rect(0, 0, 297, 24, 'F');
  doc.setFillColor(196, 146, 69);
  doc.rect(0, 24, 297, 1.5, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('REKAP RADAR ISU & ASPIRASI PUBLIK DAERAH', 14, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(230, 202, 168);
  doc.text('Kantor Perwakilan DPD RI Provinsi Papua Barat Daya (Kota Sorong)', 14, 18);

  doc.setTextColor(65, 90, 99);
  doc.setFontSize(8.5);
  const aspirasiCount = items.filter(
    (i) => i.status === 'aspirasi' || i.status === 'ditindaklanjuti'
  ).length;
  const highUrgencyCount = items.filter((i) => i.urgency === 'Tinggi').length;
  doc.text(
    `Cakupan: ${filterLabel}  |  Total: ${items.length} isu  |  Bahan Aspirasi/Diteruskan: ${aspirasiCount}  |  Urgensi Tinggi: ${highUrgencyCount}  |  Tanggal Cetak: ${formatDateId(new Date().toISOString())}`,
    14,
    32
  );

  autoTable(doc, {
    startY: 36,
    head: [
      [
        'No',
        'Tanggal',
        'Sumber',
        'Judul Isu & Ringkasan',
        'Wilayah',
        'Komite & Senator',
        'Urgensi',
        'Status',
      ],
    ],
    body: items.map((item, idx) => [
      String(idx + 1),
      formatDateId(item.publishedAt),
      item.sourceName,
      `${item.title}\n${item.summary}${item.staffNotes ? `\nCatatan: ${item.staffNotes}` : ''}`,
      item.regency,
      `${item.committee}\n${item.senatorName}`,
      item.urgency,
      STATUS_LABELS[item.status],
    ]),
    theme: 'grid',
    styles: {
      fontSize: 7.5,
      cellPadding: 2.5,
      textColor: [14, 34, 41],
      lineColor: [212, 225, 229],
      lineWidth: 0.2,
      valign: 'top',
    },
    headStyles: {
      fillColor: [15, 61, 76],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
    },
    columnStyles: {
      0: { cellWidth: 9, halign: 'center' },
      1: { cellWidth: 22 },
      2: { cellWidth: 30 },
      3: { cellWidth: 105 },
      4: { cellWidth: 30 },
      5: { cellWidth: 38 },
      6: { cellWidth: 17, halign: 'center' },
      7: { cellWidth: 24, halign: 'center' },
    },
    margin: { left: 14, right: 14 },
  });

  doc.save(`Radar-Isu-Aspirasi-DPD-PBD-${todayStr}.pdf`);
}
