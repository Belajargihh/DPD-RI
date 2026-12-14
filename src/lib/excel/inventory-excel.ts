import ExcelJS from 'exceljs';
import type { InventoryCheckReport, InventoryCondition, InventoryItem } from '@/types/portal';

const NAVY_ARGB = 'FF132241';
const NAVY_TEXT_ARGB = 'FF132241';
const WHITE_ARGB = 'FFFFFFFF';
const SUBTLE_BG_ARGB = 'FFF4F6FA';
const ZEBRA_BG_ARGB = 'FFFAFBFD';
const BORDER_ARGB = 'FFD1D5DB';

const GREEN_BG_ARGB = 'FFDCFCE7';
const GREEN_TEXT_ARGB = 'FF166534';
const AMBER_BG_ARGB = 'FFFEF3C7';
const AMBER_TEXT_ARGB = 'FF92400E';
const RED_BG_ARGB = 'FFFEE2E2';
const RED_TEXT_ARGB = 'FF991B1B';
const GRAY_BG_ARGB = 'FFF3F4F6';
const GRAY_TEXT_ARGB = 'FF4B5563';

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: BORDER_ARGB } },
  left: { style: 'thin', color: { argb: BORDER_ARGB } },
  bottom: { style: 'thin', color: { argb: BORDER_ARGB } },
  right: { style: 'thin', color: { argb: BORDER_ARGB } },
};

const SHORT_MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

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

export function formatMonthKeyLabel(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const monthIdx = Number(monthStr) - 1;
  if (!yearStr || Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) {
    return monthKey;
  }
  return `${LONG_MONTHS_ID[monthIdx]} ${yearStr}`;
}

function formatDateLongId(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [y, m, d] = parts;
  const monthIdx = Number(m) - 1;
  if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) return dateStr;
  return `${Number(d)} ${LONG_MONTHS_ID[monthIdx]} ${y}`;
}

function formatDateShortTab(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [, m, d] = parts;
  const monthIdx = Number(m) - 1;
  if (Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) return dateStr;
  return `${d} ${SHORT_MONTHS_ID[monthIdx]}`;
}

function makeUniqueSheetName(rawName: string, used: Set<string>): string {
  const cleaned = rawName
    .replace(/[\\/?*[\]:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const base = (cleaned || 'Laporan').slice(0, 31);
  if (!used.has(base.toLowerCase())) {
    used.add(base.toLowerCase());
    return base;
  }
  for (let i = 2; i < 100; i++) {
    const suffix = ` (${i})`;
    const candidate = `${base.slice(0, 31 - suffix.length)}${suffix}`;
    if (!used.has(candidate.toLowerCase())) {
      used.add(candidate.toLowerCase());
      return candidate;
    }
  }
  const fallback = `Sheet ${used.size + 1}`;
  used.add(fallback.toLowerCase());
  return fallback;
}

function styleConditionCell(cell: ExcelJS.Cell, condition: InventoryCondition | string) {
  cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  cell.font = { name: 'Calibri', size: 10, bold: true };
  if (condition === 'BAIK') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GREEN_BG_ARGB } };
    cell.font = { ...cell.font, color: { argb: GREEN_TEXT_ARGB } };
  } else if (condition === 'RUSAK RINGAN' || condition === 'PERLU SERVIS') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AMBER_BG_ARGB } };
    cell.font = { ...cell.font, color: { argb: AMBER_TEXT_ARGB } };
  } else if (condition === 'RUSAK BERAT') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: RED_BG_ARGB } };
    cell.font = { ...cell.font, color: { argb: RED_TEXT_ARGB } };
  } else {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GRAY_BG_ARGB } };
    cell.font = { ...cell.font, color: { argb: GRAY_TEXT_ARGB } };
  }
}

function addTitleHeader(sheet: ExcelJS.Worksheet, lastColLetter: string, reportTitle: string) {
  sheet.mergeCells(`A1:${lastColLetter}1`);
  const r1 = sheet.getCell('A1');
  r1.value = 'KANTOR PERWAKILAN DPD RI PROVINSI PAPUA BARAT DAYA';
  r1.font = { name: 'Calibri', size: 13, bold: true, color: { argb: NAVY_TEXT_ARGB } };
  r1.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(1).height = 22;

  sheet.mergeCells(`A2:${lastColLetter}2`);
  const r2 = sheet.getCell('A2');
  r2.value = reportTitle;
  r2.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF334155' } };
  r2.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(2).height = 19;

  sheet.mergeCells(`A3:${lastColLetter}3`);
  const r3 = sheet.getCell('A3');
  r3.value = 'Jl. Basuki Rahmat Km. 8, Kota Sorong, Provinsi Papua Barat Daya';
  r3.font = { name: 'Calibri', size: 9.5, italic: true, color: { argb: 'FF64748B' } };
  r3.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(3).height = 16;
}

