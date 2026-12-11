import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  ChevronRight,
  FileSpreadsheet,
  PackagePlus,
  Receipt,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import type { PWAInstallState } from '../hooks/usePWAInstall.ts';
import {
  formatCompactRupiah,
  formatPercent,
  formatRupiah,
  PERIOD_LABELS,
  PERIOD_OPTIONS,
} from '../lib/format.ts';
import type {
  ProfitLossReport,
  TopProductPerformance,
  TrendBucket,
} from '../lib/profitAnalyzer.ts';
import type { PeriodFilter, Product } from '../types/business.ts';
import { TrendComparisonChart } from './Charts.tsx';
import { PWAInstallBanner } from './PWAInstallUI.tsx';

interface DashboardViewProps {
  period: PeriodFilter;
  onChangePeriod: (period: PeriodFilter) => void;
  pwa: PWAInstallState;
  onInstallClick: () => void;
  report: ProfitLossReport;
  trend: TrendBucket[];
  topProducts: TopProductPerformance[];
  lowMarginProducts: Product[];
  ingredientsCount: number;
  productsCount: number;
  totalAllTransactions: number;
  onQuickSale: () => void;
  onQuickExpense: () => void;
  onQuickProduct: () => void;
  onQuickIngredient: () => void;
  onOpenExport: () => void;
  onEditProduct: (product: Product) => void;
  onGoToReports: () => void;
}

