import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { CleaningCheckReport } from '@/types/portal';
import { formatMonthKeyLabel } from '@/lib/excel/inventory-excel';

function drawCleaningReportSection(doc: jsPDF, report: CleaningCheckReport) {
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(19, 34, 65);
  doc.text('KANTOR PERWAKILAN DPD RI PROVINSI PAPUA BARAT DAYA', pageWidth / 2, 13, {
    align: 'center',
  });

  doc.setFontSize(9.5);
  doc.setTextColor(60, 60, 60);
  doc.text('LAPORAN CEK KEBERSIHAN & PIKET KANTOR', pageWidth / 2, 18.5, {
    align: 'center',
  });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    'Jl. Basuki Rahmat Km. 8, Kota Sorong, Provinsi Papua Barat Daya',
    pageWidth / 2,
    23,
    { align: 'center' }
  );

  doc.setDrawColor(19, 34, 65);
  doc.setLineWidth(0.5);
  doc.line(10, 26, pageWidth - 10, 26);

  const goodCount = report.entries.filter((e) => e.checked && e.status === 'BERSIH').length;
  const problemCount = report.entries.length - goodCount;

  const metaLines = [
    `Tanggal Piket: ${report.checkDate}   |   Shift: ${report.shift}   |   Petugas: ${report.officerName}`,
    `Bersih & Selesai: ${goodCount} tugas   |   Belum / Perlu Perhatian: ${problemCount} tugas   |   Total: ${report.entries.length} tugas`,
  ];
  if (report.generalNotes) {
    metaLines.push(`Catatan Umum: ${report.generalNotes}`);
  }

  let yPos = 31;
  doc.setFontSize(8);
  doc.setTextColor(30, 30, 30);
  for (const line of metaLines) {
    doc.text(line, 10, yPos);
    yPos += 4.2;
  }

  const rows = report.entries.map((e) => [
    e.taskNo,
    e.checked ? 'SUDAH' : 'BELUM',
    e.area,
    e.taskName,
    e.frequency,
    e.status,
    e.notes || '-',
  ]);

  autoTable(doc, {
    startY: yPos + 1,
    head: [['No', 'Cek', 'Area / Ruangan', 'Tugas Kebersihan', 'Frekuensi', 'Kondisi', 'Catatan']],
    body: rows,
    theme: 'grid',
    styles: {
      fontSize: 7.2,
      cellPadding: 1.7,
      textColor: [30, 30, 30],
      valign: 'middle',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [19, 34, 65],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
      fontSize: 7.4,
    },
    columnStyles: {
      0: { cellWidth: 9, halign: 'center' },
      1: { cellWidth: 15, halign: 'center' },
      2: { cellWidth: 32, fontStyle: 'bold' },
      3: { cellWidth: 58 },
      4: { cellWidth: 20, halign: 'center' },
      5: { cellWidth: 24, halign: 'center' },
      6: { cellWidth: 32 },
    },
    margin: { left: 10, right: 10 },
  });

  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 220;
  const pageHeight = doc.internal.pageSize.getHeight();
  let sigY = finalY + 12;
  if (sigY + 32 > pageHeight) {
    doc.addPage();
    sigY = 22;
  }

  doc.setFontSize(8);
  doc.setTextColor(30, 30, 30);
  doc.text('Mengetahui,', 16, sigY);
  doc.text('Kepala Kantor DPD RI Papua Barat Daya', 16, sigY + 4.5);
  doc.text('( ........................................ )', 16, sigY + 22);

  const rightX = pageWidth - 76;
  doc.text(
    `Sorong, ${new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })}`,
    rightX,
    sigY
  );
  doc.text(`Petugas Piket: ${report.officerName}`, rightX, sigY + 4.5);
  doc.text('( ........................................ )', rightX, sigY + 22);
}

export function exportCleaningReportToPdf(report: CleaningCheckReport): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  drawCleaningReportSection(doc, report);
  const safeOfficer = report.officerName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  doc.save(
    `cek-kebersihan-${report.checkDate}-${report.shift.toLowerCase()}-${safeOfficer || 'petugas'}.pdf`
  );
}

export function exportMonthlyCleaningReportsToPdf(
  reports: CleaningCheckReport[],
  monthKey: string
): void {
  if (reports.length === 0) return;

  const sorted = [...reports].sort((a, b) => {
    const cmp = a.checkDate.localeCompare(b.checkDate);
    if (cmp !== 0) return cmp;
    return a.createdAt.localeCompare(b.createdAt);
  });

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const monthLabel = formatMonthKeyLabel(monthKey);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(19, 34, 65);
  doc.text('KANTOR PERWAKILAN DPD RI PROVINSI PAPUA BARAT DAYA', pageWidth / 2, 13, {
    align: 'center',
  });

  doc.setFontSize(9.5);
  doc.setTextColor(60, 60, 60);
  doc.text(
    `REKAP BULANAN KEBERSIHAN & PIKET KANTOR — ${monthLabel.toUpperCase()}`,
    pageWidth / 2,
    18.5,
    { align: 'center' }
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    'Jl. Basuki Rahmat Km. 8, Kota Sorong, Provinsi Papua Barat Daya',
    pageWidth / 2,
    23,
    { align: 'center' }
  );

  doc.setDrawColor(19, 34, 65);
  doc.setLineWidth(0.5);
  doc.line(10, 26, pageWidth - 10, 26);

  doc.setFontSize(8);
  doc.setTextColor(30, 30, 30);
  doc.text(
    `Periode: ${monthLabel}   |   Total Laporan Piket: ${sorted.length} laporan`,
    10,
    31
  );

  const summaryRows = sorted.map((r, idx) => {
    const goodCount = r.entries.filter((e) => e.checked && e.status === 'BERSIH').length;
    const problemCount = r.entries.length - goodCount;
    return [
      idx + 1,
      r.checkDate,
      r.shift,
      r.officerName,
      r.entries.length,
      goodCount,
      problemCount,
      r.generalNotes || '-',
    ];
  });

  autoTable(doc, {
    startY: 35,
    head: [
      ['No', 'Tanggal', 'Shift', 'Petugas Piket', 'Total', 'Bersih', 'Belum/Catatan', 'Catatan Umum'],
    ],
    body: summaryRows,
    theme: 'grid',
    styles: {
      fontSize: 7.5,
      cellPadding: 2,
      textColor: [30, 30, 30],
      valign: 'middle',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [19, 34, 65],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
    },
    columnStyles: {
      0: { cellWidth: 9, halign: 'center' },
      1: { cellWidth: 22, halign: 'center' },
      2: { cellWidth: 16, halign: 'center' },
      3: { cellWidth: 32, fontStyle: 'bold' },
      4: { cellWidth: 14, halign: 'center' },
      5: { cellWidth: 16, halign: 'center' },
      6: { cellWidth: 23, halign: 'center' },
      7: { cellWidth: 58 },
    },
    margin: { left: 10, right: 10 },
  });

  for (const report of sorted) {
    doc.addPage();
    drawCleaningReportSection(doc, report);
  }

  doc.save(`rekap-bulanan-kebersihan-${monthKey}.pdf`);
}
