import { useMemo, useState } from 'react';
import {
  Bot,
  Edit3,
  Eye,
  EyeOff,
  Package,
  Plus,
  Search,
  Trash2,
  Wheat,
} from 'lucide-react';
import {
  formatNumber,
  formatPercent,
  formatRupiah,
  formatUnitCost,
} from '../lib/format.ts';
import { findImpactedRecipeProducts, getMarginHealth } from '../lib/hppCalculator.ts';
import { getUnitShortLabel } from '../lib/unitConverter.ts';
import type { Ingredient, Product } from '../types/business.ts';

type ProductsSubTab = 'CATALOG' | 'INGREDIENTS';
type CatalogFilter = 'ALL' | 'RECIPE' | 'RESELL' | 'LOW_MARGIN';
type CatalogSort = 'UPDATED' | 'NAME' | 'MARGIN_DESC' | 'MARGIN_ASC' | 'HPP_DESC';

interface ProductsViewProps {
  products: Product[];
  ingredients: Ingredient[];
  onAddProduct: () => void;
  onEditProduct: (product: Product) => void;
  onToggleProductActive: (product: Product) => void;
  onDeleteProduct: (product: Product) => Promise<void>;
  onAddIngredient: () => void;
  onEditIngredient: (ingredient: Ingredient) => void;
  onDeleteIngredient: (ingredient: Ingredient) => Promise<void>;
  onOpenChat: () => void;
  onAskProductHpp: (product: Product) => void;
}

