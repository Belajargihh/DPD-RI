import ExcelJS from 'exceljs';
import type { CleaningCheckReport, CleaningStatus } from '@/types/portal';
import { formatMonthKeyLabel } from './inventory-excel';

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

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: BORDER_ARGB } },
  left: { style: 'thin', color: { argb: BORDER_ARGB } },
  bottom: { style: 'thin', color: { argb: BORDER_ARGB } },
  right: { style: 'thin', color: { argb: BORDER_ARGB } },
};

const SHORT_MONTHS_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

const LONG_MONTHS_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

function formatDateLongId(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [y, m, d] = parts;
  const idx = Number(m) - 1;
  if (Number.isNaN(idx) || idx < 0 || idx > 11) return dateStr;
  return `${Number(d)} ${LONG_MONTHS_ID[idx]} ${y}`;
}

function formatDateShortTab(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [, m, d] = parts;
  const idx = Number(m) - 1;
  if (Number.isNaN(idx) || idx < 0 || idx > 11) return dateStr;
  return `${d} ${SHORT_MONTHS_ID[idx]}`;
}

function makeUniqueSheetName(rawName: string, used: Set<string>): string {
  const cleaned = rawName
    .replace(/[\\/?*[\]:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const base = (cleaned || 'Piket').slice(0, 31);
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

function styleCleaningStatusCell(cell: ExcelJS.Cell, status: CleaningStatus | string) {
  cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  cell.font = { name: 'Calibri', size: 10, bold: true };
  if (status === 'BERSIH') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GREEN_BG_ARGB } };
    cell.font = { ...cell.font, color: { argb: GREEN_TEXT_ARGB } };
  } else if (status === 'PERLU PERHATIAN') {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: AMBER_BG_ARGB } };
    cell.font = { ...cell.font, color: { argb: AMBER_TEXT_ARGB } };
  } else {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: RED_BG_ARGB } };
    cell.font = { ...cell.font, color: { argb: RED_TEXT_ARGB } };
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

