import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { Lock, Minus, Plus, Search, ShoppingBag, X } from 'lucide-react';
import {
  formatDateInput,
  formatRupiah,
  parseDateInputToMillis,
} from '../lib/format.ts';
import { roundPrecision } from '../lib/unitConverter.ts';
import {
  LIMITS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHODS,
  type PaymentMethod,
  type Product,
  type SaleInput,
  type SaleItem,
} from '../types/business.ts';

interface SaleModalProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onSave: (input: SaleInput) => Promise<void>;
  onCreateProductFirst: () => void;
}

export function SaleModal({
  open,
  products,
  onClose,
  onSave,
  onCreateProductFirst,
}: SaleModalProps) {
  const activeProducts = useMemo(() => products.filter((p) => p.isActive), [products]);
  const [search, setSearch] = useState('');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [discountStr, setDiscountStr] = useState('0');
  const [dateStr, setDateStr] = useState(() => formatDateInput(Date.now()));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('TUNAI');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSearch('');
    setQuantities({});
    setDiscountStr('0');
    setDateStr(formatDateInput(Date.now()));
    setPaymentMethod('TUNAI');
    setNotes('');
    setError(null);
    setSaving(false);
  }, [open]);

  const visibleProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activeProducts;
    return activeProducts.filter(
      (p) => p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
    );
  }, [activeProducts, search]);

  const cartItems: SaleItem[] = useMemo(() => {
    const list: SaleItem[] = [];
    for (const product of activeProducts) {
      const qty = quantities[product.id] ?? 0;
      if (qty >= 1) {
        const lineSubtotal = roundPrecision(qty * product.sellingPrice, 2);
        const lineHppTotal = roundPrecision(qty * product.hppPerUnit, 2);
        list.push({
          productId: product.id,
          productName: product.name,
          unitLabel: product.unitLabel,
          qty,
          unitPrice: product.sellingPrice,
          unitHppSnapshot: product.hppPerUnit,
          lineSubtotal,
          lineHppTotal,
          lineProfit: roundPrecision(lineSubtotal - lineHppTotal, 2),
        });
      }
    }
    return list;
  }, [activeProducts, quantities]);

  const subtotal = useMemo(
    () => roundPrecision(cartItems.reduce((sum, i) => sum + i.lineSubtotal, 0), 2),
    [cartItems]
  );
  const totalHpp = useMemo(
    () => roundPrecision(cartItems.reduce((sum, i) => sum + i.lineHppTotal, 0), 2),
    [cartItems]
  );
  const rawDiscount = Number.parseFloat(discountStr.replace(',', '.')) || 0;
  const discountValid = rawDiscount >= 0 && rawDiscount <= subtotal;
  const safeDiscount = discountValid ? roundPrecision(rawDiscount, 2) : 0;
  const totalAmount = roundPrecision(Math.max(0, subtotal - safeDiscount), 2);
  const grossProfit = roundPrecision(totalAmount - totalHpp, 2);

  if (!open) return null;

  const stepQty = (productId: string, delta: number) => {
    setQuantities((prev) => {
      const current = prev[productId] ?? 0;
      const next = Math.max(0, current + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      if (current === 0 && Object.keys(prev).length >= LIMITS.MAX_ARRAY_ITEMS) {
        setError(`Maksimal ${LIMITS.MAX_ARRAY_ITEMS} jenis produk dalam satu transaksi.`);
        return prev;
      }
      setError(null);
      return { ...prev, [productId]: next };
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (cartItems.length === 0) {
      setError('Pilih minimal satu produk terjual.');
      return;
    }
    if (!discountValid) {
      setError('Diskon tidak boleh negatif atau melebihi subtotal penjualan.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSave({
        transactionDate: parseDateInputToMillis(dateStr),
        items: cartItems,
        subtotal,
        discount: safeDiscount,
        totalAmount,
        totalHpp,
        grossProfit,
        paymentMethod,
        notes: notes.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan penjualan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="animate-backdrop fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-[2px] p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sale-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="animate-sheet-up pb-safe flex max-h-[93vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-[28px] border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-slate-800 dark:bg-[#132136]">
        <div className="flex justify-center pt-3 pb-0.5 sm:hidden">
          <span className="h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#0E8A5F] dark:text-emerald-400" />
            <h2 id="sale-modal-title" className="text-base font-bold">
              Catat Penjualan Cepat
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Tutup form penjualan"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {activeProducts.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <ShoppingBag className="mx-auto h-10 w-10 text-slate-400" />
            <h3 className="mt-3 text-base font-bold">Belum Ada Produk Aktif</h3>
            <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">
              Tambahkan minimal satu produk aktif terlebih dahulu agar penjualan bisa langsung
              mengunci HPP otomatis.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onCreateProductFirst();
              }}
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F2744] px-5 text-sm font-semibold text-white dark:bg-[#2563EB]"
            >
              <Plus className="h-4 w-4" />
              Tambah Produk Sekarang
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid flex-1 overflow-y-auto md:grid-cols-12">
            {/* Product Picker with Large Thumb-Friendly Steppers */}
            <div className="space-y-3 p-5 md:col-span-7 md:border-r md:border-slate-200 dark:md:border-slate-800">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari produk aktif..."
                  className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pr-3 pl-10 text-sm focus:border-[#2563EB] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0E1A2B]"
                />
              </div>

              <ul className="max-h-[46vh] divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 md:max-h-[58vh] dark:divide-slate-800 dark:border-slate-700">
                {visibleProducts.map((product) => {
                  const qty = quantities[product.id] ?? 0;
                  return (
                    <li
                      key={product.id}
                      className={`flex items-center justify-between gap-3 px-4 py-3 transition ${
                        qty > 0 ? 'bg-blue-50/50 dark:bg-[#1A2E4B]/50' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{product.name}</p>
                        <p className="font-num text-xs text-slate-500 dark:text-slate-400">
                          {formatRupiah(product.sellingPrice)} / {product.unitLabel} · HPP{' '}
                          {formatRupiah(product.hppPerUnit)}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => stepQty(product.id, -1)}
                          disabled={qty === 0}
                          aria-label={`Kurangi ${product.name}`}
                          className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 disabled:opacity-35 dark:border-slate-700 dark:bg-[#0E1A2B] dark:text-slate-200"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="font-num w-9 text-center text-sm font-bold">{qty}</span>
                        <button
                          type="button"
                          onClick={() => stepQty(product.id, 1)}
                          aria-label={`Tambah ${product.name}`}
                          className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F2744] text-white transition hover:bg-[#18365B] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Summary & Checkout Controls */}
            <div className="flex flex-col justify-between space-y-4 bg-[#F8FAFC] p-5 md:col-span-5 dark:bg-[#0E1A2B]">
              <div className="space-y-3.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Tanggal
                    </label>
                    <input
                      type="date"
                      required
                      value={dateStr}
                      onChange={(e) => setDateStr(e.target.value)}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium dark:border-slate-700 dark:bg-[#132136]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Diskon (Rp)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={discountStr}
                      onChange={(e) => setDiscountStr(e.target.value)}
                      className="font-num h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#132136]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Metode Pembayaran
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PAYMENT_METHODS.map((pm) => (
                      <button
                        key={pm}
                        type="button"
                        onClick={() => setPaymentMethod(pm)}
                        className={`min-h-[38px] rounded-xl border px-2.5 text-xs font-semibold transition ${
                          paymentMethod === pm
                            ? 'border-[#0F2744] bg-[#0F2744] text-white dark:border-[#2563EB] dark:bg-[#2563EB]'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#132136] dark:text-slate-200'
                        }`}
                      >
                        {PAYMENT_METHOD_LABELS[pm]}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Catatan (opsional)
                  </label>
                  <input
                    type="text"
                    maxLength={LIMITS.MAX_NOTE_LEN}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="No. meja, nama pelanggan, dll."
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#132136]"
                  />
                </div>

                <dl className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-[#132136]">
                  <div className="flex justify-between text-slate-500 dark:text-slate-400">
                    <dt>Subtotal ({cartItems.reduce((s, i) => s + i.qty, 0)} item)</dt>
                    <dd className="font-num">{formatRupiah(subtotal)}</dd>
                  </div>
                  {safeDiscount > 0 && (
                    <div className="flex justify-between text-slate-500 dark:text-slate-400">
                      <dt>Diskon</dt>
                      <dd className="font-num">-{formatRupiah(safeDiscount)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-bold dark:border-slate-800">
                    <dt>Total Bayar</dt>
                    <dd className="font-num text-[#0F2744] dark:text-white">
                      {formatRupiah(totalAmount)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-slate-500 dark:text-slate-400">
                    <dt className="inline-flex items-center gap-1">
                      <Lock className="h-3 w-3" /> Total HPP terkunci
                    </dt>
                    <dd className="font-num">{formatRupiah(totalHpp)}</dd>
                  </div>
                  <div className="flex justify-between font-semibold">
                    <dt>Estimasi Laba Kotor</dt>
                    <dd
                      className={`font-num ${
                        grossProfit >= 0
                          ? 'text-[#0E8A5F] dark:text-emerald-400'
                          : 'text-[#BE123C] dark:text-rose-400'
                      }`}
                    >
                      {formatRupiah(grossProfit)}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="space-y-2.5">
                {!discountValid && (
                  <p className="text-xs font-medium text-[#BE123C] dark:text-rose-400">
                    Diskon harus antara Rp 0 hingga {formatRupiah(subtotal)}.
                  </p>
                )}
                {error && (
                  <p className="text-xs font-medium text-[#BE123C] dark:text-rose-400" role="alert">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={saving || cartItems.length === 0 || !discountValid}
                  className="min-h-[48px] w-full rounded-xl bg-[#0F2744] px-5 text-sm font-semibold text-white transition hover:bg-[#18365B] disabled:opacity-55 dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
                >
                  {saving ? 'Menyimpan Transaksi...' : `Simpan Penjualan · ${formatRupiah(totalAmount)}`}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
