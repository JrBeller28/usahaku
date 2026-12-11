import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { Calculator, Plus, Scale, Trash2, X } from 'lucide-react';
import { formatPercent, formatRupiah, formatUnitCost } from '../lib/format.ts';
import {
  calculatePricingFromMargin,
  calculatePricingFromMarkup,
  calculatePricingFromPrice,
  calculateRecipeHpp,
  calculateResellHpp,
  calculateWeightedAverageHpp,
  getMarginHealth,
} from '../lib/hppCalculator.ts';
import {
  computeRecipeLineCost,
  getCompatibleUnits,
  getUnitShortLabel,
} from '../lib/unitConverter.ts';
import {
  LIMITS,
  type Ingredient,
  type Product,
  type ProductInput,
  type ProductMode,
  type PurchaseUnit,
  type RecipeItem,
} from '../types/business.ts';

interface ProductEditorModalProps {
  open: boolean;
  editing: Product | null;
  ingredients: Ingredient[];
  defaultMarginPercent: number;
  onClose: () => void;
  onSave: (input: ProductInput, editingId?: string) => Promise<void>;
  onQuickCreateIngredient: () => void;
}

type PricingDriver = 'MARGIN' | 'MARKUP' | 'PRICE';

function toNum(raw: string): number {
  const n = Number.parseFloat(raw.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

function formatEditableNumber(val: number): string {
  if (!Number.isFinite(val)) return '0';
  return Number.isInteger(val) ? String(val) : String(Number(val.toFixed(2)));
}

export function ProductEditorModal({
  open,
  editing,
  ingredients,
  defaultMarginPercent,
  onClose,
  onSave,
  onQuickCreateIngredient,
}: ProductEditorModalProps) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [sku, setSku] = useState('');
  const [mode, setMode] = useState<ProductMode>('RECIPE');
  const [unitLabel, setUnitLabel] = useState('pcs');
  const [isActive, setIsActive] = useState(true);
  const [notes, setNotes] = useState('');

  // Recipe fields
  const [recipeItems, setRecipeItems] = useState<RecipeItem[]>([]);
  const [selectedIngredientId, setSelectedIngredientId] = useState('');
  const [usageQty, setUsageQty] = useState('');
  const [usageUnit, setUsageUnit] = useState<PurchaseUnit>('GRAM');
  const [packagingCost, setPackagingCost] = useState('0');
  const [packagingPerBatch, setPackagingPerBatch] = useState(false);
  const [laborCost, setLaborCost] = useState('0');
  const [overheadCost, setOverheadCost] = useState('0');
  const [wastePercent, setWastePercent] = useState('0');
  const [batchYield, setBatchYield] = useState('1');

  // Resell fields
  const [resellPurchasePrice, setResellPurchasePrice] = useState('0');
  const [resellPackQty, setResellPackQty] = useState('1');
  const [resellShippingCost, setResellShippingCost] = useState('0');
  const [resellAdminCost, setResellAdminCost] = useState('0');
  const [resellDiscount, setResellDiscount] = useState('0');

  // Weighted average helper sub-dialog
  const [showWeightedDialog, setShowWeightedDialog] = useState(false);
  const [oldStockQty, setOldStockQty] = useState('0');
  const [oldHppPerUnit, setOldHppPerUnit] = useState('0');
  const [newStockQty, setNewStockQty] = useState('0');
  const [newPurchaseInput, setNewPurchaseInput] = useState('0');
  const [newPriceIsPerUnit, setNewPriceIsPerUnit] = useState(false);

  // Two-way pricing simulator fields
  const [pricingDriver, setPricingDriver] = useState<PricingDriver>('MARGIN');
  const [targetMarginStr, setTargetMarginStr] = useState(String(defaultMarginPercent));
  const [targetMarkupStr, setTargetMarkupStr] = useState('42.86');
  const [sellingPriceStr, setSellingPriceStr] = useState('0');
  const [commissionStr, setCommissionStr] = useState('0');

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setName(editing.name);
      setCategory(editing.category);
      setSku(editing.sku);
      setMode(editing.mode);
      setUnitLabel(editing.unitLabel);
      setIsActive(editing.isActive);
      setNotes(editing.notes);
      setRecipeItems(editing.recipeItems);
      setPackagingCost(formatEditableNumber(editing.packagingCost));
      setPackagingPerBatch(editing.packagingPerBatch);
      setLaborCost(formatEditableNumber(editing.laborCost));
      setOverheadCost(formatEditableNumber(editing.overheadCost));
      setWastePercent(formatEditableNumber(editing.wastePercent));
      setBatchYield(formatEditableNumber(editing.batchYield));
      setResellPurchasePrice(formatEditableNumber(editing.resellPurchasePrice));
      setResellPackQty(formatEditableNumber(editing.resellPackQty));
      setResellShippingCost(formatEditableNumber(editing.resellShippingCost));
      setResellAdminCost(formatEditableNumber(editing.resellAdminCost));
      setResellDiscount(formatEditableNumber(editing.resellDiscount));
      setCommissionStr(formatEditableNumber(editing.commissionPercent));
      setPricingDriver('PRICE');
      setSellingPriceStr(formatEditableNumber(editing.sellingPrice));
      setTargetMarginStr(formatEditableNumber(editing.marginPercent));
      setTargetMarkupStr(formatEditableNumber(editing.markupPercent));
    } else {
      setName('');
      setCategory('');
      setSku('');
      setMode('RECIPE');
      setUnitLabel('pcs');
      setIsActive(true);
      setNotes('');
      setRecipeItems([]);
      setPackagingCost('0');
      setPackagingPerBatch(false);
      setLaborCost('0');
      setOverheadCost('0');
      setWastePercent('0');
      setBatchYield('1');
      setResellPurchasePrice('0');
      setResellPackQty('1');
      setResellShippingCost('0');
      setResellAdminCost('0');
      setResellDiscount('0');
      setCommissionStr('0');
      setPricingDriver('MARGIN');
      setTargetMarginStr(formatEditableNumber(defaultMarginPercent));
      const initialMarkup =
        defaultMarginPercent < 100
          ? (defaultMarginPercent / (100 - defaultMarginPercent)) * 100
          : 0;
      setTargetMarkupStr(formatEditableNumber(initialMarkup));
      setSellingPriceStr('0');
    }
    setUsageQty('');
    setShowWeightedDialog(false);
    setError(null);
    setSaving(false);
  }, [open, editing, defaultMarginPercent]);

  useEffect(() => {
    if (ingredients.length === 0) {
      setSelectedIngredientId('');
      return;
    }
    const found = ingredients.find((i) => i.id === selectedIngredientId);
    if (!found) {
      const first = ingredients[0];
      setSelectedIngredientId(first.id);
      setUsageUnit(first.baseUnit);
    }
  }, [ingredients, selectedIngredientId]);

  const activeIngredient = ingredients.find((i) => i.id === selectedIngredientId) ?? null;
  const compatibleUnits = useMemo(
    () => (activeIngredient ? getCompatibleUnits(activeIngredient.purchaseUnit) : []),
    [activeIngredient]
  );

  // Compute live recipe breakdown
  const recipeBreakdown = useMemo(
    () =>
      calculateRecipeHpp({
        recipeItems,
        packagingCost: toNum(packagingCost),
        packagingPerBatch,
        laborCost: toNum(laborCost),
        overheadCost: toNum(overheadCost),
        wastePercent: toNum(wastePercent),
        batchYield: toNum(batchYield),
      }),
    [recipeItems, packagingCost, packagingPerBatch, laborCost, overheadCost, wastePercent, batchYield]
  );

  // Compute live resell breakdown
  const resellBreakdown = useMemo(
    () =>
      calculateResellHpp({
        purchasePrice: toNum(resellPurchasePrice),
        packQty: toNum(resellPackQty),
        shippingCost: toNum(resellShippingCost),
        adminCost: toNum(resellAdminCost),
        discount: toNum(resellDiscount),
        packagingCost: toNum(packagingCost),
      }),
    [
      resellPurchasePrice,
      resellPackQty,
      resellShippingCost,
      resellAdminCost,
      resellDiscount,
      packagingCost,
    ]
  );

  const hppPerUnit = mode === 'RECIPE' ? recipeBreakdown.hppPerUnit : resellBreakdown.hppPerUnit;
  const commissionPercent = Math.min(95, Math.max(0, toNum(commissionStr)));

  const livePricing = useMemo(() => {
    if (pricingDriver === 'MARGIN') {
      return calculatePricingFromMargin(hppPerUnit, toNum(targetMarginStr), commissionPercent);
    }
    if (pricingDriver === 'MARKUP') {
      return calculatePricingFromMarkup(hppPerUnit, toNum(targetMarkupStr), commissionPercent);
    }
    return calculatePricingFromPrice(hppPerUnit, toNum(sellingPriceStr), commissionPercent);
  }, [pricingDriver, hppPerUnit, targetMarginStr, targetMarkupStr, sellingPriceStr, commissionPercent]);

  const marginDisplayValue =
    pricingDriver === 'MARGIN'
      ? targetMarginStr
      : formatEditableNumber(livePricing.marginPercent);
  const markupDisplayValue =
    pricingDriver === 'MARKUP'
      ? targetMarkupStr
      : formatEditableNumber(livePricing.markupPercent);
  const priceDisplayValue =
    pricingDriver === 'PRICE'
      ? sellingPriceStr
      : formatEditableNumber(livePricing.sellingPrice);

  const health = getMarginHealth(livePricing.marginPercent);

  const weightedResult = useMemo(
    () =>
      calculateWeightedAverageHpp({
        oldStockQty: toNum(oldStockQty),
        oldHppPerUnit: toNum(oldHppPerUnit),
        newStockQty: toNum(newStockQty),
        newTotalPurchasePrice: toNum(newPurchaseInput),
        priceIsPerUnit: newPriceIsPerUnit,
      }),
    [oldStockQty, oldHppPerUnit, newStockQty, newPurchaseInput, newPriceIsPerUnit]
  );

  if (!open) return null;

  const handleAddRecipeRow = () => {
    if (!activeIngredient) return;
    const qty = toNum(usageQty);
    if (qty <= 0) {
      setError('Masukkan takaran bahan lebih dari 0.');
      return;
    }
    if (recipeItems.length >= LIMITS.MAX_ARRAY_ITEMS) {
      setError(`Maksimal ${LIMITS.MAX_ARRAY_ITEMS} bahan per produk.`);
      return;
    }
    const lineCost = computeRecipeLineCost(
      qty,
      usageUnit,
      activeIngredient.baseUnit,
      activeIngredient.costPerBaseUnit
    );
    const nextItem: RecipeItem = {
      ingredientId: activeIngredient.id,
      ingredientName: activeIngredient.name,
      qty,
      unit: usageUnit,
      lineCost,
    };
    setRecipeItems((prev) => [...prev, nextItem]);
    setUsageQty('');
    setError(null);
  };

  const handleRemoveRecipeRow = (index: number) => {
    setRecipeItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleApplyWeightedAverage = () => {
    if (weightedResult.weightedAverageHpp <= 0) return;
    setResellPurchasePrice(formatEditableNumber(weightedResult.weightedAverageHpp));
    setResellPackQty('1');
    setResellShippingCost('0');
    setResellAdminCost('0');
    setResellDiscount('0');
    setShowWeightedDialog(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Nama produk wajib diisi.');
      return;
    }
    if (mode === 'RECIPE' && toNum(batchYield) <= 0) {
      setError('Hasil produksi (batch yield) harus lebih dari 0.');
      return;
    }
    if (mode === 'RESELL' && toNum(resellPackQty) <= 0) {
      setError('Jumlah isi kemasan beli-jual harus lebih dari 0.');
      return;
    }
    if (!livePricing.isValidDenominator) {
      setError('Kombinasi target margin dan komisi marketplace harus kurang dari 100%.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSave(
        {
          name: trimmedName,
          category: category.trim(),
          sku: sku.trim(),
          mode,
          unitLabel: unitLabel.trim() || 'pcs',
          isActive,
          recipeItems: mode === 'RECIPE' ? recipeItems : [],
          packagingCost: Math.max(0, toNum(packagingCost)),
          packagingPerBatch: mode === 'RECIPE' ? packagingPerBatch : false,
          laborCost: mode === 'RECIPE' ? Math.max(0, toNum(laborCost)) : 0,
          overheadCost: mode === 'RECIPE' ? Math.max(0, toNum(overheadCost)) : 0,
          wastePercent: mode === 'RECIPE' ? Math.min(95, Math.max(0, toNum(wastePercent))) : 0,
          batchYield: mode === 'RECIPE' ? Math.max(0.0001, toNum(batchYield)) : 1,
          resellPurchasePrice: mode === 'RESELL' ? Math.max(0, toNum(resellPurchasePrice)) : 0,
          resellPackQty: mode === 'RESELL' ? Math.max(0.0001, toNum(resellPackQty)) : 1,
          resellShippingCost: mode === 'RESELL' ? Math.max(0, toNum(resellShippingCost)) : 0,
          resellAdminCost: mode === 'RESELL' ? Math.max(0, toNum(resellAdminCost)) : 0,
          resellDiscount: mode === 'RESELL' ? Math.max(0, toNum(resellDiscount)) : 0,
          hppPerUnit,
          sellingPrice: livePricing.sellingPrice,
          commissionPercent,
          profitPerUnit: livePricing.profitPerUnit,
          marginPercent: livePricing.marginPercent,
          markupPercent: livePricing.markupPercent,
          notes: notes.trim(),
        },
        editing?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan produk.');
    } finally {
      setSaving(false);
    }
  };

  const healthBannerClass =
    health.level === 'SEHAT'
      ? 'bg-emerald-500/15 text-emerald-200 border-emerald-400/30'
      : health.level === 'CUKUP'
        ? 'bg-amber-500/15 text-amber-200 border-amber-400/30'
        : 'bg-rose-500/20 text-rose-200 border-rose-400/35';

  return (
    <div
      className="animate-backdrop fixed inset-0 z-40 flex items-end justify-center bg-slate-950/60 backdrop-blur-[2px] p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-editor-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="animate-sheet-up pb-safe flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-t-[28px] border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-slate-800 dark:bg-[#132136]">
        <div className="flex justify-center pt-3 pb-0.5 sm:hidden">
          <span className="h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Calculator className="h-5 w-5 text-[#0F2744] dark:text-[#60A5FA]" />
            <h2 id="product-editor-title" className="text-base font-bold">
              {editing ? 'Ubah Produk & Kalkulasi HPP' : 'Kalkulator HPP & Produk Baru'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Tutup kalkulator produk"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid flex-1 overflow-y-auto lg:grid-cols-12">
          {/* Left Column: Inputs */}
          <div className="space-y-6 p-6 lg:col-span-7 lg:border-r lg:border-slate-200 dark:lg:border-slate-800">
            {/* Mode Switch */}
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                Mode Perhitungan HPP
              </p>
              <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-1 dark:border-slate-700 dark:bg-[#0E1A2B]">
                <button
                  type="button"
                  onClick={() => setMode('RECIPE')}
                  className={`min-h-[42px] rounded-lg px-3 text-sm font-semibold transition ${
                    mode === 'RECIPE'
                      ? 'bg-[#0F2744] text-white dark:bg-[#2563EB]'
                      : 'text-slate-600 hover:text-[#0F172A] dark:text-slate-300'
                  }`}
                >
                  Resep Bahan
                </button>
                <button
                  type="button"
                  onClick={() => setMode('RESELL')}
                  className={`min-h-[42px] rounded-lg px-3 text-sm font-semibold transition ${
                    mode === 'RESELL'
                      ? 'bg-[#0F2744] text-white dark:bg-[#2563EB]'
                      : 'text-slate-600 hover:text-[#0F172A] dark:text-slate-300'
                  }`}
                >
                  Beli-Jual / Reseller
                </button>
              </div>
            </div>

            {/* Basic Identity */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Nama Produk *
                </label>
                <input
                  type="text"
                  required
                  maxLength={LIMITS.MAX_NAME_LEN}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={
                    mode === 'RECIPE'
                      ? 'Contoh: Es Kopi Susu Gula Aren'
                      : 'Contoh: Kemeja Katun Polos'
                  }
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-[#0E1A2B]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Kategori
                </label>
                <input
                  type="text"
                  maxLength={LIMITS.MAX_CATEGORY_LEN}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Minuman, Makanan, Fashion"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-[#0E1A2B]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Satuan Jual
                  </label>
                  <input
                    type="text"
                    maxLength={LIMITS.MAX_UNIT_LABEL_LEN}
                    value={unitLabel}
                    onChange={(e) => setUnitLabel(e.target.value)}
                    placeholder="cup / pcs"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-[#0E1A2B]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    SKU
                  </label>
                  <input
                    type="text"
                    maxLength={LIMITS.MAX_SKU_LEN}
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="Opsional"
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-[#0E1A2B]"
                  />
                </div>
              </div>
            </div>

            {mode === 'RECIPE' ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold">Komposisi Bahan Baku</h3>
                  <button
                    type="button"
                    onClick={onQuickCreateIngredient}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline dark:text-[#60A5FA]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Bahan Baru
                  </button>
                </div>

                {ingredients.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    Belum ada master bahan baku. Klik <strong>+ Bahan Baru</strong> di atas untuk
                    menambahkannya langsung tanpa menutup halaman ini.
                  </div>
                ) : (
                  <div className="grid grid-cols-12 gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-3 dark:border-slate-700 dark:bg-[#0E1A2B]">
                    <select
                      aria-label="Pilih bahan baku"
                      value={selectedIngredientId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setSelectedIngredientId(nextId);
                        const found = ingredients.find((i) => i.id === nextId);
                        if (found) setUsageUnit(found.baseUnit);
                      }}
                      className="col-span-12 h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-sm sm:col-span-5 dark:border-slate-700 dark:bg-[#132136]"
                    >
                      {ingredients.map((ing) => (
                        <option key={ing.id} value={ing.id}>
                          {ing.name} ({formatUnitCost(ing.costPerBaseUnit)}/
                          {getUnitShortLabel(ing.baseUnit)})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      aria-label="Takaran bahan"
                      value={usageQty}
                      onChange={(e) => setUsageQty(e.target.value)}
                      placeholder="Takaran"
                      className="font-num col-span-5 h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-sm sm:col-span-3 dark:border-slate-700 dark:bg-[#132136]"
                    />
                    <select
                      aria-label="Satuan pakai"
                      value={usageUnit}
                      onChange={(e) => setUsageUnit(e.target.value as PurchaseUnit)}
                      className="col-span-4 h-10 rounded-lg border border-slate-200 bg-white px-2 text-sm sm:col-span-2 dark:border-slate-700 dark:bg-[#132136]"
                    >
                      {compatibleUnits.map((u) => (
                        <option key={u} value={u}>
                          {getUnitShortLabel(u)}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={handleAddRecipeRow}
                      className="col-span-3 flex h-10 items-center justify-center rounded-lg bg-[#0F2744] text-xs font-semibold text-white hover:bg-[#18365B] sm:col-span-2 dark:bg-[#2563EB]"
                    >
                      Tambah
                    </button>
                  </div>
                )}

                {recipeItems.length > 0 && (
                  <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
                    {recipeItems.map((item, idx) => (
                      <li
                        key={`${item.ingredientId}-${idx}`}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-medium">{item.ingredientName}</p>
                          <p className="font-num text-xs text-slate-500 dark:text-slate-400">
                            {item.qty} {getUnitShortLabel(item.unit)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="font-num text-xs font-semibold">
                            {formatRupiah(item.lineCost)}
                          </span>
                          <button
                            type="button"
                            aria-label={`Hapus ${item.ingredientName}`}
                            onClick={() => handleRemoveRecipeRow(idx)}
                            className="rounded-lg p-1 text-slate-400 hover:text-[#BE123C]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                {/* Production Costs & Batch Yield */}
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Hasil / Batch ({unitLabel || 'unit'}) *
                    </label>
                    <input
                      type="number"
                      min="0.01"
                      step="any"
                      inputMode="decimal"
                      value={batchYield}
                      onChange={(e) => setBatchYield(e.target.value)}
                      className="font-num h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0E1A2B]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Susut / Waste Bahan (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="95"
                      step="any"
                      inputMode="decimal"
                      value={wastePercent}
                      onChange={(e) => setWastePercent(e.target.value)}
                      className="font-num h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0E1A2B]"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Biaya Kemasan (Rp)
                      </label>
                      <button
                        type="button"
                        onClick={() => setPackagingPerBatch((v) => !v)}
                        className="text-[11px] font-semibold text-[#2563EB] hover:underline dark:text-[#60A5FA]"
                      >
                        {packagingPerBatch ? 'Per batch' : 'Per unit'}
                      </button>
                    </div>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={packagingCost}
                      onChange={(e) => setPackagingCost(e.target.value)}
                      className="font-num h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0E1A2B]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Tenaga Kerja / BTKL (Rp)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={laborCost}
                      onChange={(e) => setLaborCost(e.target.value)}
                      className="font-num h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0E1A2B]"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Overhead Produksi — gas, listrik, air (Rp / batch)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={overheadCost}
                      onChange={(e) => setOverheadCost(e.target.value)}
                      className="font-num h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0E1A2B]"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold">Biaya Kulakan / Beli-Jual</h3>
                  <button
                    type="button"
                    onClick={() => setShowWeightedDialog((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#0F2744] hover:bg-slate-50 dark:border-slate-700 dark:text-[#60A5FA] dark:hover:bg-slate-800"
                  >
                    <Scale className="h-3.5 w-3.5" />
                    Hitung Rata-Rata Tertimbang
                  </button>
                </div>

                {showWeightedDialog && (
                  <div className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/60 p-4 dark:border-blue-900/60 dark:bg-[#0E1A2B]">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-[#0F2744] dark:text-[#60A5FA]">
                        Kalkulator HPP Rata-Rata Tertimbang
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowWeightedDialog(false)}
                        className="text-xs text-slate-500 hover:underline"
                      >
                        Tutup
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5 text-xs">
                      <div>
                        <label className="mb-1 block font-medium">Stok Lama (unit)</label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={oldStockQty}
                          onChange={(e) => setOldStockQty(e.target.value)}
                          className="font-num h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 dark:border-slate-700 dark:bg-[#132136]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-medium">HPP Lama / unit (Rp)</label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={oldHppPerUnit}
                          onChange={(e) => setOldHppPerUnit(e.target.value)}
                          className="font-num h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 dark:border-slate-700 dark:bg-[#132136]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-medium">Stok Masuk Baru (unit)</label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={newStockQty}
                          onChange={(e) => setNewStockQty(e.target.value)}
                          className="font-num h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 dark:border-slate-700 dark:bg-[#132136]"
                        />
                      </div>
                      <div>
                        <div className="mb-1 flex items-center justify-between">
                          <label className="font-medium">Harga Beli Baru</label>
                          <button
                            type="button"
                            onClick={() => setNewPriceIsPerUnit((v) => !v)}
                            className="text-[10px] font-semibold text-[#2563EB] dark:text-[#60A5FA]"
                          >
                            {newPriceIsPerUnit ? 'Per unit' : 'Total + ongkir'}
                          </button>
                        </div>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={newPurchaseInput}
                          onChange={(e) => setNewPurchaseInput(e.target.value)}
                          className="font-num h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 dark:border-slate-700 dark:bg-[#132136]"
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-blue-200/70 pt-2.5 dark:border-slate-800">
                      <div className="text-xs">
                        <span className="text-slate-600 dark:text-slate-400">
                          Total {weightedResult.totalStock} unit →{' '}
                        </span>
                        <strong className="font-num text-[#0F2744] dark:text-white">
                          {formatRupiah(weightedResult.weightedAverageHpp)} / unit
                        </strong>
                      </div>
                      <button
                        type="button"
                        disabled={weightedResult.weightedAverageHpp <= 0}
                        onClick={handleApplyWeightedAverage}
                        className="rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                      >
                        Terapkan ke Harga Beli
                      </button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Harga Beli (Rp)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={resellPurchasePrice}
                      onChange={(e) => setResellPurchasePrice(e.target.value)}
                      className="font-num h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0E1A2B]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Isi per Pack / Dus *
                    </label>
                    <input
                      type="number"
                      min="0.01"
                      step="any"
                      inputMode="decimal"
                      value={resellPackQty}
                      onChange={(e) => setResellPackQty(e.target.value)}
                      className="font-num h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0E1A2B]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Ongkir Masuk (Rp)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={resellShippingCost}
                      onChange={(e) => setResellShippingCost(e.target.value)}
                      className="font-num h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0E1A2B]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Biaya Admin / Pajak (Rp)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={resellAdminCost}
                      onChange={(e) => setResellAdminCost(e.target.value)}
                      className="font-num h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0E1A2B]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Diskon Pembelian (Rp)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={resellDiscount}
                      onChange={(e) => setResellDiscount(e.target.value)}
                      className="font-num h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0E1A2B]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Kemasan Jual / unit (Rp)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={packagingCost}
                      onChange={(e) => setPackagingCost(e.target.value)}
                      className="font-num h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-[#0E1A2B]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Notes & Active Flag */}
            <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Catatan Produk (opsional)
                </label>
                <textarea
                  rows={2}
                  maxLength={LIMITS.MAX_NOTE_LEN}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Catatan resep, ukuran kemasan, atau supplier..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-[#0E1A2B]"
                />
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#0F2744]"
                />
                <span>Tampilkan produk ini pada pencatatan penjualan</span>
              </label>
            </div>
          </div>

          {/* Right Column: Live Sticky HPP & Two-Way Pricing Simulator */}
          <div className="flex flex-col justify-between bg-[#F8FAFC] p-6 lg:col-span-5 dark:bg-[#0E1A2B]">
            <div className="space-y-5 lg:sticky lg:top-0">
              <div className="rounded-2xl bg-[#0F2744] p-5 text-white dark:border dark:border-slate-700 dark:bg-[#132136]">
                <p className="text-xs text-slate-300">HPP Final per {unitLabel || 'unit'}</p>
                <p className="font-num mt-1 text-3xl font-bold tracking-tight">
                  {formatRupiah(hppPerUnit)}
                </p>

                {mode === 'RECIPE' ? (
                  <dl className="mt-4 space-y-1.5 border-t border-white/15 pt-3 text-xs text-slate-300">
                    <div className="flex justify-between">
                      <dt>Bahan baku ({recipeItems.length})</dt>
                      <dd className="font-num text-white">
                        {formatRupiah(recipeBreakdown.ingredientsTotal)}
                      </dd>
                    </div>
                    {recipeBreakdown.wasteCost > 0 && (
                      <div className="flex justify-between">
                        <dt>Susut / waste</dt>
                        <dd className="font-num text-white">
                          {formatRupiah(recipeBreakdown.wasteCost)}
                        </dd>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <dt>Kemasan + BTKL + Overhead</dt>
                      <dd className="font-num text-white">
                        {formatRupiah(
                          recipeBreakdown.packagingBatchTotal +
                            recipeBreakdown.laborTotal +
                            recipeBreakdown.overheadTotal
                        )}
                      </dd>
                    </div>
                    <div className="flex justify-between border-t border-white/10 pt-1.5 font-semibold text-white">
                      <dt>Total biaya batch</dt>
                      <dd className="font-num">{formatRupiah(recipeBreakdown.totalBatchCost)}</dd>
                    </div>
                  </dl>
                ) : (
                  <dl className="mt-4 space-y-1.5 border-t border-white/15 pt-3 text-xs text-slate-300">
                    <div className="flex justify-between">
                      <dt>Modal beli bersih / unit</dt>
                      <dd className="font-num text-white">
                        {formatRupiah(resellBreakdown.unitPurchaseCost)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Ongkir &amp; admin / unit</dt>
                      <dd className="font-num text-white">
                        {formatRupiah(resellBreakdown.unitAdditionalCost)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt>Kemasan / unit</dt>
                      <dd className="font-num text-white">
                        {formatRupiah(resellBreakdown.packagingPerUnit)}
                      </dd>
                    </div>
                  </dl>
                )}

                <div className={`mt-4 rounded-xl border px-3.5 py-2.5 text-xs ${healthBannerClass}`}>
                  <div className="flex items-center justify-between font-semibold">
                    <span>{health.label}</span>
                    <span className="font-num">{formatPercent(livePricing.marginPercent)}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] opacity-90">{health.description}</p>
                </div>
              </div>

              {/* Two-Way Linked Inputs */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold">Simulator Harga Jual Dua Arah</h3>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Target Margin (%)
                    </label>
                    <input
                      type="number"
                      step="any"
                      inputMode="decimal"
                      value={marginDisplayValue}
                      onChange={(e) => {
                        setPricingDriver('MARGIN');
                        setTargetMarginStr(e.target.value);
                      }}
                      className="font-num h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-[#132136]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Target Markup (%)
                    </label>
                    <input
                      type="number"
                      step="any"
                      inputMode="decimal"
                      value={markupDisplayValue}
                      onChange={(e) => {
                        setPricingDriver('MARKUP');
                        setTargetMarkupStr(e.target.value);
                      }}
                      className="font-num h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-[#132136]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Harga Jual (Rp / {unitLabel || 'unit'})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    inputMode="decimal"
                    value={priceDisplayValue}
                    onChange={(e) => {
                      setPricingDriver('PRICE');
                      setSellingPriceStr(e.target.value);
                    }}
                    className="font-num h-12 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base font-bold text-[#0F2744] focus:border-[#2563EB] focus:outline-none dark:border-slate-600 dark:bg-[#132136] dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Komisi Marketplace / Promo (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="95"
                    step="any"
                    inputMode="decimal"
                    value={commissionStr}
                    onChange={(e) => setCommissionStr(e.target.value)}
                    placeholder="0"
                    className="font-num h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-[#132136]"
                  />
                </div>

                {!livePricing.isValidDenominator && (
                  <p className="text-xs font-medium text-[#BE123C] dark:text-rose-400">
                    Target margin + komisi tidak boleh mencapai atau melebihi 100%.
                  </p>
                )}

                <dl className="space-y-1.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs dark:border-slate-800 dark:bg-[#132136]">
                  {commissionPercent > 0 && (
                    <>
                      <div className="flex justify-between text-slate-500 dark:text-slate-400">
                        <dt>Potongan komisi ({formatPercent(commissionPercent)})</dt>
                        <dd className="font-num">-{formatRupiah(livePricing.commissionAmount)}</dd>
                      </div>
                      <div className="flex justify-between text-slate-600 dark:text-slate-300">
                        <dt>Diterima bersih</dt>
                        <dd className="font-num font-medium">
                          {formatRupiah(livePricing.netReceived)}
                        </dd>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between text-sm font-bold">
                    <dt>Laba Bersih / unit</dt>
                    <dd
                      className={`font-num ${
                        livePricing.profitPerUnit >= 0
                          ? 'text-[#0E8A5F] dark:text-emerald-400'
                          : 'text-[#BE123C] dark:text-rose-400'
                      }`}
                    >
                      {formatRupiah(livePricing.profitPerUnit)}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
              {error && (
                <p className="text-xs font-medium text-[#BE123C] dark:text-rose-400" role="alert">
                  {error}
                </p>
              )}
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={saving}
                  className="min-h-[46px] flex-1 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#132136] dark:text-slate-200"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || !livePricing.isValidDenominator}
                  className="min-h-[46px] flex-[1.6] rounded-xl bg-[#0F2744] px-5 text-sm font-semibold text-white transition hover:bg-[#18365B] disabled:opacity-60 dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
                >
                  {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Simpan Produk'}
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