export function ProductsView({
  products,
  ingredients,
  onAddProduct,
  onEditProduct,
  onToggleProductActive,
  onDeleteProduct,
  onAddIngredient,
  onEditIngredient,
  onDeleteIngredient,
  onOpenChat,
  onAskProductHpp,
}: ProductsViewProps) {
  const [subTab, setSubTab] = useState<ProductsSubTab>('CATALOG');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<CatalogFilter>('ALL');
  const [sort, setSort] = useState<CatalogSort>('UPDATED');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyDeleteId, setBusyDeleteId] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (filter === 'RECIPE' && p.mode !== 'RECIPE') return false;
      if (filter === 'RESELL' && p.mode !== 'RESELL') return false;
      if (filter === 'LOW_MARGIN' && !(p.sellingPrice > 0 && p.marginPercent < 15)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      );
    });
    const sorted = [...list];
    switch (sort) {
      case 'NAME':
        sorted.sort((a, b) => a.name.localeCompare(b.name, 'id'));
        break;
      case 'MARGIN_DESC':
        sorted.sort((a, b) => b.marginPercent - a.marginPercent);
        break;
      case 'MARGIN_ASC':
        sorted.sort((a, b) => a.marginPercent - b.marginPercent);
        break;
      case 'HPP_DESC':
        sorted.sort((a, b) => b.hppPerUnit - a.hppPerUnit);
        break;
      case 'UPDATED':
      default:
        sorted.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        break;
    }
    return sorted;
  }, [products, search, filter, sort]);

  const filteredIngredients = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ingredients;
    return ingredients.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        i.supplier.toLowerCase().includes(q)
    );
  }, [ingredients, search]);

  const handleConfirmDeleteProduct = async (product: Product) => {
    setBusyDeleteId(product.id);
    try {
      await onDeleteProduct(product);
      setConfirmDeleteId(null);
    } finally {
      setBusyDeleteId(null);
    }
  };

  const handleConfirmDeleteIngredient = async (ingredient: Ingredient) => {
    setBusyDeleteId(ingredient.id);
    try {
      await onDeleteIngredient(ingredient);
      setConfirmDeleteId(null);
    } finally {
      setBusyDeleteId(null);
    }
  };

  const healthColor = (margin: number) => {
    const level = getMarginHealth(margin).level;
    if (level === 'SEHAT') return 'text-[#0E8A5F] dark:text-emerald-400';
    if (level === 'CUKUP') return 'text-[#B45309] dark:text-amber-400';
    return 'text-[#BE123C] dark:text-rose-400';
  };

  return (
    <div className="space-y-5">
      {/* Sub-tabs & Primary CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Kategori data produk"
          className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#132136]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'CATALOG'}
            onClick={() => {
              setSubTab('CATALOG');
              setConfirmDeleteId(null);
            }}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-4 text-sm font-semibold transition ${
              subTab === 'CATALOG'
                ? 'bg-[#0F2744] text-white dark:bg-[#2563EB]'
                : 'text-slate-600 hover:text-[#0F172A] dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <Package className="h-4 w-4" />
            Produk ({products.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'INGREDIENTS'}
            onClick={() => {
              setSubTab('INGREDIENTS');
              setConfirmDeleteId(null);
            }}
            className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg px-4 text-sm font-semibold transition ${
              subTab === 'INGREDIENTS'
                ? 'bg-[#0F2744] text-white dark:bg-[#2563EB]'
                : 'text-slate-600 hover:text-[#0F172A] dark:text-slate-300 dark:hover:text-white'
            }`}
          >
            <Wheat className="h-4 w-4" />
            Bahan Baku ({ingredients.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenChat}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#0F2744] transition hover:bg-[#EFF6FF] dark:border-slate-700 dark:bg-[#132136] dark:text-[#93C5FD] dark:hover:bg-[#1B314F]"
          >
            <Bot className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" />
            LabaBot AI
          </button>
          <button
            type="button"
            onClick={subTab === 'CATALOG' ? onAddProduct : onAddIngredient}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F2744] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#18365B] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
          >
            <Plus className="h-4 w-4" />
            {subTab === 'CATALOG' ? 'Tambah Produk & HPP' : 'Tambah Bahan Baku'}
          </button>
        </div>
      </div>

      {/* Search & Filters Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-[#132136]">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              subTab === 'CATALOG'
                ? 'Cari nama produk, kategori, atau SKU...'
                : 'Cari nama bahan, kategori, atau pemasok...'
            }
            className="h-10 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] pr-3 pl-10 text-sm text-[#0F172A] placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#0E1A2B] dark:text-white"
          />
        </div>

        {subTab === 'CATALOG' && (
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['ALL', 'Semua'],
                ['RECIPE', 'Resep'],
                ['RESELL', 'Beli-Jual'],
                ['LOW_MARGIN', 'Margin Tipis'],
              ] as [CatalogFilter, string][]
            ).map(([code, label]) => (
              <button
                key={code}
                type="button"
                onClick={() => setFilter(code)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  filter === code
                    ? 'bg-[#E6EBF2] text-[#0F2744] dark:bg-[#1C3252] dark:text-[#60A5FA]'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            ))}

            <select
              aria-label="Urutkan produk"
              value={sort}
              onChange={(e) => setSort(e.target.value as CatalogSort)}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-[#0E1A2B] dark:text-slate-200"
            >
              <option value="UPDATED">Terbaru</option>
              <option value="NAME">Nama A–Z</option>
              <option value="MARGIN_DESC">Margin Tertinggi</option>
              <option value="MARGIN_ASC">Margin Terendah</option>
              <option value="HPP_DESC">HPP Tertinggi</option>
            </select>
          </div>
        )}
      </div>

      {/* Content List */}
      {subTab === 'CATALOG' ? (
        filteredProducts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-[#132136]">
            <Package className="mx-auto h-9 w-9 text-slate-400" />
            <h2 className="mt-3 text-base font-bold">
              {products.length === 0 ? 'Katalog Produk Masih Kosong' : 'Produk Tidak Ditemukan'}
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
              {products.length === 0
                ? 'Hitung HPP produk pertama Anda menggunakan mode Resep Bahan atau Beli-Jual lengkap dengan simulator harga jual.'
                : 'Coba ubah kata kunci pencarian atau pilih filter lainnya.'}
            </p>
            {products.length === 0 && (
              <button
                type="button"
                onClick={onAddProduct}
                className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F2744] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#18365B] dark:bg-[#2563EB]"
              >
                <Plus className="h-4 w-4" />
                Buat Produk Pertama
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#132136]">
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F8FAFC] text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-[#0E1A2B] dark:text-slate-400">
                    <th className="px-5 py-3.5">Produk</th>
                    <th className="px-4 py-3.5 text-right">HPP / Unit</th>
                    <th className="px-4 py-3.5 text-right">Harga Jual</th>
                    <th className="px-4 py-3.5 text-right">Laba / Unit</th>
                    <th className="px-4 py-3.5 text-right">Margin</th>
                    <th className="px-5 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredProducts.map((product) => {
                    const health = getMarginHealth(product.marginPercent);
                    const isConfirming = confirmDeleteId === product.id;
                    return (
                      <tr
                        key={product.id}
                        className={`transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40 ${
                          !product.isActive ? 'opacity-60' : ''
                        }`}
                      >
                        <td className="px-5 py-4">
                          <p className="font-semibold text-[#0F172A] dark:text-white">
                            {product.name}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {product.mode === 'RECIPE' ? 'Resep' : 'Beli-Jual'}
                            {product.category ? ` · ${product.category}` : ''}
                            {` · /${product.unitLabel}`}
                            {!product.isActive ? ' · Nonaktif' : ''}
                          </p>
                        </td>
                        <td className="font-num px-4 py-4 text-right text-slate-700 dark:text-slate-200">
                          {formatRupiah(product.hppPerUnit)}
                        </td>
                        <td className="font-num px-4 py-4 text-right font-semibold">
                          {formatRupiah(product.sellingPrice)}
                        </td>
                        <td
                          className={`font-num px-4 py-4 text-right font-medium ${
                            product.profitPerUnit >= 0
                              ? 'text-[#0E8A5F] dark:text-emerald-400'
                              : 'text-[#BE123C] dark:text-rose-400'
                          }`}
                        >
                          {formatRupiah(product.profitPerUnit)}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <span className={`font-num font-bold ${healthColor(product.marginPercent)}`}>
                            {formatPercent(product.marginPercent)}
                          </span>
                          <p className={`text-[11px] font-medium ${healthColor(product.marginPercent)}`}>
                            {health.shortLabel}
                          </p>
                        </td>
                        <td className="px-5 py-4 text-right">
                          {isConfirming ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={busyDeleteId === product.id}
                                onClick={() => handleConfirmDeleteProduct(product)}
                                className="rounded-lg bg-[#BE123C] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#9F1239] disabled:opacity-60"
                              >
                                Hapus
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                title={`Cek HPP ${product.name} via chat`}
                                aria-label={`Cek HPP ${product.name} via chat`}
                                onClick={() => onAskProductHpp(product)}
                                className="rounded-lg p-2 text-[#2563EB] transition hover:bg-[#EFF6FF] dark:text-[#60A5FA] dark:hover:bg-[#1B314F]"
                              >
                                <Bot className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                title={product.isActive ? 'Nonaktifkan dari kasir' : 'Aktifkan ke kasir'}
                                aria-label={product.isActive ? 'Nonaktifkan produk' : 'Aktifkan produk'}
                                onClick={() => onToggleProductActive(product)}
                                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-[#0F2744] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                              >
                                {product.isActive ? (
                                  <Eye className="h-4 w-4" />
                                ) : (
                                  <EyeOff className="h-4 w-4" />
                                )}
                              </button>
                              <button
                                type="button"
                                aria-label={`Edit ${product.name}`}
                                onClick={() => onEditProduct(product)}
                                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-[#0F2744] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                              >
                                <Edit3 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Hapus ${product.name}`}
                                onClick={() => setConfirmDeleteId(product.id)}
                                className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-[#BE123C] dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile / Tablet Rows */}
            <ul className="divide-y divide-slate-100 lg:hidden dark:divide-slate-800">
              {filteredProducts.map((product) => {
                const health = getMarginHealth(product.marginPercent);
                const isConfirming = confirmDeleteId === product.id;
                return (
                  <li key={product.id} className={`p-4 ${!product.isActive ? 'opacity-60' : ''}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold">{product.name}</p>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {product.mode === 'RECIPE' ? 'Resep' : 'Beli-Jual'}
                          {product.category ? ` · ${product.category}` : ''}
                          {` · /${product.unitLabel}`}
                          {!product.isActive ? ' · Nonaktif' : ''}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className={`font-num text-sm font-bold ${healthColor(product.marginPercent)}`}>
                          {formatPercent(product.marginPercent)}
                        </p>
                        <p className={`text-[11px] font-medium ${healthColor(product.marginPercent)}`}>
                          {health.shortLabel}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <p className="text-slate-400">HPP</p>
                        <p className="font-num font-semibold">{formatRupiah(product.hppPerUnit)}</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Harga Jual</p>
                        <p className="font-num font-semibold">{formatRupiah(product.sellingPrice)}</p>
                      </div>
                      <div>
                        <p className="text-slate-400">Laba/unit</p>
                        <p
                          className={`font-num font-semibold ${
                            product.profitPerUnit >= 0
                              ? 'text-[#0E8A5F] dark:text-emerald-400'
                              : 'text-[#BE123C] dark:text-rose-400'
                          }`}
                        >
                          {formatRupiah(product.profitPerUnit)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                      {isConfirming ? (
                        <>
                          <span className="mr-auto text-xs text-[#BE123C] dark:text-rose-300">
                            Hapus produk ini?
                          </span>
                          <button
                            type="button"
                            disabled={busyDeleteId === product.id}
                            onClick={() => handleConfirmDeleteProduct(product)}
                            className="rounded-lg bg-[#BE123C] px-3 py-1.5 text-xs font-semibold text-white"
                          >
                            Ya, Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold dark:border-slate-700"
                          >
                            Batal
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onAskProductHpp(product)}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#EFF6FF] px-3 text-xs font-semibold text-[#1D4ED8] active:scale-95 dark:bg-[#1B314F] dark:text-[#93C5FD]"
                          >
                            <Bot className="h-3.5 w-3.5" />
                            Tanya AI
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditProduct(product)}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-[#0F2744] dark:border-slate-700 dark:text-slate-200"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Ubah HPP
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(product.id)}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-slate-500 hover:text-[#BE123C] dark:text-slate-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Hapus
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )
      ) : filteredIngredients.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-[#132136]">
          <Wheat className="mx-auto h-9 w-9 text-slate-400" />
          <h2 className="mt-3 text-base font-bold">
            {ingredients.length === 0 ? 'Master Bahan Baku Masih Kosong' : 'Bahan Tidak Ditemukan'}
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            {ingredients.length === 0
              ? 'Catat harga beli bahan baku sekali saja. Saat harga berubah, semua resep produk yang memakainya dihitung ulang otomatis.'
              : 'Coba kata kunci pencarian lain.'}
          </p>
          {ingredients.length === 0 && (
            <button
              type="button"
              onClick={onAddIngredient}
              className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F2744] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#18365B] dark:bg-[#2563EB]"
            >
              <Plus className="h-4 w-4" />
              Tambah Bahan Pertama
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#132136]">
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredIngredients.map((ing) => {
              const usedByCount = findImpactedRecipeProducts(products, ing.id).length;
              const isConfirming = confirmDeleteId === ing.id;
              return (
                <li
                  key={ing.id}
                  className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold">{ing.name}</p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-num">{formatRupiah(ing.purchasePrice)}</span> /{' '}
                      <span className="font-num">
                        {formatNumber(ing.packageQty)} {getUnitShortLabel(ing.purchaseUnit)}
                      </span>
                      {ing.category ? ` · ${ing.category}` : ''}
                      {ing.supplier ? ` · ${ing.supplier}` : ''}
                      {usedByCount > 0 ? ` · Dipakai ${usedByCount} resep` : ''}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <div className="text-left sm:text-right">
                      <p className="font-num text-sm font-bold text-[#0F2744] dark:text-[#60A5FA]">
                        {formatUnitCost(ing.costPerBaseUnit)}
                        <span className="font-sans text-xs font-normal text-slate-500 dark:text-slate-400">
                          {' '}
                          / {getUnitShortLabel(ing.baseUnit)}
                        </span>
                      </p>
                    </div>

                    {isConfirming ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyDeleteId === ing.id}
                          onClick={() => handleConfirmDeleteIngredient(ing)}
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
                          aria-label={`Edit ${ing.name}`}
                          onClick={() => onEditIngredient(ing)}
                          className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-[#0F2744] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus ${ing.name}`}
                          onClick={() => setConfirmDeleteId(ing.id)}
                          className="rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-[#BE123C] dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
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
