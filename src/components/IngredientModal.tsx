import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { formatNumber, formatUnitCost } from '../lib/format.ts';
import { findImpactedRecipeProducts } from '../lib/hppCalculator.ts';
import { computeCostPerBaseUnit, getUnitShortLabel, UNIT_META } from '../lib/unitConverter.ts';
import {
  LIMITS,
  PURCHASE_UNITS,
  type Ingredient,
  type IngredientInput,
  type Product,
  type PurchaseUnit,
} from '../types/business.ts';

interface IngredientModalProps {
  open: boolean;
  editing: Ingredient | null;
  products: Product[];
  onClose: () => void;
  onSave: (input: IngredientInput, editingId?: string) => Promise<void>;
}

export function IngredientModal({
  open,
  editing,
  products,
  onClose,
  onSave,
}: IngredientModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [supplier, setSupplier] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [packageQty, setPackageQty] = useState('1');
  const [purchaseUnit, setPurchaseUnit] = useState<PurchaseUnit>('KG');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setName(editing.name);
      setCategory(editing.category);
      setSupplier(editing.supplier);
      setPurchasePrice(String(editing.purchasePrice));
      setPackageQty(String(editing.packageQty));
      setPurchaseUnit(editing.purchaseUnit);
    } else {
      setName('');
      setCategory('');
      setSupplier('');
      setPurchasePrice('');
      setPackageQty('1');
      setPurchaseUnit('KG');
    }
    setError(null);
    setSaving(false);
  }, [open, editing]);

  const numericPrice = Number.parseFloat(purchasePrice.replace(',', '.')) || 0;
  const numericQty = Number.parseFloat(packageQty.replace(',', '.')) || 0;

  const computed = useMemo(
    () => computeCostPerBaseUnit(numericPrice, numericQty, purchaseUnit),
    [numericPrice, numericQty, purchaseUnit]
  );

  const impactedProducts = useMemo(
    () => (editing ? findImpactedRecipeProducts(products, editing.id) : []),
    [editing, products]
  );

  const priceOrUnitChanged =
    editing !== null &&
    (Math.abs(editing.purchasePrice - numericPrice) > 0.001 ||
      Math.abs(editing.packageQty - numericQty) > 0.0001 ||
      editing.purchaseUnit !== purchaseUnit);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Nama bahan baku wajib diisi.');
      return;
    }
    if (numericPrice <= 0) {
      setError('Harga beli kemasan harus lebih dari Rp 0.');
      return;
    }
    if (numericQty <= 0) {
      setError('Jumlah isi kemasan harus lebih dari 0.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSave(
        {
          name: trimmed,
          category: category.trim(),
          supplier: supplier.trim(),
          purchasePrice: numericPrice,
          packageQty: numericQty,
          purchaseUnit,
        },
        editing?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan bahan baku.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="animate-backdrop fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 backdrop-blur-[2px] p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ingredient-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="animate-sheet-up pb-safe max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-slate-800 dark:bg-[#132136]">
        <div className="flex justify-center pt-3 pb-0.5 sm:hidden">
          <span className="h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2 id="ingredient-modal-title" className="text-base font-bold">
            {editing ? 'Ubah Bahan Baku' : 'Tambah Bahan Baku'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Tutup dialog"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Nama Bahan *
            </label>
            <input
              type="text"
              required
              maxLength={LIMITS.MAX_NAME_LEN}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Gula Pasir, Susu UHT, Biji Kopi"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-[#0E1A2B]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Kategori (opsional)
              </label>
              <input
                type="text"
                maxLength={LIMITS.MAX_CATEGORY_LEN}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Mis. Bahan Pokok"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-[#0E1A2B]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Pemasok (opsional)
              </label>
              <input
                type="text"
                maxLength={LIMITS.MAX_SUPPLIER_LEN}
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="Mis. Toko Grosir Jaya"
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-[#0E1A2B]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Harga Beli Kemasan (Rp) *
            </label>
            <input
              type="number"
              min="0"
              step="any"
              required
              inputMode="decimal"
              value={purchasePrice}
              onChange={(e) => setPurchasePrice(e.target.value)}
              placeholder="18000"
              className="font-num h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-[#0E1A2B]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Jumlah Isi *
              </label>
              <input
                type="number"
                min="0"
                step="any"
                required
                inputMode="decimal"
                value={packageQty}
                onChange={(e) => setPackageQty(e.target.value)}
                placeholder="1"
                className="font-num h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-[#0E1A2B]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Satuan Beli *
              </label>
              <select
                value={purchaseUnit}
                onChange={(e) => setPurchaseUnit(e.target.value as PurchaseUnit)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-[#0E1A2B]"
              >
                {PURCHASE_UNITS.map((unit) => (
                  <option key={unit} value={unit}>
                    {UNIT_META[unit].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Live Base-Unit Conversion Readout */}
          <div className="rounded-xl bg-[#F3F5F9] px-4 py-3.5 dark:bg-[#0E1A2B]">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Hasil konversi satuan terkecil
              {computed.totalBaseQty > 0
                ? ` (${formatNumber(computed.totalBaseQty)} ${getUnitShortLabel(computed.baseUnit)})`
                : ''}
            </p>
            <p className="font-num mt-1 text-lg font-bold text-[#0F2744] dark:text-[#60A5FA]">
              {formatUnitCost(computed.costPerBaseUnit)}
              <span className="font-sans text-xs font-medium text-slate-500 dark:text-slate-400">
                {' '}
                / {getUnitShortLabel(computed.baseUnit)}
              </span>
            </p>
          </div>

          {impactedProducts.length > 0 && priceOrUnitChanged && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-[#FEF3C7] px-4 py-3 text-xs text-[#92400E] dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              <RefreshCw className="mt-0.5 h-4 w-4 shrink-0" />
              <p className="leading-relaxed">
                Menyimpan perubahan ini akan menghitung ulang HPP dan margin secara otomatis pada{' '}
                <strong>{impactedProducts.length} produk resep</strong> yang menggunakan bahan ini.
                Transaksi penjualan lama tetap menggunakan snapshot HPP sebelumnya.
              </p>
            </div>
          )}

          {error && (
            <p className="text-xs font-medium text-[#BE123C] dark:text-rose-400" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="min-h-[44px] rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-xl bg-[#0F2744] px-5 text-sm font-semibold text-white transition hover:bg-[#18365B] disabled:opacity-60 dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
            >
              {saving ? 'Menyimpan...' : editing ? 'Simpan & Perbarui Resep' : 'Simpan Bahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
