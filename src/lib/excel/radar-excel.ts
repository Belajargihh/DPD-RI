import ExcelJS from 'exceljs';
import type { IssueRadarItem, IssueRadarStatus } from '@/types/portal';
import { RADAR_COMMITTEES, RADAR_REGENCIES } from '@/lib/radar/classifier';

const STATUS_LABELS: Record<IssueRadarStatus, string> = {
  baru: 'Perlu Ditinjau',
  aspirasi: 'Bahan Aspirasi',
  ditindaklanjuti: 'Diteruskan ke Senator',
  diabaikan: 'Diabaikan',
};

const SOURCE_TYPE_LABELS: Record<IssueRadarItem['sourceType'], string> = {
  berita_rss: 'Berita RSS',
  sosmed_clip: 'Klip Sosmed',
  youtube: 'YouTube',
  laporan_staf: 'Catatan Staf',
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

export async function exportRadarExcel(items: IssueRadarItem[], filterLabel = 'Semua Isu') {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Kantor Perwakilan DPD RI Provinsi Papua Barat Daya';
  wb.created = new Date();

  const todayStr = new Date().toISOString().slice(0, 10);

  // Sheet 1: Daftar Lengkap Radar Isu & Aspirasi
  const ws = wb.addWorksheet('Daftar Radar Isu', {
    views: [{ state: 'frozen', ySplit: 5 }],
  });

  ws.mergeCells('A1:K1');
  const titleCell = ws.getCell('A1');
  titleCell.value = 'REKAP RADAR ISU & ASPIRASI PUBLIK DAERAH';
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F3D4C' } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(1).height = 28;

  ws.mergeCells('A2:K2');
  const subCell = ws.getCell('A2');
  subCell.value = 'KANTOR PERWAKILAN DPD RI PROVINSI PAPUA BARAT DAYA (KOTA SORONG)';
  subCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF092630' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE6CAA8' } };
  subCell.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(2).height = 20;

  ws.mergeCells('A3:K3');
  const metaCell = ws.getCell('A3');
  metaCell.value = `Filter: ${filterLabel} | Total Data: ${items.length} isu | Dicetak: ${formatDateId(new Date().toISOString())}`;
  metaCell.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF415A63' } };
  metaCell.alignment = { horizontal: 'left', vertical: 'middle' };
  ws.getRow(3).height = 18;

  const headers = [
    'No',
    'Tanggal',
    'Sumber',
    'Jenis',
    'Judul Isu / Berita',
    'Ringkasan Eksekutif',
    'Wilayah PBD',
    'Komite',
    'Senator Terkait',
    'Urgensi',
    'Status & Catatan Staf',
  ];

  const headerRow = ws.getRow(5);
  headerRow.values = headers;
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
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

  ws.columns = [
    { width: 5 },
    { width: 13 },
    { width: 22 },
    { width: 14 },
    { width: 38 },
    { width: 42 },
    { width: 22 },
    { width: 12 },
    { width: 28 },
    { width: 11 },
    { width: 28 },
  ];

  items.forEach((item, idx) => {
    const statusText = item.staffNotes
      ? `${STATUS_LABELS[item.status]} (${item.staffNotes})`
      : STATUS_LABELS[item.status];
    const row = ws.addRow([
      idx + 1,
      formatDateId(item.publishedAt),
      item.sourceName,
      SOURCE_TYPE_LABELS[item.sourceType],
      item.title,
      item.summary,
      item.regency,
      item.committee,
      item.senatorName,
      item.urgency,
      statusText,
    ]);

    if (item.sourceUrl) {
      const titleCol = row.getCell(5);
      titleCol.value = { text: item.title, hyperlink: item.sourceUrl };
      titleCol.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F3D4C' }, underline: true };
    }

    row.eachCell((cell, colNumber) => {
      if (colNumber !== 5 || !item.sourceUrl) {
        cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF0E2229' } };
      }
      cell.alignment = {
        vertical: 'top',
        horizontal: colNumber === 1 || colNumber === 8 || colNumber === 10 ? 'center' : 'left',
        wrapText: true,
      };
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2ECEF' } },
        bottom: { style: 'thin', color: { argb: 'FFE2ECEF' } },
        left: { style: 'thin', color: { argb: 'FFE2ECEF' } },
        right: { style: 'thin', color: { argb: 'FFE2ECEF' } },
      };
    });

    const urgencyCell = row.getCell(10);
    if (item.urgency === 'Tinggi') {
      urgencyCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
      urgencyCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFB91C1C' } };
    } else if (item.urgency === 'Sedang') {
      urgencyCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
      urgencyCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFB45309' } };
    }
  });

  // Sheet 2: Ringkasan per Wilayah & Komite
  const wsSummary = wb.addWorksheet('Ringkasan Wilayah & Komite');
  wsSummary.columns = [{ width: 32 }, { width: 16 }, { width: 22 }];

  wsSummary.addRow(['RINGKASAN SEBARAN ISU PER WILAYAH PAPUA BARAT DAYA', '', '']);
  wsSummary.mergeCells('A1:C1');
  wsSummary.getCell('A1').font = { bold: true, size: 12, color: { argb: 'FF0F3D4C' } };

  const regHeader = wsSummary.addRow(['Wilayah Administrasi', 'Total Isu', 'Bahan Aspirasi / Diteruskan']);
  regHeader.eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF092630' } };
  });

  for (const reg of RADAR_REGENCIES) {
    const matched = items.filter((i) => i.regency === reg);
    const curated = matched.filter(
      (i) => i.status === 'aspirasi' || i.status === 'ditindaklanjuti'
    );
    wsSummary.addRow([reg, matched.length, curated.length]);
  }

  wsSummary.addRow([]);
  const komTitleRow = wsSummary.addRow(['RINGKASAN PEMETAAN PER KOMITE DPD RI', '', '']);
  wsSummary.mergeCells(`A${komTitleRow.number}:C${komTitleRow.number}`);
  wsSummary.getCell(`A${komTitleRow.number}`).font = {
    bold: true,
    size: 12,
    color: { argb: 'FF0F3D4C' },
  };

  const komHeader = wsSummary.addRow(['Komite DPD RI', 'Total Isu', 'Urgensi Tinggi']);
  komHeader.eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF092630' } };
  });

  for (const kom of RADAR_COMMITTEES) {
    const matched = items.filter((i) => i.committee === kom);
    const urgent = matched.filter((i) => i.urgency === 'Tinggi');
    wsSummary.addRow([kom, matched.length, urgent.length]);
  }

  const buffer = await wb.xlsx.writeBuffer();
  triggerExcelDownload(buffer, `Radar-Isu-Aspirasi-DPD-PBD-${todayStr}.xlsx`);
}