async function triggerExcelDownload(workbook: ExcelJS.Workbook, filename: string): Promise<void> {
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function populateWeeklyReportSheet(sheet: ExcelJS.Worksheet, report: InventoryCheckReport) {
  sheet.pageSetup = {
    paperSize: 9, // A4
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
  };

  sheet.columns = [
    { key: 'no', width: 6 },
    { key: 'status', width: 20 },
    { key: 'name', width: 26 },
    { key: 'spec', width: 38 },
    { key: 'qty', width: 9 },
    { key: 'unit', width: 10 },
    { key: 'code', width: 30 },
    { key: 'condition', width: 16 },
    { key: 'location', width: 22 },
    { key: 'notes', width: 24 },
  ];

  addTitleHeader(sheet, 'J', 'LAPORAN PENGECEKAN MINGGUAN INVENTARIS KANTOR (BMN)');

  const goodCount = report.entries.filter((e) => e.checked && e.condition === 'BAIK').length;
  const problemCount = report.entries.length - goodCount;

  // Metadata box (Rows 5-7)
  const metaRows: [string, string, string, string][] = [
    ['Tanggal Cek', formatDateLongId(report.checkDate), 'Petugas Pemeriksa', report.inspectorName],
    [
      'Periode',
      report.weekLabel || '-',
      'Ringkasan Hasil',
      `${goodCount} Ada & Baik  |  ${problemCount} Bermasalah / Tidak Ada  (Total ${report.entries.length} item)`,
    ],
  ];
  if (report.generalNotes) {
    metaRows.push(['Catatan Umum', report.generalNotes, '', '']);
  }

  let currentRow = 5;
  for (const [label1, val1, label2, val2] of metaRows) {
    sheet.mergeCells(`A${currentRow}:B${currentRow}`);
    const cLabel1 = sheet.getCell(`A${currentRow}`);
    cLabel1.value = label1;
    cLabel1.font = { name: 'Calibri', size: 10, bold: true, color: { argb: NAVY_TEXT_ARGB } };
    cLabel1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SUBTLE_BG_ARGB } };

    if (label2) {
      sheet.mergeCells(`C${currentRow}:E${currentRow}`);
      const cVal1 = sheet.getCell(`C${currentRow}`);
      cVal1.value = val1;
      cVal1.font = { name: 'Calibri', size: 10 };

      sheet.mergeCells(`F${currentRow}:G${currentRow}`);
      const cLabel2 = sheet.getCell(`F${currentRow}`);
      cLabel2.value = label2;
      cLabel2.font = { name: 'Calibri', size: 10, bold: true, color: { argb: NAVY_TEXT_ARGB } };
      cLabel2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SUBTLE_BG_ARGB } };

      sheet.mergeCells(`H${currentRow}:J${currentRow}`);
      const cVal2 = sheet.getCell(`H${currentRow}`);
      cVal2.value = val2;
      cVal2.font = { name: 'Calibri', size: 10, bold: label2 === 'Petugas Pemeriksa' };
    } else {
      sheet.mergeCells(`C${currentRow}:J${currentRow}`);
      const cVal1 = sheet.getCell(`C${currentRow}`);
      cVal1.value = val1;
      cVal1.font = { name: 'Calibri', size: 10 };
    }

    for (let col = 1; col <= 10; col++) {
      const cell = sheet.getRow(currentRow).getCell(col);
      cell.border = THIN_BORDER;
      cell.alignment = { vertical: 'middle', wrapText: true };
    }
    sheet.getRow(currentRow).height = 20;
    currentRow++;
  }

  // Blank spacer row
  currentRow++;

  // Table header
  const headerRowIdx = currentRow;
  const headers = [
    'No',
    'Status Cek',
    'Nama Barang',
    'Merk / Type / Spesifikasi',
    'Jumlah',
    'Satuan',
    'Kode Barang / NUP',
    'Kondisi',
    'Penempatan',
    'Keterangan',
  ];
  const headerRow = sheet.getRow(headerRowIdx);
  headerRow.values = headers;
  headerRow.height = 26;
  headerRow.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: WHITE_ARGB } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY_ARGB } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = THIN_BORDER;
  });

  sheet.views = [{ state: 'frozen', ySplit: headerRowIdx }];
  sheet.autoFilter = {
    from: { row: headerRowIdx, column: 1 },
    to: { row: headerRowIdx, column: 10 },
  };

  // Data rows
  currentRow = headerRowIdx + 1;
  report.entries.forEach((entry, idx) => {
    const row = sheet.getRow(currentRow);
    row.values = [
      entry.itemNo,
      entry.checked ? 'ADA / SUDAH DICEK' : 'TIDAK ADA / BELUM',
      entry.name,
      entry.specification || '-',
      entry.quantity,
      entry.unit,
      entry.itemCode || 'Belum ada',
      entry.condition,
      entry.location || '-',
      entry.notes || '-',
    ];

    const isZebra = idx % 2 === 1;
    row.eachCell((cell, colNumber) => {
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF1E293B' } };
      cell.border = THIN_BORDER;
      cell.alignment = {
        horizontal:
          colNumber === 1 || colNumber === 5 || colNumber === 6 ? 'center' : 'left',
        vertical: 'middle',
        wrapText: true,
      };
      if (isZebra) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA_BG_ARGB } };
      }
    });

    // Bold item name
    row.getCell(3).font = {
      name: 'Calibri',
      size: 10,
      bold: true,
      color: { argb: NAVY_TEXT_ARGB },
    };

    // Status Cek highlight
    const statusCell = row.getCell(2);
    statusCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    if (entry.checked) {
      statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GREEN_BG_ARGB } };
      statusCell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: GREEN_TEXT_ARGB } };
    } else {
      statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: RED_BG_ARGB } };
      statusCell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: RED_TEXT_ARGB } };
    }

    // Condition highlight
    styleConditionCell(row.getCell(8), entry.condition);

    currentRow++;
  });

  // Signature block
  const sigStart = currentRow + 2;
  sheet.mergeCells(`B${sigStart}:D${sigStart}`);
  sheet.getCell(`B${sigStart}`).value = 'Mengetahui,';
  sheet.getCell(`B${sigStart}`).font = { name: 'Calibri', size: 10 };

  sheet.mergeCells(`B${sigStart + 1}:D${sigStart + 1}`);
  sheet.getCell(`B${sigStart + 1}`).value = 'Kepala Kantor DPD RI Papua Barat Daya';
  sheet.getCell(`B${sigStart + 1}`).font = { name: 'Calibri', size: 10, bold: true };

  sheet.mergeCells(`B${sigStart + 5}:D${sigStart + 5}`);
  sheet.getCell(`B${sigStart + 5}`).value = '( .............................................. )';
  sheet.getCell(`B${sigStart + 5}`).font = { name: 'Calibri', size: 10 };

  sheet.mergeCells(`H${sigStart}:J${sigStart}`);
  sheet.getCell(`H${sigStart}`).value = `Sorong, ${formatDateLongId(report.checkDate)}`;
  sheet.getCell(`H${sigStart}`).font = { name: 'Calibri', size: 10 };

  sheet.mergeCells(`H${sigStart + 1}:J${sigStart + 1}`);
  sheet.getCell(`H${sigStart + 1}`).value = 'Petugas Pemeriksa Inventaris';
  sheet.getCell(`H${sigStart + 1}`).font = { name: 'Calibri', size: 10, bold: true };

  sheet.mergeCells(`H${sigStart + 5}:J${sigStart + 5}`);
  sheet.getCell(`H${sigStart + 5}`).value = `( ${report.inspectorName} )`;
  sheet.getCell(`H${sigStart + 5}`).font = { name: 'Calibri', size: 10, bold: true };
}

