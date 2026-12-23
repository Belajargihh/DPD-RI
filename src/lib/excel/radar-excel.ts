import ExcelJS from 'exceljs';
import type { IssueRadarCommittee, IssueRadarItem, IssueRadarStatus } from '@/types/portal';
import { RADAR_COMMITTEES, RADAR_REGENCIES } from '@/lib/radar/classifier';
import { groupItemsByCommittee, type CommitteeRecapSection } from '@/lib/radar/recap';
import type { RadarExportOptions } from '@/lib/pdf/radar-pdf';

const STATUS_LABELS: Record<IssueRadarStatus, string> = {
  baru: 'Perlu Ditinjau',
  aspirasi: 'Bahan Aspirasi',
  ditindaklanjuti: 'Diteruskan ke Senator',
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

function triggerExcelDownload(buffer: ArrayBuffer, filename: string) {
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function styleHeaderRow(row: ExcelJS.Row) {
  row.height = 24;
  row.eachCell((cell) => {
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF092630' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFD4E1E5' } },
      bottom: { style: 'thin', color: { argb: 'FFD4E1E5' } },
      left: { style: 'thin', color: { argb: 'FFD4E1E5' } },
      right: { style: 'thin', color: { argb: 'FFD4E1E5' } },
    };
  });
}

function styleDataRow(
  row: ExcelJS.Row,
  urgency: IssueRadarItem['urgency'],
  urgencyColIdx: number,
  centeredCols: number[],
  linkCols: number[]
) {
  row.eachCell((cell, colNumber) => {
    if (!linkCols.includes(colNumber)) {
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF0E2229' } };
    }
    cell.alignment = {
      vertical: 'top',
      horizontal: centeredCols.includes(colNumber) ? 'center' : 'left',
      wrapText: true,
    };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFE2ECEF' } },
      bottom: { style: 'thin', color: { argb: 'FFE2ECEF' } },
      left: { style: 'thin', color: { argb: 'FFE2ECEF' } },
      right: { style: 'thin', color: { argb: 'FFE2ECEF' } },
    };
  });

  const urgencyCell = row.getCell(urgencyColIdx);
  if (urgency === 'Tinggi') {
    urgencyCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
    urgencyCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFB91C1C' } };
  } else if (urgency === 'Sedang') {
    urgencyCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
    urgencyCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFB45309' } };
  }
}

function buildCommitteeSheet(
  wb: ExcelJS.Workbook,
  sec: CommitteeRecapSection,
  metaLine: string
) {
  const ws = wb.addWorksheet(sec.committee, {
    views: [{ state: 'frozen', ySplit: 5 }],
  });

  ws.mergeCells('A1:J1');
  const tCell = ws.getCell('A1');
  tCell.value = `REKAP BERITA KENDALA DAERAH - ${sec.committee.toUpperCase()} (${sec.senatorName})`;
  tCell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  tCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F3D4C' } };
  tCell.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(1).height = 26;

  ws.mergeCells('A2:J2');
  const sCell = ws.getCell('A2');
  sCell.value = `Bidang: ${sec.shortScope} | Anggota DPD RI Dapil PBD (${sec.memberCode})`;
  sCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF092630' } };
  sCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE6CAA8' } };
  sCell.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(2).height = 20;

  ws.mergeCells('A3:J3');
  const mCell = ws.getCell('A3');
  mCell.value = `${metaLine} | Total ${sec.committee}: ${sec.items.length} temuan (${sec.highUrgencyCount} urgensi tinggi)`;
  mCell.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF415A63' } };
  mCell.alignment = { horizontal: 'left', vertical: 'middle' };
  ws.getRow(3).height = 18;

  const headerRow = ws.getRow(5);
  headerRow.values = [
    'No',
    'Tanggal',
    'Wilayah PBD',
    'Topik',
    'Judul Berita Kendala',
    'Inti Permasalahan / Ringkasan',
    'Sumber Media',
    'Link Berita',
    'Urgensi',
    'Status & Tindak Lanjut',
  ];
  styleHeaderRow(headerRow);

  ws.columns = [
    { width: 5 },
    { width: 13 },
    { width: 22 },
    { width: 20 },
    { width: 38 },
    { width: 44 },
    { width: 20 },
    { width: 36 },
    { width: 11 },
    { width: 28 },
  ];

  if (sec.items.length === 0) {
    const emptyRow = ws.addRow([
      '',
      '',
      '',
      '',
      'Belum ada temuan berita kendala pada komite ini untuk periode/filter terpilih.',
      '',
      '',
      '',
      '',
      '',
    ]);
    ws.mergeCells(`E${emptyRow.number}:J${emptyRow.number}`);
    emptyRow.getCell(5).font = { italic: true, color: { argb: 'FF526B74' } };
    return;
  }

  sec.items.forEach((item, idx) => {
    const statusText = item.staffNotes
      ? `${STATUS_LABELS[item.status]} (${item.staffNotes})`
      : STATUS_LABELS[item.status];
    const row = ws.addRow([
      idx + 1,
      formatDateId(item.publishedAt),
      item.regency,
      item.topicTag,
      item.title,
      item.summary,
      item.sourceName,
      item.sourceUrl || '-',
      item.urgency,
      statusText,
    ]);

    const linkCols: number[] = [];
    if (item.sourceUrl && /^https?:\/\//i.test(item.sourceUrl)) {
      const linkCell = row.getCell(8);
      linkCell.value = { text: item.sourceUrl, hyperlink: item.sourceUrl };
      linkCell.font = {
        name: 'Calibri',
        size: 9.5,
        color: { argb: 'FF0F3D4C' },
        underline: true,
      };
      linkCols.push(8);
    }

    styleDataRow(row, item.urgency, 9, [1, 9], linkCols);
  });
}