function populateCleaningReportSheet(sheet: ExcelJS.Worksheet, report: CleaningCheckReport) {
  sheet.pageSetup = {
    paperSize: 9,
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
  };

  sheet.columns = [
    { key: 'no', width: 6 },
    { key: 'checked', width: 18 },
    { key: 'area', width: 24 },
    { key: 'task', width: 42 },
    { key: 'frequency', width: 14 },
    { key: 'status', width: 18 },
    { key: 'notes', width: 28 },
  ];

  addTitleHeader(sheet, 'G', 'LAPORAN CEK KEBERSIHAN & PIKET KANTOR');

  const goodCount = report.entries.filter((e) => e.checked && e.status === 'BERSIH').length;
  const problemCount = report.entries.length - goodCount;

  const metaRows: [string, string, string, string][] = [
    ['Tanggal Piket', formatDateLongId(report.checkDate), 'Petugas Piket', report.officerName],
    [
      'Shift / Waktu',
      report.shift || 'Pagi',
      'Ringkasan Hasil',
      `${goodCount} Bersih & Selesai  |  ${problemCount} Belum / Perlu Perhatian  (Total ${report.entries.length} tugas)`,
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
      sheet.mergeCells(`C${currentRow}:D${currentRow}`);
      const cVal1 = sheet.getCell(`C${currentRow}`);
      cVal1.value = val1;
      cVal1.font = { name: 'Calibri', size: 10 };

      const cLabel2 = sheet.getCell(`E${currentRow}`);
      cLabel2.value = label2;
      cLabel2.font = { name: 'Calibri', size: 10, bold: true, color: { argb: NAVY_TEXT_ARGB } };
      cLabel2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SUBTLE_BG_ARGB } };

      sheet.mergeCells(`F${currentRow}:G${currentRow}`);
      const cVal2 = sheet.getCell(`F${currentRow}`);
      cVal2.value = val2;
      cVal2.font = { name: 'Calibri', size: 10, bold: label2 === 'Petugas Piket' };
    } else {
      sheet.mergeCells(`C${currentRow}:G${currentRow}`);
      const cVal1 = sheet.getCell(`C${currentRow}`);
      cVal1.value = val1;
      cVal1.font = { name: 'Calibri', size: 10 };
    }

    for (let col = 1; col <= 7; col++) {
      const cell = sheet.getRow(currentRow).getCell(col);
      cell.border = THIN_BORDER;
      cell.alignment = { vertical: 'middle', wrapText: true };
    }
    sheet.getRow(currentRow).height = 20;
    currentRow++;
  }

  currentRow++;

  const headerRowIdx = currentRow;
  const headerRow = sheet.getRow(headerRowIdx);
  headerRow.values = [
    'No',
    'Status Pengerjaan',
    'Area / Ruangan',
    'Tugas Kebersihan',
    'Frekuensi',
    'Kondisi Akhir',
    'Catatan',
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
    to: { row: headerRowIdx, column: 7 },
  };

  currentRow = headerRowIdx + 1;
  report.entries.forEach((entry, idx) => {
    const row = sheet.getRow(currentRow);
    row.values = [
      entry.taskNo,
      entry.checked ? 'SUDAH DIKERJAKAN' : 'BELUM DIKERJAKAN',
      entry.area,
      entry.taskName,
      entry.frequency,
      entry.status,
      entry.notes || '-',
    ];

    const isZebra = idx % 2 === 1;
    row.eachCell((cell, colNumber) => {
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF1E293B' } };
      cell.border = THIN_BORDER;
      cell.alignment = {
        horizontal: colNumber === 1 || colNumber === 5 ? 'center' : 'left',
        vertical: 'middle',
        wrapText: true,
      };
      if (isZebra) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA_BG_ARGB } };
      }
    });

    row.getCell(3).font = {
      name: 'Calibri',
      size: 10,
      bold: true,
      color: { argb: NAVY_TEXT_ARGB },
    };

    const doneCell = row.getCell(2);
    doneCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    if (entry.checked) {
      doneCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GREEN_BG_ARGB } };
      doneCell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: GREEN_TEXT_ARGB } };
    } else {
      doneCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: RED_BG_ARGB } };
      doneCell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: RED_TEXT_ARGB } };
    }

    styleCleaningStatusCell(row.getCell(6), entry.status);
    currentRow++;
  });

  const sigStart = currentRow + 2;
  sheet.mergeCells(`B${sigStart}:C${sigStart}`);
  sheet.getCell(`B${sigStart}`).value = 'Mengetahui,';
  sheet.getCell(`B${sigStart}`).font = { name: 'Calibri', size: 10 };

  sheet.mergeCells(`B${sigStart + 1}:C${sigStart + 1}`);
  sheet.getCell(`B${sigStart + 1}`).value = 'Kepala Kantor DPD RI Papua Barat Daya';
  sheet.getCell(`B${sigStart + 1}`).font = { name: 'Calibri', size: 10, bold: true };

  sheet.mergeCells(`B${sigStart + 5}:C${sigStart + 5}`);
  sheet.getCell(`B${sigStart + 5}`).value = '( .............................................. )';
  sheet.getCell(`B${sigStart + 5}`).font = { name: 'Calibri', size: 10 };

  sheet.mergeCells(`F${sigStart}:G${sigStart}`);
  sheet.getCell(`F${sigStart}`).value = `Sorong, ${formatDateLongId(report.checkDate)}`;
  sheet.getCell(`F${sigStart}`).font = { name: 'Calibri', size: 10 };

  sheet.mergeCells(`F${sigStart + 1}:G${sigStart + 1}`);
  sheet.getCell(`F${sigStart + 1}`).value = `Petugas Piket (${report.shift})`;
  sheet.getCell(`F${sigStart + 1}`).font = { name: 'Calibri', size: 10, bold: true };

  sheet.mergeCells(`F${sigStart + 5}:G${sigStart + 5}`);
  sheet.getCell(`F${sigStart + 5}`).value = `( ${report.officerName} )`;
  sheet.getCell(`F${sigStart + 5}`).font = { name: 'Calibri', size: 10, bold: true };
}

