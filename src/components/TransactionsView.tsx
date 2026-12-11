import { useMemo, useState } from 'react';
import { Edit3, Plus, Receipt, Search, ShoppingBag, Trash2 } from 'lucide-react';
import { formatDateId, formatRupiah } from '../lib/format.ts';
import {
  EXPENSE_CATEGORY_LABELS,
  PAYMENT_METHOD_LABELS,
  type ExpenseTransaction,
  type SaleTransaction,
} from '../types/business.ts';

type TxSubTab = 'SALES' | 'EXPENSES';

interface TransactionsViewProps {
  sales: SaleTransaction[];
  expenses: ExpenseTransaction[];
  periodLabel: string;
  onAddSale: () => void;
  onDeleteSale: (sale: SaleTransaction) => Promise<void>;
  onAddExpense: () => void;
  onEditExpense: (expense: ExpenseTransaction) => void;
  onDeleteExpense: (expense: ExpenseTransaction) => Promise<void>;
}

export function TransactionsView({
  sales,
  expenses,
  periodLabel,
  onAddSale,
  onDeleteSale,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
}: TransactionsViewProps) {
  const [subTab, setSubTab] = useState<TxSubTab>('SALES');
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredSales = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sales;
    return sales.filter(
      (s) =>
        s.notes.toLowerCase().includes(q) ||
        PAYMENT_METHOD_LABELS[s.paymentMethod].toLowerCase().includes(q) ||
        s.items.some((i) => i.productName.toLowerCase().includes(q))
    );
  }, [sales, search]);

  const filteredExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return expenses;
    return expenses.filter(
      (e) =>
        e.description.toLowerCase().includes(q) ||
        EXPENSE_CATEGORY_LABELS[e.category].toLowerCase().includes(q) ||
        e.notes.toLowerCase().includes(q)
    );
  }, [expenses, search]);

  const totalSalesAmount = filteredSales.reduce((sum, s) => sum + s.totalAmount, 0);
  const totalExpensesAmount = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Jenis transaksi"
          className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#132136]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'SALES'}
            onClick={() => {
              setSubTab('SALES');
              setConfirmDeleteId(null);
            }}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-4 text-sm font-semibold transition ${
              subTab === 'SALES'
                ? 'bg-[#0F2744] text-white dark:bg-[#2563EB]'
                : 'text-slate-600 hover:text-[#0F172A] dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            Penjualan ({sales.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'EXPENSES'}
            onClick={() => {
              setSubTab('EXPENSES');
              setConfirmDeleteId(null);
            }}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-4 text-sm font-semibold transition ${
              subTab === 'EXPENSES'
                ? 'bg-[#0F2744] text-white dark:bg-[#2563EB]'
                : 'text-slate-600 hover:text-[#0F172A] dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <Receipt className="h-4 w-4" />
            Beban Usaha ({expenses.length})
          </button>
        </div>

        <button
          type="button"
          onClick={subTab === 'SALES' ? onAddSale : onAddExpense}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F2744] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#18365B] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
        >
          <Plus className="h-4 w-4" />
          {subTab === 'SALES' ? 'Catat Penjualan' : 'Catat Beban Usaha'}
        </button>
      </div>

      {/* Search & Total Summary */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-[#132136]">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              subTab === 'SALES'
                ? 'Cari produk, metode bayar, atau catatan...'
                : 'Cari deskripsi, kategori beban, atau catatan...'
            }
            className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pr-3 pl-10 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0E1A2B] dark:text-white"
          />
        </div>
        <div className="text-left sm:text-right">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">{periodLabel}</p>
          <p className="font-num text-sm font-bold text-[#0F172A] dark:text-white">
            Total: {formatRupiah(subTab === 'SALES' ? totalSalesAmount : totalExpensesAmount)}
          </p>
        </div>
      </div>

      {subTab === 'SALES' ? (
        filteredSales.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-[#132136]">
            <ShoppingBag className="mx-auto h-9 w-9 text-slate-400" />
            <h2 className="mt-3 text-base font-bold">Belum Ada Penjualan</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
              Catat penjualan harian dengan cepat. HPP setiap produk dikunci otomatis saat transaksi
              disimpan.
            </p>
            <button
              type="button"
              onClick={onAddSale}
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F2744] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#18365B] dark:bg-[#2563EB]"
            >
              <Plus className="h-4 w-4" />
              Catat Penjualan Pertama
            </button>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#132136]">
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredSales.map((sale) => {
                const isConfirming = confirmDeleteId === sale.id;
                const summaryText = sale.items
                  .map((i) => `${i.productName} ×${i.qty}`)
                  .join(', ');
                return (
                  <li key={sale.id} className="p-4 sm:px-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
                          {summaryText}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {formatDateId(sale.transactionDate)} ·{' '}
                          {PAYMENT_METHOD_LABELS[sale.paymentMethod]}
                          {sale.discount > 0 ? ` · Diskon ${formatRupiah(sale.discount)}` : ''}
                          {sale.notes ? ` · ${sale.notes}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-4 sm:justify-end">
                        <div className="text-left sm:text-right">
                          <p className="font-num text-sm font-bold">
                            {formatRupiah(sale.totalAmount)}
                          </p>
                          <p className="font-num text-[11px] text-slate-500 dark:text-slate-400">
                            HPP {formatRupiah(sale.totalHpp)} ·{' '}
                            <span
                              className={
                                sale.grossProfit >= 0
                                  ? 'font-semibold text-[#0E8A5F] dark:text-emerald-400'
                                  : 'font-semibold text-[#BE123C] dark:text-rose-400'
                              }
                            >
                              Laba {formatRupiah(sale.grossProfit)}
                            </span>
                          </p>
                        </div>

                        {isConfirming ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busyId === sale.id}
                              onClick={async () => {
                                setBusyId(sale.id);
                                try {
                                  await onDeleteSale(sale);
                                  setConfirmDeleteId(null);
                                } finally {
                                  setBusyId(null);
                                }
                              }}
                              className="rounded-lg bg-[#BE123C] px-2.5 py-1.5 text-xs font-semibold text-white"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            aria-label="Hapus transaksi penjualan"
                            onClick={() => setConfirmDeleteId(sale.id)}
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-[#BE123C] dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )
      ) : filteredExpenses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-[#132136]">
          <Receipt className="mx-auto h-9 w-9 text-slate-400" />
          <h2 className="mt-3 text-base font-bold">Belum Ada Beban Operasional</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            Catat biaya sewa, listrik, gaji, pemasaran, atau transportasi agar perhitungan laba
            bersih dan titik impas (BEP) akurat.
          </p>
          <button
            type="button"
            onClick={onAddExpense}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F2744] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#18365B] dark:bg-[#2563EB]"
          >
            <Plus className="h-4 w-4" />
            Catat Beban Pertama
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#132136]">
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredExpenses.map((exp) => {
              const isConfirming = confirmDeleteId === exp.id;
              return (
                <li key={exp.id} className="p-4 sm:px-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F172A] dark:text-white">
                        {exp.description}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {EXPENSE_CATEGORY_LABELS[exp.category]} · {formatDateId(exp.transactionDate)}{' '}
                        · {PAYMENT_METHOD_LABELS[exp.paymentMethod]}
                        {exp.notes ? ` · ${exp.notes}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <p className="font-num text-sm font-bold text-[#BE123C] dark:text-rose-400">
                        -{formatRupiah(exp.amount)}
                      </p>
                      {isConfirming ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === exp.id}
                            onClick={async () => {
                              setBusyId(exp.id);
                              try {
                                await onDeleteExpense(exp);
                                setConfirmDeleteId(null);
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="rounded-lg bg-[#BE123C] px-2.5 py-1.5 text-xs font-semibold text-white"
                          >
                            Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Ubah beban ${exp.description}`}
                            onClick={() => onEditExpense(exp)}
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-[#0F2744] dark:hover:bg-slate-800 dark:hover:text-white"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus beban ${exp.description}`}
                            onClick={() => setConfirmDeleteId(exp.id)}
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-[#BE123C] dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