export function DashboardView({
  period,
  onChangePeriod,
  pwa,
  onInstallClick,
  report,
  trend,
  topProducts,
  lowMarginProducts,
  ingredientsCount,
  productsCount,
  totalAllTransactions,
  onQuickSale,
  onQuickExpense,
  onQuickProduct,
  onQuickIngredient,
  onOpenExport,
  onEditProduct,
  onGoToReports,
}: DashboardViewProps) {
  const isFreshAccount =
    ingredientsCount === 0 && productsCount === 0 && totalAllTransactions === 0;

  const quickActions = [
    {
      label: 'Jual',
      desktopLabel: '+ Jual',
      icon: ShoppingBag,
      tone: 'bg-[#E6F4EF] text-[#0E8A5F] dark:bg-emerald-950/60 dark:text-emerald-300',
      onClick: onQuickSale,
    },
    {
      label: 'Beban',
      desktopLabel: '+ Beban',
      icon: Receipt,
      tone: 'bg-[#FEF3C7] text-[#B45309] dark:bg-amber-950/60 dark:text-amber-300',
      onClick: onQuickExpense,
    },
    {
      label: 'HPP',
      desktopLabel: '+ HPP',
      icon: Calculator,
      tone: 'bg-[#E6EBF2] text-[#0F2744] dark:bg-[#1B314F] dark:text-[#60A5FA]',
      onClick: onQuickProduct,
    },
    {
      label: 'Excel',
      desktopLabel: 'Excel',
      icon: FileSpreadsheet,
      tone: 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-sky-300',
      onClick: onOpenExport,
    },
  ];

  return (
    <div className="space-y-5 md:space-y-6">
      {/* Seamless Curved Wallet Hero (Mobile) / Executive Card (Desktop) */}
      <div>
        <section className="relative -mx-4 overflow-hidden rounded-b-[28px] bg-gradient-to-b from-[#0F2744] via-[#133258] to-[#183D69] px-5 pt-2 pb-11 text-white sm:-mx-6 sm:px-6 md:mx-0 md:rounded-2xl md:p-7 dark:md:border dark:md:border-slate-700/80 dark:md:bg-none dark:md:bg-[#132136]">
          {/* Subtle decorative circular surface sheen on mobile */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full bg-white/[0.04] md:hidden"
          />

          {/* Mobile inline scrollable period switcher nestled in navy header */}
          <div className="no-scrollbar relative -mx-1 mb-4 flex items-center gap-1.5 overflow-x-auto px-1 md:hidden">
            {PERIOD_OPTIONS.map((opt) => {
              const active = period === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => onChangePeriod(opt)}
                  className={`min-h-[32px] shrink-0 rounded-full px-3 text-[11.5px] font-semibold transition active:scale-95 ${
                    active
                      ? 'bg-white text-[#0F2744] shadow-xs'
                      : 'bg-white/10 text-slate-200'
                  }`}
                >
                  {PERIOD_LABELS[opt]}
                </button>
              );
            })}
          </div>

          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-300">
                Laba Bersih · {report.periodLabel}
              </p>
              <p className="font-num mt-1.5 text-[1.9rem] font-bold leading-tight tracking-tight text-white sm:text-4xl">
                {formatRupiah(report.netProfit)}
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[11px] text-slate-300">Margin</p>
              <p
                className={`font-num mt-0.5 text-base font-bold sm:text-lg ${
                  report.netProfit < 0
                    ? 'text-rose-300'
                    : report.netMarginPercent >= 15
                      ? 'text-emerald-300'
                      : 'text-slate-200'
                }`}
              >
                {formatPercent(report.netMarginPercent)}
              </p>
            </div>
          </div>

          {/* 3-Column Metrics */}
          <div className="relative mt-5 grid grid-cols-3 gap-2 rounded-2xl bg-white/[0.08] p-3 md:mt-6 md:gap-6 md:rounded-none md:border-t md:border-white/15 md:bg-transparent md:p-0 md:pt-5">
            <div className="min-w-0">
              <p className="text-[10.5px] font-medium text-slate-300 md:text-xs">Omzet</p>
              <p className="font-num mt-0.5 truncate text-xs font-bold text-white sm:text-sm md:hidden">
                {formatCompactRupiah(report.netSales)}
              </p>
              <p className="font-num mt-1 hidden text-lg font-semibold text-white md:block">
                {formatRupiah(report.netSales)}
              </p>
              <p className="mt-0.5 truncate text-[10px] text-slate-300/80 md:text-[11px]">
                {report.totalSalesCount} trx
              </p>
            </div>
            <div className="min-w-0 border-x border-white/12 px-2 md:border-0 md:px-0">
              <p className="text-[10.5px] font-medium text-slate-300 md:text-xs">Total HPP</p>
              <p className="font-num mt-0.5 truncate text-xs font-bold text-white sm:text-sm md:hidden">
                {formatCompactRupiah(report.totalHpp)}
              </p>
              <p className="font-num mt-1 hidden text-lg font-semibold text-white md:block">
                {formatRupiah(report.totalHpp)}
              </p>
              <p className="mt-0.5 truncate text-[10px] text-slate-300/80 md:text-[11px]">
                {report.totalUnitsSold} unit
              </p>
            </div>
            <div className="min-w-0 pl-1 md:pl-0">
              <p className="text-[10.5px] font-medium text-slate-300 md:text-xs">Beban</p>
              <p className="font-num mt-0.5 truncate text-xs font-bold text-white sm:text-sm md:hidden">
                {formatCompactRupiah(report.totalExpenses)}
              </p>
              <p className="font-num mt-1 hidden text-lg font-semibold text-white md:block">
                {formatRupiah(report.totalExpenses)}
              </p>
              <p className="mt-0.5 truncate text-[10px] text-slate-300/80 md:text-[11px]">
                {report.totalExpensesCount} pos
              </p>
            </div>
          </div>
        </section>

        {/* Floating Android 4-Icon Quick Action Dock on Mobile / 4 Crisp Cards on Desktop */}
        <section
          aria-label="Aksi cepat"
          className="relative z-10 -mt-6 grid grid-cols-4 gap-1 rounded-2xl border border-slate-200/75 bg-white px-2 py-3 shadow-[0_8px_24px_rgba(15,39,68,0.09)] md:mt-5 md:gap-3 md:border-0 md:bg-transparent md:p-0 md:shadow-none dark:border-slate-800 dark:bg-[#132136] md:dark:bg-transparent"
        >
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                type="button"
                onClick={action.onClick}
                className="flex flex-col items-center justify-center gap-1.5 rounded-xl py-1.5 text-center transition active:scale-95 md:min-h-[58px] md:flex-row md:justify-start md:gap-3 md:border md:border-slate-200 md:bg-white md:px-4 md:py-3 md:text-left md:hover:border-[#0F2744]/40 md:hover:bg-slate-50 dark:md:border-slate-800 dark:md:bg-[#132136] dark:md:hover:border-[#60A5FA]/40"
              >
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl md:h-9 md:w-9 md:rounded-lg ${action.tone}`}
                >
                  <Icon className="h-[19px] w-[19px] md:h-4 md:w-4" />
                </span>
                <span className="text-[11.5px] font-bold text-[#0F172A] md:hidden dark:text-slate-100">
                  {action.label}
                </span>
                <span className="hidden text-sm font-semibold md:inline">
                  {action.desktopLabel}
                </span>
              </button>
            );
          })}
        </section>
      </div>

      {/* Dismissible Native Install Prompt Card */}
      <PWAInstallBanner pwa={pwa} onInstallClick={onInstallClick} />

      {/* Clean Quick-Start Guide for Brand-New Accounts */}
      {isFreshAccount && (
        <section className="rounded-2xl border border-slate-200/85 bg-white p-5 shadow-[0_2px_12px_rgba(15,39,68,0.04)] sm:p-6 md:shadow-none dark:border-slate-800 dark:bg-[#132136]">
          <h2 className="text-base font-extrabold tracking-tight md:font-bold">
            Mulai Pembukuan Anda
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
            Tiga langkah cepat untuk mulai menghitung HPP otomatis dan memantau laba bersih.
          </p>
          <div className="mt-4 divide-y divide-slate-100 sm:grid sm:grid-cols-3 sm:gap-3 sm:divide-y-0 dark:divide-slate-800">
            {[
              {
                title: '1. Tambah Bahan Baku',
                desc: 'Simpan harga beli & konversi otomatis per gram, ml, atau pcs.',
                icon: PackagePlus,
                tone: 'bg-[#E6EBF2] text-[#0F2744] dark:bg-[#1B314F] dark:text-[#60A5FA]',
                onClick: onQuickIngredient,
              },
              {
                title: '2. Buat Produk Pertama',
                desc: 'Hitung HPP mode Resep atau Beli-Jual dan simulasi harga jual.',
                icon: Calculator,
                tone: 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-sky-300',
                onClick: onQuickProduct,
              },
              {
                title: '3. Catat Transaksi',
                desc: 'Rekam penjualan dengan HPP terkunci dan beban usaha.',
                icon: ShoppingBag,
                tone: 'bg-[#E6F4EF] text-[#0E8A5F] dark:bg-emerald-950/60 dark:text-emerald-300',
                onClick: onQuickSale,
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <button
                  key={step.title}
                  type="button"
                  onClick={step.onClick}
                  className="flex min-h-[68px] w-full items-center gap-3.5 py-3 text-left transition active:scale-[0.99] sm:flex-col sm:items-start sm:rounded-xl sm:border sm:border-slate-200 sm:p-4 sm:hover:border-[#0F2744] sm:hover:bg-slate-50 dark:sm:border-slate-700 dark:sm:hover:border-[#60A5FA] dark:sm:hover:bg-slate-800/60"
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${step.tone}`}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold">{step.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{step.desc}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 sm:hidden" />
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Trend Chart */}
      <section className="rounded-2xl border border-slate-200/85 bg-white p-5 shadow-[0_2px_12px_rgba(15,39,68,0.04)] sm:p-6 md:shadow-none dark:border-slate-800 dark:bg-[#132136]">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold tracking-tight md:font-bold">
              Tren Omzet vs Biaya
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ketuk batang grafik untuk rincian Rupiah
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToReports}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-bold text-[#2563EB] transition active:bg-blue-50 hover:underline dark:text-[#60A5FA]"
          >
            Semua
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <TrendComparisonChart data={trend} compact />
      </section>

      {/* Bottom 2-Column Insights */}
      <div className="grid gap-5 md:gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200/85 bg-white p-5 shadow-[0_2px_12px_rgba(15,39,68,0.04)] sm:p-6 md:shadow-none dark:border-slate-800 dark:bg-[#132136]">
          <div className="mb-3.5 flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E6F4EF] text-[#0E8A5F] dark:bg-emerald-950/60 dark:text-emerald-300">
              <TrendingUp className="h-4 w-4" />
            </span>
            <h2 className="text-base font-extrabold tracking-tight md:font-bold">
              Produk Paling Menguntungkan
            </h2>
          </div>

          {topProducts.length === 0 ? (
            <p className="py-5 text-sm text-slate-500 dark:text-slate-400">
              Belum ada penjualan pada periode ini. Produk dengan laba kotor tertinggi akan tampil
              di sini.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {topProducts.slice(0, 5).map((item, idx) => (
                <li
                  key={item.productId}
                  className="flex min-h-[58px] items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-1"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      <span className="font-num mr-2 text-xs text-slate-400">{idx + 1}.</span>
                      {item.productName}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {item.qtySold} {item.unitLabel} terjual · Margin{' '}
                      {formatPercent(item.marginPercent)}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p
                      className={`font-num text-sm font-bold ${
                        item.grossProfit >= 0
                          ? 'text-[#0E8A5F] dark:text-emerald-400'
                          : 'text-[#BE123C] dark:text-rose-400'
                      }`}
                    >
                      {formatRupiah(item.grossProfit)}
                    </p>
                    <p className="font-num text-[11px] text-slate-400">
                      Omzet {formatCompactRupiah(item.revenue)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200/85 bg-white p-5 shadow-[0_2px_12px_rgba(15,39,68,0.04)] sm:p-6 md:shadow-none dark:border-slate-800 dark:bg-[#132136]">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFE4E6] text-[#BE123C] dark:bg-rose-950/60 dark:text-rose-300">
                <AlertTriangle className="h-4 w-4" />
              </span>
              <h2 className="text-base font-extrabold tracking-tight md:font-bold">
                Peringatan Margin Tipis
              </h2>
            </div>
            <span className="text-xs font-semibold text-slate-400">&lt; 15%</span>
          </div>

          {lowMarginProducts.length === 0 ? (
            <p className="py-5 text-sm text-slate-500 dark:text-slate-400">
              {productsCount === 0
                ? 'Tambahkan produk pertama Anda untuk memantau kesehatan margin secara otomatis.'
                : 'Semua produk aktif memiliki margin sehat atau cukup (minimal 15%).'}
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {lowMarginProducts.slice(0, 5).map((product) => (
                <li key={product.id}>
                  <button
                    type="button"
                    onClick={() => onEditProduct(product)}
                    className="flex min-h-[60px] w-full items-center justify-between gap-3 py-2.5 text-left transition active:bg-slate-50 dark:active:bg-slate-800/50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{product.name}</p>
                      <p className="font-num mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        HPP {formatRupiah(product.hppPerUnit)} · Jual{' '}
                        {formatRupiah(product.sellingPrice)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="font-num text-sm font-bold text-[#BE123C] dark:text-rose-400">
                        {formatPercent(product.marginPercent)}
                      </span>
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