export async function exportCleaningReportToExcel(report: CleaningCheckReport): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Portal DPD RI Papua Barat Daya';
  workbook.created = new Date();

  const used = new Set<string>();
  const tabName = makeUniqueSheetName(
    `${formatDateShortTab(report.checkDate)} ${report.shift} - ${report.officerName}`,
    used
  );
  const sheet = workbook.addWorksheet(tabName);
  populateCleaningReportSheet(sheet, report);

  const safeOfficer = report.officerName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  await triggerExcelDownload(
    workbook,
    `cek-kebersihan-${report.checkDate}-${report.shift.toLowerCase()}-${safeOfficer || 'petugas'}.xlsx`
  );
}

export async function exportMonthlyCleaningReportsToExcel(
  reports: CleaningCheckReport[],
  monthKey: string
): Promise<void> {
  if (reports.length === 0) return;

  const sorted = [...reports].sort((a, b) => {
    const cmp = a.checkDate.localeCompare(b.checkDate);
    if (cmp !== 0) return cmp;
    return a.createdAt.localeCompare(b.createdAt);
  });

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Portal DPD RI Papua Barat Daya';
  workbook.created = new Date();

  const monthLabel = formatMonthKeyLabel(monthKey);
  const used = new Set<string>();

  const summarySheet = workbook.addWorksheet(makeUniqueSheetName('Rekap Bulanan', used));
  summarySheet.pageSetup = {
    paperSize: 9,
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
  };
  summarySheet.columns = [
    { key: 'no', width: 6 },
    { key: 'tab', width: 26 },
    { key: 'date', width: 20 },
    { key: 'shift', width: 12 },
    { key: 'officer', width: 22 },
    { key: 'total', width: 12 },
    { key: 'good', width: 16 },
    { key: 'problem', width: 22 },
    { key: 'notes', width: 32 },
  ];

  addTitleHeader(
    summarySheet,
    'I',
    `REKAP BULANAN KEBERSIHAN & PIKET KANTOR — ${monthLabel.toUpperCase()}`
  );

  summarySheet.mergeCells('A5:I5');
  const infoCell = summarySheet.getCell('A5');
  infoCell.value = `Total Laporan Piket Bulan ${monthLabel}: ${sorted.length} laporan (1 form piket = 1 tab sheet terpisah di bawah)`;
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
    'Tanggal Piket',
    'Shift',
    'Petugas Piket',
    'Total Tugas',
    'Bersih & Selesai',
    'Belum / Perlu Perhatian',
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

  const sheetSpecs = sorted.map((report) => {
    const tabName = makeUniqueSheetName(
      `${formatDateShortTab(report.checkDate)} ${report.shift} - ${report.officerName}`,
      used
    );
    return { report, tabName };
  });

  sheetSpecs.forEach(({ report, tabName }, idx) => {
    const goodCount = report.entries.filter((e) => e.checked && e.status === 'BERSIH').length;
    const problemCount = report.entries.length - goodCount;

    const row = summarySheet.getRow(headerRowIdx + 1 + idx);
    row.values = [
      idx + 1,
      tabName,
      formatDateLongId(report.checkDate),
      report.shift,
      report.officerName,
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
          colNumber === 1 ||
          colNumber === 4 ||
          colNumber === 6 ||
          colNumber === 7 ||
          colNumber === 8
            ? 'center'
            : 'left',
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
    row.getCell(7).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GREEN_BG_ARGB } };
    row.getCell(7).font = { name: 'Calibri', size: 10, bold: true, color: { argb: GREEN_TEXT_ARGB } };
    if (problemCount > 0) {
      row.getCell(8).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: RED_BG_ARGB } };
      row.getCell(8).font = { name: 'Calibri', size: 10, bold: true, color: { argb: RED_TEXT_ARGB } };
    }
  });

  for (const { report, tabName } of sheetSpecs) {
    const sheet = workbook.addWorksheet(tabName);
    populateCleaningReportSheet(sheet, report);
  }

  await triggerExcelDownload(workbook, `rekap-bulanan-kebersihan-${monthKey}.xlsx`);
}