export async function exportInventoryItemsToExcel(items: InventoryItem[]): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Portal DPD RI Papua Barat Daya';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Daftar Inventaris');
  sheet.pageSetup = {
    paperSize: 9,
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
  };

  sheet.columns = [
    { key: 'no', width: 6 },
    { key: 'name', width: 26 },
    { key: 'spec', width: 38 },
    { key: 'qty', width: 9 },
    { key: 'unit', width: 10 },
    { key: 'code', width: 30 },
    { key: 'condition', width: 16 },
    { key: 'location', width: 22 },
    { key: 'notes', width: 24 },
  ];

  addTitleHeader(sheet, 'I', 'DAFTAR INVENTARIS BARANG MILIK NEGARA (BMN)');

  const totalUnits = items.reduce((sum, i) => sum + (i.quantity || 1), 0);
  const goodCount = items.filter((i) => i.condition === 'BAIK').length;

  sheet.mergeCells('A5:I5');
  const metaCell = sheet.getCell('A5');
  metaCell.value = `Tanggal Export: ${formatDateLongId(new Date().toISOString().slice(0, 10))}   |   Total Baris: ${items.length} (${totalUnits} unit)   |   Kondisi Baik: ${goodCount}   |   Bermasalah/Belum Ada: ${items.length - goodCount}`;
  metaCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: NAVY_TEXT_ARGB } };
  metaCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SUBTLE_BG_ARGB } };
  metaCell.alignment = { horizontal: 'center', vertical: 'middle' };
  metaCell.border = THIN_BORDER;
  sheet.getRow(5).height = 22;

  const headerRowIdx = 7;
  const headerRow = sheet.getRow(headerRowIdx);
  headerRow.values = [
    'No',
    'Nama Barang',
    'Merk / Type / Spesifikasi',
    'Jumlah',
    'Satuan',
    'Kode Barang / NUP',
    'Kondisi',
    'Penempatan',
    'Keterangan',
  ];
  headerRow.height = 26;
  headerRow.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: WHITE_ARGB } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY_ARGB } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = THIN_BORDER;
  });

  sheet.views = [{ state: 'frozen', ySplit: headerRowIdx }];
  sheet.autoFilter = {
    from: { row: headerRowIdx, column: 1 },
    to: { row: headerRowIdx, column: 9 },
  };

  items.forEach((item, idx) => {
    const row = sheet.getRow(headerRowIdx + 1 + idx);
    row.values = [
      item.itemNo,
      item.name,
      item.specification || '-',
      item.quantity,
      item.unit,
      item.itemCode || 'Belum ada',
      item.condition,
      item.location || '-',
      item.notes || '-',
    ];

    const isZebra = idx % 2 === 1;
    row.eachCell((cell, colNumber) => {
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF1E293B' } };
      cell.border = THIN_BORDER;
      cell.alignment = {
        horizontal:
          colNumber === 1 || colNumber === 4 || colNumber === 5 ? 'center' : 'left',
        vertical: 'middle',
        wrapText: true,
      };
      if (isZebra) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA_BG_ARGB } };
      }
    });

    row.getCell(2).font = {
      name: 'Calibri',
      size: 10,
      bold: true,
      color: { argb: NAVY_TEXT_ARGB },
    };
    styleConditionCell(row.getCell(7), item.condition);
  });

  await triggerExcelDownload(
    workbook,
    `inventaris-dpd-pbd-${new Date().toISOString().slice(0, 10)}.xlsx`
  );
}

