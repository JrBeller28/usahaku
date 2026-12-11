import { strToU8, zipSync } from 'fflate';
import {
  EXPENSE_CATEGORY_LABELS,
  PAYMENT_METHOD_LABELS,
  type ExpenseTransaction,
  type ExportSheetSelection,
  type Ingredient,
  type PeriodFilter,
  type Product,
  type SaleTransaction,
} from '../types/business.ts';
import { formatDateId } from './format.ts';
import { getMarginHealth } from './hppCalculator.ts';
import { computeProfitLossReport, filterByPeriod } from './profitAnalyzer.ts';
import { getUnitShortLabel } from './unitConverter.ts';

type CellStyleIndex =
  | 0 // normal text
  | 1 // title banner (navy dark text bold 14pt)
  | 2 // subtitle muted 10pt
  | 3 // table header (navy #0F2744 bg, white bold)
  | 4 // currency (#,##0)
  | 5 // percentage (0.0%)
  | 6 // bold text
  | 7 // bold currency (subtotal/highlight row)
  | 8 // bold percentage
  | 9; // integer count (#,##0.##)

interface SheetCell {
  value: string | number;
  type: 's' | 'n';
  style: CellStyleIndex;
}

interface SheetDefinition {
  name: string;
  colWidths: number[];
  rows: SheetCell[][];
}

export interface BuildWorkbookParams {
  businessName: string;
  period: PeriodFilter;
  selection: ExportSheetSelection;
  ingredients: Ingredient[];
  products: Product[];
  sales: SaleTransaction[];
  expenses: ExpenseTransaction[];
  now?: Date;
}

const FORMULA_TRIGGER = /^[=+\-@\t\r]/;

/**
 * Neutralizes spreadsheet formula injection (CSV/Excel DDE) by prefixing cells
 * that start with =, +, -, @, tab, or carriage return with a leading apostrophe.
 */
