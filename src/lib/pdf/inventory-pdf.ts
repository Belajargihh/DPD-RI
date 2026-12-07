import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { InventoryCheckReport, InventoryItem } from '@/types/portal';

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
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(19, 34, 65);
  doc.text('KANTOR PERWAKILAN DPD RI PROVINSI PAPUA BARAT DAYA', pageWidth / 2, 14, {
    align: 'center',
  });

  doc.setFontSize(10);
  doc.setTextColor(60, 60, 60);
  doc.text(opts.title, pageWidth / 2, 20, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(opts.subtitle, pageWidth / 2, 25, { align: 'center' });

  doc.setDrawColor(19, 34, 65);
  doc.setLineWidth(0.5);
  doc.line(14, 28, pageWidth - 14, 28);

  let yPos = 34;
  doc.setFontSize(8.5);
  doc.setTextColor(30, 30, 30);
  for (const line of opts.metaLines) {
    doc.text(line, 14, yPos);
    yPos += 4.5;
  }

  autoTable(doc, {
    startY: yPos + 1,
    head: [
      [
        'No',
        'Cek',
        'Nama Barang',
        'Merk / Type / Spesifikasi',
        'Jml',
        'Kode Barang / NUP',
        'Kondisi',
        'Penempatan',
        'Keterangan',
      ],
    ],
    body: rows,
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
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 15, halign: 'center' },
      2: { cellWidth: 38, fontStyle: 'bold' },
      3: { cellWidth: 58 },
      4: { cellWidth: 16, halign: 'center' },
      5: { cellWidth: 48 },
      6: { cellWidth: 22, halign: 'center' },
      7: { cellWidth: 32 },
      8: { cellWidth: 30 },
    },
    margin: { left: 14, right: 14 },
  });

  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 160;
  const pageHeight = doc.internal.pageSize.getHeight();
  let sigY = finalY + 12;
  if (sigY + 30 > pageHeight) {
    doc.addPage();
    sigY = 24;
  }

  doc.setFontSize(8.5);
  doc.setTextColor(30, 30, 30);
  doc.text('Mengetahui,', 32, sigY);
  doc.text('Kepala Kantor DPD RI Papua Barat Daya', 32, sigY + 5);
  doc.text('( ........................................ )', 32, sigY + 23);

  const rightX = pageWidth - 95;
  doc.text(
    `Sorong, ${new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })}`,
    rightX,
    sigY
  );
  doc.text(opts.inspectorLabel || 'Petugas Pemeriksa Inventaris', rightX, sigY + 5);
  doc.text('( ........................................ )', rightX, sigY + 23);

  doc.save(filename);
}

export function exportInventoryItemsToPdf(items: InventoryItem[]): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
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
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

  const rows = report.entries.map((entry) => [
    entry.itemNo,
    entry.checked ? 'ADA / OK' : 'BELUM',
    entry.name,
    entry.specification || '-',
    `${entry.quantity} ${entry.unit}`,
    entry.itemCode || 'Belum ada',
    entry.condition,
    entry.location || '-',
    entry.notes || '-',
  ]);

  const metaLines = [
    `Periode: ${report.weekLabel}   |   Tanggal Cek: ${report.checkDate}   |   Petugas: ${report.inspectorName}`,
    `Cakupan Ruangan: ${report.locationFilter}   |   Dicek: ${report.checkedCount} / ${report.totalItems}   |   Kondisi Selain BAIK: ${report.issueCount}`,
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