export async function exportWeeklyReportToExcel(report: InventoryCheckReport): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Portal DPD RI Papua Barat Daya';
  workbook.created = new Date();

  const usedNames = new Set<string>();
  const tabName = makeUniqueSheetName(
    `${formatDateShortTab(report.checkDate)} - ${report.inspectorName}`,
    usedNames
  );
  const sheet = workbook.addWorksheet(tabName);
  populateWeeklyReportSheet(sheet, report);

  const safeInspector = report.inspectorName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  await triggerExcelDownload(
    workbook,
    `cek-mingguan-${report.checkDate}-${safeInspector || 'petugas'}.xlsx`
  );
}

export async function exportMonthlyReportsToExcel(
  reports: InventoryCheckReport[],
  monthKey: string
): Promise<void> {
  if (reports.length === 0) return;

  // Urutkan kronologis dari tanggal awal ke akhir bulan agar Tab 2 = Minggu 1, Tab 3 = Minggu 2, dst.
  const sorted = [...reports].sort((a, b) => {
    const cmp = a.checkDate.localeCompare(b.checkDate);
    if (cmp !== 0) return cmp;
    return a.createdAt.localeCompare(b.createdAt);
  });

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Portal DPD RI Papua Barat Daya';
  workbook.created = new Date();

  const monthLabel = formatMonthKeyLabel(monthKey);
  const usedNames = new Set<string>();

  // Tab 1: Rekap Bulanan
  const summarySheetName = makeUniqueSheetName('Rekap Bulanan', usedNames);
  const summarySheet = workbook.addWorksheet(summarySheetName);
  summarySheet.pageSetup = {
    paperSize: 9,
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
  };
  summarySheet.columns = [
    { key: 'no', width: 6 },
    { key: 'tab', width: 24 },
    { key: 'date', width: 20 },
    { key: 'week', width: 24 },
    { key: 'inspector', width: 22 },
    { key: 'total', width: 13 },
    { key: 'good', width: 15 },
    { key: 'problem', width: 22 },
    { key: 'notes', width: 32 },
  ];

  addTitleHeader(
    summarySheet,
    'I',
    `REKAP BULANAN PENGECEKAN INVENTARIS KANTOR — ${monthLabel.toUpperCase()}`
  );

  summarySheet.mergeCells('A5:I5');
  const infoCell = summarySheet.getCell('A5');
  infoCell.value = `Total Pengecekan di Bulan ${monthLabel}: ${sorted.length} laporan (masing-masing form tersedia pada tab sheet terpisah di bawah)`;
  infoCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: NAVY_TEXT_ARGB } };
  infoCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SUBTLE_BG_ARGB } };
  infoCell.alignment = { horizontal: 'center', vertical: 'middle' };
  infoCell.border = THIN_BORDER;
  summarySheet.getRow(5).height = 22;

  const headerRowIdx = 7;
  const sumHeader = summarySheet.getRow(headerRowIdx);
  sumHeader.values = [
    'No',
    'Nama Tab Sheet',
    'Tanggal Cek',
    'Periode',
    'Petugas Pemeriksa',
    'Total Item',
    'Ada & Baik',
    'Bermasalah / Tidak Ada',
    'Catatan Umum',
  ];
  sumHeader.height = 26;
  sumHeader.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: WHITE_ARGB } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY_ARGB } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = THIN_BORDER;
  });

  summarySheet.views = [{ state: 'frozen', ySplit: headerRowIdx }];

  // Pre-compute unique sheet names so summary table shows the exact tab name
  const sheetSpecs = sorted.map((report) => {
    const tabName = makeUniqueSheetName(
      `${formatDateShortTab(report.checkDate)} - ${report.inspectorName}`,
      usedNames
    );
    return { report, tabName };
  });

  sheetSpecs.forEach(({ report, tabName }, idx) => {
    const goodCount = report.entries.filter((e) => e.checked && e.condition === 'BAIK').length;
    const problemCount = report.entries.length - goodCount;

    const row = summarySheet.getRow(headerRowIdx + 1 + idx);
    row.values = [
      idx + 1,
      tabName,
      formatDateLongId(report.checkDate),
      report.weekLabel || '-',
      report.inspectorName,
      report.entries.length,
      goodCount,
      problemCount,
      report.generalNotes || '-',
    ];

    const isZebra = idx % 2 === 1;
    row.eachCell((cell, colNumber) => {
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF1E293B' } };
      cell.border = THIN_BORDER;
      cell.alignment = {
        horizontal:
          colNumber === 1 || colNumber === 6 || colNumber === 7 || colNumber === 8
            ? 'center'
            : 'left',
        vertical: 'middle',
        wrapText: true,
      };
      if (isZebra) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA_BG_ARGB } };
      }
    });

    // Tab name bold
    row.getCell(2).font = {
      name: 'Calibri',
      size: 10,
      bold: true,
      color: { argb: NAVY_TEXT_ARGB },
    };

    // Good count green
    row.getCell(7).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GREEN_BG_ARGB } };
    row.getCell(7).font = { name: 'Calibri', size: 10, bold: true, color: { argb: GREEN_TEXT_ARGB } };

    // Problem count red if > 0
    if (problemCount > 0) {
      row.getCell(8).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: RED_BG_ARGB } };
      row.getCell(8).font = { name: 'Calibri', size: 10, bold: true, color: { argb: RED_TEXT_ARGB } };
    }
  });

  // Tab 2..N: 1 form = 1 tab sheet
  for (const { report, tabName } of sheetSpecs) {
    const sheet = workbook.addWorksheet(tabName);
    populateWeeklyReportSheet(sheet, report);
  }

  await triggerExcelDownload(workbook, `rekap-bulanan-inventaris-${monthKey}.xlsx`);
}
