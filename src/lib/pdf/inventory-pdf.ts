import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { InventoryCheckReport, InventoryItem } from '@/types/portal';

function drawReportSection(
  doc: jsPDF,
  opts: {
    title: string;
    subtitle: string;
    metaLines: string[];
    inspectorLabel?: string;
  },
  rows: (string | number)[][]
) {
  const pageWidth = doc.internal.pageSize.getWidth(); // 210mm for A4 portrait

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(19, 34, 65);
  doc.text('KANTOR PERWAKILAN DPD RI PROVINSI PAPUA BARAT DAYA', pageWidth / 2, 13, {
    align: 'center',
  });

  doc.setFontSize(9.5);
  doc.setTextColor(60, 60, 60);
  doc.text(opts.title, pageWidth / 2, 18.5, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(opts.subtitle, pageWidth / 2, 23, { align: 'center' });

  doc.setDrawColor(19, 34, 65);
  doc.setLineWidth(0.5);
  doc.line(10, 26, pageWidth - 10, 26);

  let yPos = 31;
  doc.setFontSize(8);
  doc.setTextColor(30, 30, 30);
  for (const line of opts.metaLines) {
    doc.text(line, 10, yPos);
    yPos += 4.2;
  }

  // Total usable width on A4 Portrait (210mm) with 10mm margins = 190mm
  autoTable(doc, {
    startY: yPos + 1,
    head: [
      [
        'No',
        'Cek',
        'Nama Barang',
        'Merk / Spesifikasi',
        'Jml',
        'Kode Barang / NUP',
        'Kondisi',
        'Penempatan',
        'Ket.',
      ],
    ],
    body: rows,
    theme: 'grid',
    styles: {
      fontSize: 6.8,
      cellPadding: 1.5,
      textColor: [30, 30, 30],
      valign: 'middle',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [19, 34, 65],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      halign: 'center',
      fontSize: 7,
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 12, halign: 'center' },
      2: { cellWidth: 28, fontStyle: 'bold' },
      3: { cellWidth: 38 },
      4: { cellWidth: 14, halign: 'center' },
      5: { cellWidth: 32 },
      6: { cellWidth: 18, halign: 'center' },
      7: { cellWidth: 22 },
      8: { cellWidth: 18 },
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
  doc.text(opts.inspectorLabel || 'Petugas Pemeriksa Inventaris', rightX, sigY + 4.5);
  doc.text('( ........................................ )', rightX, sigY + 22);
}

function drawHeaderAndSignatures(
  doc: jsPDF,
  opts: {
    title: string;
    subtitle: string;
    metaLines: string[];
    inspectorLabel?: string;
  },
  rows: (string | number)[][],
  filename: string
) {
  drawReportSection(doc, opts, rows);
  doc.save(filename);
}

export function exportInventoryItemsToPdf(items: InventoryItem[]): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const checked = items.filter((i) => i.isChecked).length;

  const rows = items.map((item) => [
    item.itemNo,
    item.isChecked ? 'SUDAH' : 'BELUM',
    item.name,
    item.specification || '-',
    `${item.quantity} ${item.unit}`,
    item.itemCode || 'Belum ada',
    item.condition,
    item.location || '-',
    item.notes || '-',
  ]);

  drawHeaderAndSignatures(
    doc,
    {
      title: 'LAPORAN DAFTAR INVENTARIS BARANG MILIK NEGARA (BMN)',
      subtitle: 'Jl. Basuki Rahmat Km. 8, Kota Sorong, Provinsi Papua Barat Daya',
      metaLines: [
        `Tanggal Cetak: ${new Date().toLocaleDateString('id-ID', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        })}   |   Total Item: ${items.length} baris   |   Status Dicek: ${checked} / ${items.length}`,
      ],
    },
    rows,
    `inventaris-dpd-pbd-${new Date().toISOString().slice(0, 10)}.pdf`
  );
}

export function exportWeeklyReportToPdf(report: InventoryCheckReport): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const rows = report.entries.map((entry) => [
    entry.itemNo,
    entry.checked ? 'ADA' : 'BELUM',
    entry.name,
    entry.specification || '-',
    `${entry.quantity} ${entry.unit}`,
    entry.itemCode || 'Belum ada',
    entry.condition,
    entry.location || '-',
    entry.notes || '-',
  ]);

  const metaLines = [
    `Tanggal Cek: ${report.checkDate}   |   Petugas: ${report.inspectorName}`,
    `Dicek: ${report.checkedCount} / ${report.totalItems} item   |   Kondisi Selain BAIK: ${report.issueCount} item`,
  ];
  if (report.generalNotes) {
    metaLines.push(`Catatan Umum: ${report.generalNotes}`);
  }

  drawHeaderAndSignatures(
    doc,
    {
      title: 'LAPORAN PENGECEKAN MINGGUAN INVENTARIS KANTOR',
      subtitle: 'Jl. Basuki Rahmat Km. 8, Kota Sorong, Provinsi Papua Barat Daya',
      metaLines,
      inspectorLabel: `Pemeriksa: ${report.inspectorName}`,
    },
    rows,
    `cek-mingguan-${report.checkDate}-${report.inspectorName.toLowerCase().replace(/\s+/g, '-')}.pdf`
  );
}

const LONG_MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function formatMonthLabelPdf(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const idx = Number(monthStr) - 1;
  if (!yearStr || Number.isNaN(idx) || idx < 0 || idx > 11) return monthKey;
  return `${LONG_MONTHS_ID[idx]} ${yearStr}`;
}

export function exportMonthlyReportsToPdf(
  reports: InventoryCheckReport[],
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
  const monthLabel = formatMonthLabelPdf(monthKey);

  // Halaman 1: Ringkasan Bulanan
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(19, 34, 65);
  doc.text('KANTOR PERWAKILAN DPD RI PROVINSI PAPUA BARAT DAYA', pageWidth / 2, 13, {
    align: 'center',
  });

  doc.setFontSize(9.5);
  doc.setTextColor(60, 60, 60);
  doc.text(
    `REKAP BULANAN PENGECEKAN INVENTARIS KANTOR — ${monthLabel.toUpperCase()}`,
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
    `Periode: ${monthLabel}   |   Total Laporan Mingguan: ${sorted.length} pengecekan`,
    10,
    31
  );

  const summaryRows = sorted.map((r, idx) => {
    const goodCount = r.entries.filter((e) => e.checked && e.condition === 'BAIK').length;
    const problemCount = r.entries.length - goodCount;
    return [
      idx + 1,
      r.checkDate,
      r.weekLabel || '-',
      r.inspectorName,
      r.entries.length,
      goodCount,
      problemCount,
      r.generalNotes || '-',
    ];
  });

  autoTable(doc, {
    startY: 35,
    head: [
      [
        'No',
        'Tanggal',
        'Periode',
        'Petugas',
        'Total',
        'Ada & Baik',
        'Bermasalah',
        'Catatan Umum',
      ],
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
      2: { cellWidth: 32 },
      3: { cellWidth: 28, fontStyle: 'bold' },
      4: { cellWidth: 14, halign: 'center' },
      5: { cellWidth: 18, halign: 'center' },
      6: { cellWidth: 19, halign: 'center' },
      7: { cellWidth: 48 },
    },
    margin: { left: 10, right: 10 },
  });

  // Halaman berikutnya: Detail tiap form mingguan
  for (const report of sorted) {
    doc.addPage();
    const rows = report.entries.map((entry) => [
      entry.itemNo,
      entry.checked ? 'ADA' : 'BELUM',
      entry.name,
      entry.specification || '-',
      `${entry.quantity} ${entry.unit}`,
      entry.itemCode || 'Belum ada',
      entry.condition,
      entry.location || '-',
      entry.notes || '-',
    ]);

    const goodCount = report.entries.filter((e) => e.checked && e.condition === 'BAIK').length;
    const problemCount = report.entries.length - goodCount;

    const metaLines = [
      `Tanggal Cek: ${report.checkDate}   |   Petugas: ${report.inspectorName}`,
      `Ada & Baik: ${goodCount} item   |   Bermasalah / Tidak Ada: ${problemCount} item   |   Total: ${report.entries.length} item`,
    ];
    if (report.generalNotes) {
      metaLines.push(`Catatan Umum: ${report.generalNotes}`);
    }

    drawReportSection(
      doc,
      {
        title: `LAPORAN PENGECEKAN MINGGUAN — ${report.weekLabel || report.checkDate}`,
        subtitle: 'Jl. Basuki Rahmat Km. 8, Kota Sorong, Provinsi Papua Barat Daya',
        metaLines,
        inspectorLabel: `Pemeriksa: ${report.inspectorName}`,
      },
      rows
    );
  }

  doc.save(`rekap-bulanan-inventaris-${monthKey}.pdf`);
}
