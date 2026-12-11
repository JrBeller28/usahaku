import { useState } from 'react';
import { ChevronDown, ChevronRight, FileSpreadsheet, Target } from 'lucide-react';
import { formatPercent, formatRupiah } from '../lib/format.ts';
import type {
  CostSlice,
  ProfitLossReport,
  TopProductPerformance,
  TrendBucket,
} from '../lib/profitAnalyzer.ts';
import {
  CostCompositionDonut,
  TopProductsBarChart,
  TrendComparisonChart,
} from './Charts.tsx';

interface ReportsViewProps {
  businessName: string;
  report: ProfitLossReport;
  trend: TrendBucket[];
  costSlices: CostSlice[];
  topProducts: TopProductPerformance[];
  onOpenExport: () => void;
}

export function ReportsView({
  businessName,
  report,
  trend,
  costSlices,
  topProducts,
  onOpenExport,
}: ReportsViewProps) {
  const [expensesExpanded, setExpensesExpanded] = useState(true);

  const shareOfNetSales = (amount: number) =>
    report.netSales > 0 ? formatPercent((amount / report.netSales) * 100) : '0,0%';

  return (
    <div className="space-y-6">
      {/* Formal Accounting Profit & Loss Statement */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#132136]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 sm:px-6 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold tracking-tight">Laporan Laba Rugi</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {businessName || 'Usaha Saya'} · {report.periodLabel}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenExport}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#0F2744] px-4 text-xs font-semibold text-white transition hover:bg-[#18365B] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Ekspor Excel (.xlsx)
          </button>
        </div>

        <div className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
          <div className="grid grid-cols-12 bg-[#F8FAFC] px-5 py-2.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase sm:px-6 dark:bg-[#0E1A2B] dark:text-slate-400">
            <span className="col-span-6 sm:col-span-7">Pos Keuangan</span>
            <span className="col-span-4 text-right sm:col-span-3">Nominal</span>
            <span className="col-span-2 text-right">% Omzet</span>
          </div>

          <LedgerRow
            label="Penjualan Kotor"
            amount={report.grossSales}
            ratio={shareOfNetSales(report.grossSales)}
          />
          <LedgerRow
            label="Diskon Penjualan"
            amount={-report.totalDiscount}
            ratio={shareOfNetSales(-report.totalDiscount)}
            muted
          />
          <LedgerRow
            label="Penjualan Bersih (Omzet)"
            amount={report.netSales}
            ratio={report.netSales > 0 ? '100,0%' : '0,0%'}
            subtotal
          />
          <LedgerRow
            label="Total HPP (Modal Terkunci)"
            amount={-report.totalHpp}
            ratio={shareOfNetSales(-report.totalHpp)}
            muted
          />
          <LedgerRow
            label="Laba Kotor"
            amount={report.grossProfit}
            ratio={formatPercent(report.grossMarginPercent)}
            subtotal
          />

          {/* Expandable Operating Expenses Breakdown */}
          <div>
            <button
              type="button"
              onClick={() => setExpensesExpanded((v) => !v)}
              aria-expanded={expensesExpanded}
              className="grid w-full grid-cols-12 items-center px-5 py-3.5 text-left transition hover:bg-slate-50 sm:px-6 dark:hover:bg-slate-800/40"
            >
              <span className="col-span-6 inline-flex items-center gap-1.5 font-medium text-slate-700 sm:col-span-7 dark:text-slate-200">
                {expensesExpanded ? (
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                ) : (
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                )}
                <span>Beban Operasional ({report.expensesByCategory.length} kategori)</span>
              </span>
              <span className="font-num col-span-4 text-right font-medium text-slate-700 sm:col-span-3 dark:text-slate-200">
                {formatRupiah(-report.totalExpenses)}
              </span>
              <span className="font-num col-span-2 text-right text-xs text-slate-500 dark:text-slate-400">
                {shareOfNetSales(-report.totalExpenses)}
              </span>
            </button>

            {expensesExpanded && report.expensesByCategory.length > 0 && (
              <div className="bg-[#FAFBFD] dark:bg-[#0E1A2B]/60">
                {report.expensesByCategory.map((cat) => (
                  <div
                    key={cat.category}
                    className="grid grid-cols-12 items-center border-t border-slate-100/80 px-5 py-2.5 text-xs sm:px-6 dark:border-slate-800/70"
                  >
                    <span className="col-span-6 flex items-center gap-2 pl-5 text-slate-600 sm:col-span-7 dark:text-slate-300">
                      <span
                        className="h-2 w-2 shrink-0 rounded-xs"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="truncate">
                        {cat.label} ({cat.count})
                      </span>
                    </span>
                    <span className="font-num col-span-4 text-right text-slate-600 sm:col-span-3 dark:text-slate-300">
                      {formatRupiah(-cat.amount)}
                    </span>
                    <span className="font-num col-span-2 text-right text-slate-400">
                      {shareOfNetSales(-cat.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Net Profit Final Line */}
          <div className="grid grid-cols-12 items-center bg-[#0F2744] px-5 py-4 text-white sm:px-6 dark:bg-[#193252]">
            <span className="col-span-6 text-sm font-bold tracking-tight sm:col-span-7">
              Laba Bersih
            </span>
            <span
              className={`font-num col-span-4 text-right text-base font-bold sm:col-span-3 ${
                report.netProfit >= 0 ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {formatRupiah(report.netProfit)}
            </span>
            <span
              className={`font-num col-span-2 text-right text-xs font-semibold ${
                report.netProfit >= 0 ? 'text-emerald-200' : 'text-rose-200'
              }`}
            >
              {formatPercent(report.netMarginPercent)}
            </span>
          </div>
        </div>
      </section>

      {/* Break-Even Point (BEP Omzet) Card */}
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6 dark:border-slate-800 dark:bg-[#132136]">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E6EBF2] text-[#0F2744] dark:bg-[#1C3252] dark:text-[#60A5FA]">
            <Target className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold">Titik Impas (BEP Omzet)</h3>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Estimasi omzet minimum untuk menutup seluruh beban operasional berdasarkan rasio
              margin kotor ({formatPercent(report.grossMarginPercent)}).
            </p>
          </div>
        </div>

        <div className="text-left sm:text-right">
          <p className="font-num text-xl font-bold text-[#0F2744] dark:text-white">
            {report.bepRevenue !== null ? formatRupiah(report.bepRevenue) : 'Belum terhitung'}
          </p>
          <p
            className={`text-xs font-medium ${
              report.bepGap === null
                ? 'text-slate-500 dark:text-slate-400'
                : report.bepGap >= 0
                  ? 'text-[#0E8A5F] dark:text-emerald-400'
                  : 'text-[#B45309] dark:text-amber-400'
            }`}
          >
            {report.bepGap === null
              ? 'Butuh margin kotor positif'
              : report.bepGap >= 0
                ? `Melampaui BEP sebesar ${formatRupiah(report.bepGap)}`
                : `Kurang ${formatRupiah(Math.abs(report.bepGap))} menuju BEP`}
          </p>
        </div>
      </section>

      {/* Chart 1: Trend Comparison */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#132136]">
        <h3 className="text-base font-bold tracking-tight">
          Perbandingan Omzet, HPP + Beban, dan Laba
        </h3>
        <p className="mt-0.5 mb-4 text-xs text-slate-500 dark:text-slate-400">
          Sentuh atau arahkan kursor pada kolom periode untuk detail angka Rupiah
        </p>
        <TrendComparisonChart data={trend} />
      </section>

      {/* Chart 2 & Chart 3 */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#132136]">
          <h3 className="text-base font-bold tracking-tight">Komposisi Biaya</h3>
          <p className="mt-0.5 mb-5 text-xs text-slate-500 dark:text-slate-400">
            Proporsi total HPP dibanding masing-masing kategori beban usaha
          </p>
          <CostCompositionDonut slices={costSlices} />
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#132136]">
          <h3 className="text-base font-bold tracking-tight">Top Produk Paling Menguntungkan</h3>
          <p className="mt-0.5 mb-5 text-xs text-slate-500 dark:text-slate-400">
            Kontribusi laba kotor bersih setelah alokasi diskon transaksi
          </p>
          <TopProductsBarChart items={topProducts} />
        </section>
      </div>
    </div>
  );
}

function LedgerRow({
  label,
  amount,
  ratio,
  subtotal = false,
  muted = false,
}: {
  label: string;
  amount: number;
  ratio: string;
  subtotal?: boolean;
  muted?: boolean;
}) {
  return (
    <div
      className={`grid grid-cols-12 items-center px-5 py-3.5 sm:px-6 ${
        subtotal ? 'bg-[#F3F5F9]/80 font-semibold dark:bg-[#0E1A2B]' : ''
      }`}
    >
      <span
        className={`col-span-6 sm:col-span-7 ${
          muted ? 'text-slate-600 dark:text-slate-300' : 'text-[#0F172A] dark:text-white'
        }`}
      >
        {label}
      </span>
      <span
        className={`font-num col-span-4 text-right sm:col-span-3 ${
          subtotal
            ? amount < 0
              ? 'text-[#BE123C] dark:text-rose-400'
              : 'text-[#0F172A] dark:text-white'
            : muted
              ? 'text-slate-600 dark:text-slate-300'
              : 'text-[#0F172A] dark:text-white'
        }`}
      >
        {formatRupiah(amount)}
      </span>
      <span className="font-num col-span-2 text-right text-xs text-slate-500 dark:text-slate-400">
        {ratio}
      </span>
    </div>
  );
}