export async function exportRadarExcel(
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
  const todayStr = new Date().toISOString().slice(0, 10);
  const metaLine = `Periode: ${periodLabel} | Cakupan: ${filterLabel} | Dicetak: ${formatDateId(new Date().toISOString())}`;

  const wb = new ExcelJS.Workbook();
  wb.creator = 'Kantor Perwakilan DPD RI Provinsi Papua Barat Daya';
  wb.created = new Date();

  if (!committeeOnly) {
    // Sheet 1: Ringkasan Eksekutif (Rekap Komite + Matriks Wilayah x Komite)
    const wsSummary = wb.addWorksheet('Ringkasan Eksekutif');
    wsSummary.columns = [
      { width: 26 },
      { width: 32 },
      { width: 14 },
      { width: 16 },
      { width: 18 },
      { width: 48 },
    ];

    wsSummary.mergeCells('A1:F1');
    const sumTitle = wsSummary.getCell('A1');
    sumTitle.value = 'RINGKASAN EKSEKUTIF REKAP KENDALA DAERAH PER KOMITE';
    sumTitle.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
    sumTitle.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F3D4C' } };
    sumTitle.alignment = { horizontal: 'center', vertical: 'middle' };
    wsSummary.getRow(1).height = 26;

    wsSummary.mergeCells('A2:F2');
    const sumSub = wsSummary.getCell('A2');
    sumSub.value = `Kantor Perwakilan DPD RI Provinsi Papua Barat Daya | ${metaLine}`;
    sumSub.font = { name: 'Calibri', size: 9.5, italic: true, color: { argb: 'FF415A63' } };
    wsSummary.getRow(2).height = 19;

    const komHeader = wsSummary.getRow(4);
    komHeader.values = [
      'Komite DPD RI',
      'Senator Pengampu (PBD)',
      'Total Temuan',
      'Urgensi Tinggi',
      'Terkurasi',
      'Ringkasan Sorotan Utama',
    ];
    styleHeaderRow(komHeader);

    for (const sec of sections) {
      const r = wsSummary.addRow([
        sec.committee,
        `${sec.senatorName} (${sec.memberCode})`,
        sec.items.length,
        sec.highUrgencyCount,
        sec.curatedCount,
        sec.executiveBrief,
      ]);
      r.eachCell((c, col) => {
        c.font = { name: 'Calibri', size: 10, bold: col === 1, color: { argb: 'FF0E2229' } };
        c.alignment = {
          vertical: 'top',
          horizontal: col >= 3 && col <= 5 ? 'center' : 'left',
          wrapText: true,
        };
        c.border = {
          top: { style: 'thin', color: { argb: 'FFE2ECEF' } },
          bottom: { style: 'thin', color: { argb: 'FFE2ECEF' } },
          left: { style: 'thin', color: { argb: 'FFE2ECEF' } },
          right: { style: 'thin', color: { argb: 'FFE2ECEF' } },
        };
      });
    }

    wsSummary.addRow([]);
    const matrixTitleRow = wsSummary.addRow([
      'MATRIKS SEBARAN KENDALA PER WILAYAH PBD & KOMITE',
      '',
      '',
      '',
      '',
      '',
    ]);
    wsSummary.mergeCells(`A${matrixTitleRow.number}:F${matrixTitleRow.number}`);
    matrixTitleRow.getCell(1).font = {
      name: 'Calibri',
      size: 11,
      bold: true,
      color: { argb: 'FF0F3D4C' },
    };

    const matHeader = wsSummary.addRow([
      'Wilayah Administrasi',
      'Komite I',
      'Komite II',
      'Komite III',
      'Komite IV',
      'Total Wilayah',
    ]);
    styleHeaderRow(matHeader);

    for (const reg of RADAR_REGENCIES) {
      const regItems = items.filter((i) => i.regency === reg);
      const countsByKom = RADAR_COMMITTEES.map(
        (k) => regItems.filter((i) => i.committee === k).length
      );
      const r = wsSummary.addRow([reg, ...countsByKom, regItems.length]);
      r.eachCell((c, col) => {
        c.font = { name: 'Calibri', size: 10, bold: col === 6, color: { argb: 'FF0E2229' } };
        c.alignment = { horizontal: col === 1 ? 'left' : 'center', vertical: 'middle' };
        c.border = {
          top: { style: 'thin', color: { argb: 'FFE2ECEF' } },
          bottom: { style: 'thin', color: { argb: 'FFE2ECEF' } },
          left: { style: 'thin', color: { argb: 'FFE2ECEF' } },
          right: { style: 'thin', color: { argb: 'FFE2ECEF' } },
        };
      });
    }

    // Sheet 2: Rekap Semua Komite (Terurut Komite I s.d. IV + Kolom Link Eksplisit)
    const wsAll = wb.addWorksheet('Rekap Semua Komite', {
      views: [{ state: 'frozen', ySplit: 5 }],
    });

    wsAll.mergeCells('A1:L1');
    const titleCell = wsAll.getCell('A1');
    titleCell.value = 'REKAP LENGKAP SCREENING BERITA KENDALA DAERAH (KOMITE I - IV)';
    titleCell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F3D4C' } };
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
    wsAll.getRow(1).height = 26;

    wsAll.mergeCells('A2:L2');
    const subCell = wsAll.getCell('A2');
    subCell.value = 'KANTOR PERWAKILAN DPD RI PROVINSI PAPUA BARAT DAYA (KOTA SORONG)';
    subCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF092630' } };
    subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE6CAA8' } };
    subCell.alignment = { horizontal: 'center', vertical: 'middle' };
    wsAll.getRow(2).height = 20;

    wsAll.mergeCells('A3:L3');
    const metaCell = wsAll.getCell('A3');
    metaCell.value = `${metaLine} | Total Data: ${totalCount} temuan`;
    metaCell.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF415A63' } };
    wsAll.getRow(3).height = 18;

    const allHeaderRow = wsAll.getRow(5);
    allHeaderRow.values = [
      'No',
      'Komite',
      'Senator Pengampu',
      'Tanggal',
      'Wilayah PBD',
      'Topik',
      'Judul Berita Kendala',
      'Inti Permasalahan / Ringkasan',
      'Sumber Media',
      'Link Berita',
      'Urgensi',
      'Status & Tindak Lanjut',
    ];
    styleHeaderRow(allHeaderRow);

    wsAll.columns = [
      { width: 5 },
      { width: 12 },
      { width: 26 },
      { width: 13 },
      { width: 22 },
      { width: 18 },
      { width: 38 },
      { width: 42 },
      { width: 20 },
      { width: 36 },
      { width: 11 },
      { width: 26 },
    ];

    let runningNo = 1;
    for (const sec of sections) {
      const divider = wsAll.addRow([
        `${sec.committee.toUpperCase()} (${sec.senatorName}) | ${sec.shortScope} | ${sec.items.length} temuan`,
      ]);
      wsAll.mergeCells(`A${divider.number}:L${divider.number}`);
      divider.getCell(1).font = {
        name: 'Calibri',
        size: 10,
        bold: true,
        color: { argb: 'FF0F3D4C' },
      };
      divider.getCell(1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFEAF4F6' },
      };
      divider.height = 21;

      for (const item of sec.items) {
        const statusText = item.staffNotes
          ? `${STATUS_LABELS[item.status]} (${item.staffNotes})`
          : STATUS_LABELS[item.status];
        const row = wsAll.addRow([
          runningNo++,
          item.committee,
          item.senatorName,
          formatDateId(item.publishedAt),
          item.regency,
          item.topicTag,
          item.title,
          item.summary,
          item.sourceName,
          item.sourceUrl || '-',
          item.urgency,
          statusText,
        ]);

        const linkCols: number[] = [];
        if (item.sourceUrl && /^https?:\/\//i.test(item.sourceUrl)) {
          const linkCell = row.getCell(10);
          linkCell.value = { text: item.sourceUrl, hyperlink: item.sourceUrl };
          linkCell.font = {
            name: 'Calibri',
            size: 9.5,
            color: { argb: 'FF0F3D4C' },
            underline: true,
          };
          linkCols.push(10);
        }

        styleDataRow(row, item.urgency, 11, [1, 2, 11], linkCols);
      }
    }
  }

  // Sheets Khusus per Komite (Komite I, Komite II, Komite III, Komite IV)
  for (const sec of sections) {
    buildCommitteeSheet(wb, sec, metaLine);
  }

  const buffer = await wb.xlsx.writeBuffer();
  const slugSuffix = committeeOnly
    ? (committeeOnly as IssueRadarCommittee).replace(/\s+/g, '-')
    : 'Per-Komite';
  triggerExcelDownload(buffer, `Rekap-Kendala-${slugSuffix}-DPD-PBD-${todayStr}.xlsx`);
}