export function sanitizeSpreadsheetText(raw: string): string {
  const cleaned = String(raw ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  if (FORMULA_TRIGGER.test(cleaned)) {
    return `'${cleaned}`;
  }
  return cleaned;
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function txt(value: string, style: CellStyleIndex = 0): SheetCell {
  return { value: sanitizeSpreadsheetText(value), type: 's', style };
}

function num(value: number, style: CellStyleIndex = 4): SheetCell {
  const safe = Number.isFinite(value) ? value : 0;
  return { value: safe, type: 'n', style };
}

function pct(percentValue: number, style: CellStyleIndex = 5): SheetCell {
  const safe = Number.isFinite(percentValue) ? percentValue / 100 : 0;
  return { value: safe, type: 'n', style };
}

function colLetter(colIndexZeroBased: number): string {
  let index = colIndexZeroBased + 1;
  let result = '';
  while (index > 0) {
    const rem = (index - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    index = Math.floor((index - 1) / 26);
  }
  return result;
}

function buildWorksheetXml(sheet: SheetDefinition): string {
  const colsXml = sheet.colWidths
    .map(
      (width, i) =>
        `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`
    )
    .join('');

  const rowsXml = sheet.rows
    .map((cells, rIdx) => {
      const rowNum = rIdx + 1;
      const cellsXml = cells
        .map((cell, cIdx) => {
          const ref = `${colLetter(cIdx)}${rowNum}`;
          if (cell.type === 'n') {
            return `<c r="${ref}" s="${cell.style}"><v>${cell.value}</v></c>`;
          }
          return `<c r="${ref}" t="inlineStr" s="${cell.style}"><is><t xml:space="preserve">${escapeXml(
            String(cell.value)
          )}</t></is></c>`;
        })
        .join('');
      const heightAttr = rIdx === 0 ? ' ht="24" customHeight="1"' : '';
      return `<row r="${rowNum}"${heightAttr}>${cellsXml}</row>`;
    })
    .join('');

  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<sheetViews><sheetView workbookViewId="0"/></sheetViews>` +
    `<sheetFormatPr defaultRowHeight="19"/>` +
    `<cols>${colsXml}</cols>` +
    `<sheetData>${rowsXml}</sheetData>` +
    `</worksheet>`
  );
}

function buildStylesXml(): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="3">
    <numFmt numFmtId="164" formatCode="&quot;Rp &quot;#,##0;&quot;-Rp &quot;#,##0;&quot;Rp &quot;0"/>
    <numFmt numFmtId="165" formatCode="0.0%"/>
    <numFmt numFmtId="166" formatCode="#,##0.##"/>
  </numFmts>
  <fonts count="4">
    <font><sz val="10"/><color rgb="FF0F172A"/><name val="Calibri"/></font>
    <font><b/><sz val="14"/><color rgb="FF0F2744"/><name val="Calibri"/></font>
    <font><sz val="10"/><color rgb="FF475569"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF0F2744"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFE6EBF2"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFCBD5E1"/></left>
      <right style="thin"><color rgb="FFCBD5E1"/></right>
      <top style="thin"><color rgb="FFCBD5E1"/></top>
      <bottom style="thin"><color rgb="FFCBD5E1"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="10">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="2" fillId="0" borderId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" horizontal="left"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" horizontal="right"/></xf>
    <xf numFmtId="165" fontId="0" fillId="0" borderId="1" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" horizontal="right"/></xf>
    <xf numFmtId="0" fontId="1" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="164" fontId="0" fillId="3" borderId="1" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" horizontal="right"/></xf>
    <xf numFmtId="165" fontId="0" fillId="3" borderId="1" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" horizontal="right"/></xf>
    <xf numFmtId="166" fontId="0" fillId="0" borderId="1" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" horizontal="right"/></xf>
  </cellXfs>
</styleSheet>`;
}

export function buildLabaKuWorkbookBytes(params: BuildWorkbookParams): Uint8Array {
  const now = params.now ?? new Date();
  const storeTitle = params.businessName.trim() || 'Usaha Saya';
  const report = computeProfitLossReport(params.sales, params.expenses, params.period, now);
  const periodSales = filterByPeriod(params.sales, params.period, now);
  const periodExpenses = filterByPeriod(params.expenses, params.period, now);
  const generatedLabel = `Diekspor pada ${formatDateId(now.getTime())} · Periode: ${report.periodLabel}`;

  const sheets: SheetDefinition[] = [];

  if (params.selection.summary) {
    const rows: SheetCell[][] = [
      [txt(`${storeTitle} — Ringkasan Laba Rugi`, 1)],
      [txt(generatedLabel, 2)],
      [],
      [txt('Pos Laporan Keuangan', 3), txt('Nominal (Rp)', 3), txt('% terhadap Omzet', 3)],
      [txt('Penjualan Kotor'), num(report.grossSales), pct(report.netSales > 0 ? (report.grossSales / report.netSales) * 100 : 0)],
      [txt('Diskon Penjualan'), num(-report.totalDiscount), pct(report.netSales > 0 ? (-report.totalDiscount / report.netSales) * 100 : 0)],
      [txt('Penjualan Bersih (Omzet)', 0), num(report.netSales, 7), pct(report.netSales > 0 ? 100 : 0, 8)],
      [txt('Total HPP (Modal Terkunci)'), num(-report.totalHpp), pct(report.netSales > 0 ? (-report.totalHpp / report.netSales) * 100 : 0)],
      [txt('Laba Kotor'), num(report.grossProfit, 7), pct(report.grossMarginPercent, 8)],
      ...report.expensesByCategory.map((cat) => [
        txt(`Beban: ${cat.label}`),
        num(-cat.amount),
        pct(report.netSales > 0 ? (-cat.amount / report.netSales) * 100 : 0),
      ]),
      [txt('Total Beban Operasional'), num(-report.totalExpenses, 7), pct(report.netSales > 0 ? (-report.totalExpenses / report.netSales) * 100 : 0, 8)],
      [txt('LABA BERSIH'), num(report.netProfit, 7), pct(report.netMarginPercent, 8)],
      [],
      [txt('Indikator Tambahan', 3), txt('Nilai', 3), txt('Keterangan', 3)],
      [
        txt('Titik Impas (BEP Omzet)'),
        report.bepRevenue !== null ? num(report.bepRevenue) : txt('Belum terhitung'),
        txt(report.bepRevenue === null ? 'Margin kotor harus positif' : 'Estimasi omzet penutup beban usaha'),
      ],
      [txt('Jumlah Transaksi Penjualan'), num(report.totalSalesCount, 9), txt('Transaksi selesai')],
      [txt('Total Unit Terjual'), num(report.totalUnitsSold, 9), txt('Akumulasi seluruh item')],
      [txt('Jumlah Catatan Beban'), num(report.totalExpensesCount, 9), txt('Pengeluaran operasional')],
    ];
    sheets.push({
      name: 'Ringkasan Laba Rugi',
      colWidths: [34, 22, 26],
      rows,
    });
  }

  if (params.selection.products) {
    const rows: SheetCell[][] = [
      [txt(`${storeTitle} — Daftar HPP Produk`, 1)],
      [txt(generatedLabel, 2)],
      [],
      [
        txt('Nama Produk', 3),
        txt('Kategori', 3),
        txt('Mode', 3),
        txt('Satuan', 3),
        txt('HPP / Unit', 3),
        txt('Harga Jual', 3),
        txt('Komisi', 3),
        txt('Laba / Unit', 3),
        txt('Margin', 3),
        txt('Markup', 3),
        txt('Kesehatan Margin', 3),
        txt('Status', 3),
      ],
      ...params.products.map((p) => {
        const health = getMarginHealth(p.marginPercent);
        return [
          txt(p.name),
          txt(p.category || '-'),
          txt(p.mode === 'RECIPE' ? 'Resep' : 'Beli-Jual'),
          txt(p.unitLabel),
          num(p.hppPerUnit),
          num(p.sellingPrice),
          pct(p.commissionPercent),
          num(p.profitPerUnit),
          pct(p.marginPercent),
          pct(p.markupPercent),
          txt(health.shortLabel),
          txt(p.isActive ? 'Aktif' : 'Nonaktif'),
        ];
      }),
    ];
    sheets.push({
      name: 'Daftar HPP Produk',
      colWidths: [28, 16, 12, 10, 16, 16, 10, 16, 11, 11, 16, 11],
      rows,
    });
  }

  if (params.selection.ingredients) {
    const rows: SheetCell[][] = [
      [txt(`${storeTitle} — Master Bahan Baku`, 1)],
      [txt(generatedLabel, 2)],
      [],
      [
        txt('Nama Bahan', 3),
        txt('Kategori', 3),
        txt('Pemasok', 3),
        txt('Harga Beli', 3),
        txt('Isi Kemasan', 3),
        txt('Satuan Beli', 3),
        txt('Satuan Dasar', 3),
        txt('Biaya / Satuan Dasar', 3),
      ],
      ...params.ingredients.map((ing) => [
        txt(ing.name),
        txt(ing.category || '-'),
        txt(ing.supplier || '-'),
        num(ing.purchasePrice),
        num(ing.packageQty, 9),
        txt(getUnitShortLabel(ing.purchaseUnit)),
        txt(getUnitShortLabel(ing.baseUnit)),
        num(ing.costPerBaseUnit),
      ]),
    ];
    sheets.push({
      name: 'Master Bahan Baku',
      colWidths: [28, 18, 22, 16, 14, 13, 14, 22],
      rows,
    });
  }

  if (params.selection.sales) {
    const rows: SheetCell[][] = [
      [txt(`${storeTitle} — Transaksi Penjualan`, 1)],
      [txt(generatedLabel, 2)],
      [],
      [
        txt('Tanggal', 3),
        txt('Rincian Item', 3),
        txt('Total Qty', 3),
        txt('Subtotal', 3),
        txt('Diskon', 3),
        txt('Total Bayar', 3),
        txt('HPP Terkunci', 3),
        txt('Laba Kotor', 3),
        txt('Metode Bayar', 3),
        txt('Catatan', 3),
      ],
      ...periodSales.map((s) => {
        const itemSummary = s.items
          .map((i) => `${i.productName} (${i.qty} ${i.unitLabel})`)
          .join(', ');
        const totalQty = s.items.reduce((sum, i) => sum + i.qty, 0);
        return [
          txt(formatDateId(s.transactionDate)),
          txt(itemSummary),
          num(totalQty, 9),
          num(s.subtotal),
          num(s.discount),
          num(s.totalAmount),
          num(s.totalHpp),
          num(s.grossProfit),
          txt(PAYMENT_METHOD_LABELS[s.paymentMethod]),
          txt(s.notes || '-'),
        ];
      }),
    ];
    sheets.push({
      name: 'Transaksi Penjualan',
      colWidths: [15, 38, 11, 16, 14, 16, 16, 16, 15, 24],
      rows,
    });
  }

  if (params.selection.expenses) {
    const rows: SheetCell[][] = [
      [txt(`${storeTitle} — Beban Operasional`, 1)],
      [txt(generatedLabel, 2)],
      [],
      [
        txt('Tanggal', 3),
        txt('Kategori', 3),
        txt('Deskripsi', 3),
        txt('Nominal', 3),
        txt('Metode Bayar', 3),
        txt('Catatan', 3),
      ],
      ...periodExpenses.map((e) => [
        txt(formatDateId(e.transactionDate)),
        txt(EXPENSE_CATEGORY_LABELS[e.category]),
        txt(e.description),
        num(e.amount),
        txt(PAYMENT_METHOD_LABELS[e.paymentMethod]),
        txt(e.notes || '-'),
      ]),
    ];
    sheets.push({
      name: 'Beban Operasional',
      colWidths: [15, 18, 32, 18, 15, 26],
      rows,
    });
  }

  if (sheets.length === 0) {
    throw new Error('Pilih minimal satu worksheet untuk diekspor.');
  }

  const contentTypesOverrides = sheets
    .map(
      (_, i) =>
        `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    )
    .join('');

  const workbookSheetsXml = sheets
    .map(
      (s, i) =>
        `<sheet name="${escapeXml(s.name.slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`
    )
    .join('');

  const workbookRelsXml = sheets
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
    )
    .join('');

  const styleRelId = `rId${sheets.length + 1}`;

  const files: Record<string, Uint8Array> = {
    '[Content_Types].xml': strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
        `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
        `<Default Extension="xml" ContentType="application/xml"/>` +
        `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
        `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
        contentTypesOverrides +
        `</Types>`
    ),
    '_rels/.rels': strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
        `</Relationships>`
    ),
    'xl/workbook.xml': strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
        `<sheets>${workbookSheetsXml}</sheets>` +
        `</workbook>`
    ),
    'xl/_rels/workbook.xml.rels': strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
        `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
        workbookRelsXml +
        `<Relationship Id="${styleRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
        `</Relationships>`
    ),
    'xl/styles.xml': strToU8(buildStylesXml()),
  };

  sheets.forEach((sheet, i) => {
    files[`xl/worksheets/sheet${i + 1}.xml`] = strToU8(buildWorksheetXml(sheet));
  });

  return zipSync(files, { level: 6 });
}

export function buildExportFileName(businessName: string, period: PeriodFilter, now = new Date()): string {
  const slug = (businessName.trim() || 'labaku')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 30) || 'labaku';
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `LabaKu_${slug}_${period.toLowerCase()}_${y}${m}${d}.xlsx`;
}

const XLSX_MIME =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export function downloadXlsxFile(bytes: Uint8Array, fileName: string): void {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: XLSX_MIME });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function shareXlsxFile(
  bytes: Uint8Array,
  fileName: string,
  title: string
): Promise<'shared' | 'unsupported' | 'cancelled'> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const file = new File([copy], fileName, { type: XLSX_MIME });
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title,
        text: 'Laporan keuangan dan HPP dari LabaKu.',
        files: [file],
      });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
      return 'unsupported';
    }
  }
  return 'unsupported';
}
