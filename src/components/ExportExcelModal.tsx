import { useEffect, useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Share2, X } from 'lucide-react';
import { PERIOD_LABELS, PERIOD_OPTIONS } from '../lib/format.ts';
import { filterByPeriod } from '../lib/profitAnalyzer.ts';
import {
  buildExportFileName,
  buildLabaKuWorkbookBytes,
  downloadXlsxFile,
  shareXlsxFile,
} from '../lib/xlsxExporter.ts';
import type {
  ExpenseTransaction,
  ExportSheetSelection,
  Ingredient,
  PeriodFilter,
  Product,
  SaleTransaction,
} from '../types/business.ts';

interface ExportExcelModalProps {
  open: boolean;
  defaultPeriod: PeriodFilter;
  businessName: string;
  ingredients: Ingredient[];
  products: Product[];
  sales: SaleTransaction[];
  expenses: ExpenseTransaction[];
  onClose: () => void;
  onNotify: (tone: 'success' | 'error' | 'info', text: string) => void;
}

const DEFAULT_SHEETS: ExportSheetSelection = {
  summary: true,
  products: true,
  ingredients: true,
  sales: true,
  expenses: true,
};

export function ExportExcelModal({
  open,
  defaultPeriod,
  businessName,
  ingredients,
  products,
  sales,
  expenses,
  onClose,
  onNotify,
}: ExportExcelModalProps) {
  const [period, setPeriod] = useState<PeriodFilter>(defaultPeriod);
  const [selection, setSelection] = useState<ExportSheetSelection>(DEFAULT_SHEETS);
  const [busyMode, setBusyMode] = useState<'download' | 'share' | null>(null);

  useEffect(() => {
    if (!open) return;
    setPeriod(defaultPeriod);
    setSelection(DEFAULT_SHEETS);
    setBusyMode(null);
  }, [open, defaultPeriod]);

  const periodSalesCount = useMemo(() => filterByPeriod(sales, period).length, [sales, period]);
  const periodExpensesCount = useMemo(
    () => filterByPeriod(expenses, period).length,
    [expenses, period]
  );

  if (!open) return null;

  const selectedCount = Object.values(selection).filter(Boolean).length;

  const sheetItems: { key: keyof ExportSheetSelection; label: string; detail: string }[] = [
    { key: 'summary', label: 'Ringkasan Laba Rugi', detail: 'Laba kotor, beban, laba bersih & BEP' },
    { key: 'products', label: 'Daftar HPP Produk', detail: `${products.length} produk terdaftar` },
    {
      key: 'ingredients',
      label: 'Master Bahan Baku',
      detail: `${ingredients.length} bahan & biaya dasar`,
    },
    {
      key: 'sales',
      label: 'Transaksi Penjualan',
      detail: `${periodSalesCount} transaksi pada periode ini`,
    },
    {
      key: 'expenses',
      label: 'Beban Operasional',
      detail: `${periodExpensesCount} catatan pada periode ini`,
    },
  ];

  const handleExport = async (mode: 'download' | 'share') => {
    if (selectedCount === 0) {
      onNotify('error', 'Pilih minimal satu worksheet untuk diekspor.');
      return;
    }
    setBusyMode(mode);
    try {
      const now = new Date();
      const bytes = buildLabaKuWorkbookBytes({
        businessName,
        period,
        selection,
        ingredients,
        products,
        sales,
        expenses,
        now,
      });
      const fileName = buildExportFileName(businessName, period, now);

      if (mode === 'download') {
        downloadXlsxFile(bytes, fileName);
        onNotify('success', `File ${fileName} berhasil diunduh.`);
        onClose();
      } else {
        const result = await shareXlsxFile(bytes, fileName, `Laporan Keuangan ${businessName}`);
        if (result === 'shared') {
          onNotify('success', 'Laporan Excel siap dibagikan.');
          onClose();
        } else if (result === 'unsupported') {
          downloadXlsxFile(bytes, fileName);
          onNotify(
            'info',
            `Peramban ini tidak mendukung berbagi file langsung. File ${fileName} diunduh ke perangkat.`
          );
          onClose();
        }
      }
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Gagal membuat file Excel.');
    } finally {
      setBusyMode(null);
    }
  };

  return (
    <div
      className="animate-backdrop fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-[2px] p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busyMode) onClose();
      }}
    >
      <div className="animate-sheet-up pb-safe max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-slate-800 dark:bg-[#132136]">
        <div className="flex justify-center pt-3 pb-0.5 sm:hidden">
          <span className="h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="h-5 w-5 text-[#0E8A5F] dark:text-emerald-400" />
            <h2 id="export-modal-title" className="text-base font-bold">
              Ekspor Laporan Excel (.xlsx)
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busyMode !== null}
            aria-label="Tutup dialog ekspor"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div>
            <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
              Periode Laporan &amp; Transaksi
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PERIOD_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setPeriod(opt)}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    period === opt
                      ? 'bg-[#0F2744] text-white dark:bg-[#2563EB]'
                      : 'border border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  {PERIOD_LABELS[opt]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
              Pilih Worksheet ({selectedCount}/5)
            </p>
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
              {sheetItems.map((item) => (
                <li key={item.key}>
                  <label className="flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <input
                      type="checkbox"
                      checked={selection[item.key]}
                      onChange={(e) =>
                        setSelection((prev) => ({ ...prev, [item.key]: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-[#0F2744]"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{item.label}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{item.detail}</p>
                    </div>
                  </label>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Mencantumkan nama usaha <strong>{businessName || 'Usaha Saya'}</strong>, format Rupiah
            &amp; persentase, serta sanitasi otomatis terhadap formula berbahaya.
          </p>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              disabled={busyMode !== null || selectedCount === 0}
              onClick={() => handleExport('download')}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#0F2744] px-4 text-sm font-semibold text-white transition hover:bg-[#18365B] disabled:opacity-55 dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
            >
              <Download className="h-4 w-4" />
              {busyMode === 'download' ? 'Memproses...' : 'Simpan ke Perangkat'}
            </button>
            <button
              type="button"
              disabled={busyMode !== null || selectedCount === 0}
              onClick={() => handleExport('share')}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-[#0F2744] transition hover:bg-slate-50 disabled:opacity-55 dark:border-slate-700 dark:bg-[#0E1A2B] dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <Share2 className="h-4 w-4" />
              {busyMode === 'share' ? 'Menyiapkan...' : 'Bagikan .xlsx'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
