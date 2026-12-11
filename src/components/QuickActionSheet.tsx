import {
  Bot,
  Calculator,
  ChevronRight,
  FileSpreadsheet,
  PackagePlus,
  Receipt,
  ShoppingBag,
  X,
} from 'lucide-react';

interface QuickActionSheetProps {
  open: boolean;
  onClose: () => void;
  onSale: () => void;
  onExpense: () => void;
  onProduct: () => void;
  onIngredient: () => void;
  onChat: () => void;
  onExport: () => void;
}

export function QuickActionSheet({
  open,
  onClose,
  onSale,
  onExpense,
  onProduct,
  onIngredient,
  onChat,
  onExport,
}: QuickActionSheetProps) {
  if (!open) return null;

  const actions = [
    {
      label: 'Catat Penjualan',
      desc: 'Kasir cepat dengan snapshot HPP terkunci',
      icon: ShoppingBag,
      tone: 'bg-[#E6F4EF] text-[#0E8A5F] dark:bg-emerald-950/60 dark:text-emerald-300',
      onClick: () => {
        onClose();
        onSale();
      },
    },
    {
      label: 'Catat Beban Usaha',
      desc: 'Listrik, sewa, gaji, iklan & biaya lainnya',
      icon: Receipt,
      tone: 'bg-[#FEF3C7] text-[#B45309] dark:bg-amber-950/60 dark:text-amber-300',
      onClick: () => {
        onClose();
        onExpense();
      },
    },
    {
      label: 'Hitung HPP & Produk Baru',
      desc: 'Mode Resep Bahan atau Beli-Jual + simulator',
      icon: Calculator,
      tone: 'bg-[#E6EBF2] text-[#0F2744] dark:bg-[#1B314F] dark:text-[#60A5FA]',
      onClick: () => {
        onClose();
        onProduct();
      },
    },
    {
      label: 'Tambah Bahan Baku',
      desc: 'Master bahan dengan konversi satuan otomatis',
      icon: PackagePlus,
      tone: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
      onClick: () => {
        onClose();
        onIngredient();
      },
    },
    {
      label: 'Tanya LabaBot AI',
      desc: 'Bot AI cek HPP, margin tipis & simulasi harga',
      icon: Bot,
      tone: 'bg-sky-50 text-[#0284C7] dark:bg-sky-950/60 dark:text-sky-300',
      onClick: () => {
        onClose();
        onChat();
      },
    },
    {
      label: 'Ekspor Laporan Excel',
      desc: 'Unduh atau bagikan file .xlsx multi-sheet',
      icon: FileSpreadsheet,
      tone: 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-sky-300',
      onClick: () => {
        onClose();
        onExport();
      },
    },
  ];

  return (
    <div
      className="animate-backdrop fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 backdrop-blur-[2px] md:hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-action-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-sheet-up pb-safe w-full rounded-t-[28px] bg-white shadow-2xl dark:border-t dark:border-slate-800 dark:bg-[#132136]">
        <div className="flex justify-center pt-3 pb-1">
          <span className="h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>
        <div className="flex items-center justify-between px-5 pt-2 pb-3">
          <h2 id="quick-action-title" className="text-base font-extrabold tracking-tight">
            Aksi Cepat
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup aksi cepat"
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 active:bg-slate-100 dark:text-slate-400 dark:active:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <ul className="divide-y divide-slate-100 px-3 pb-4 dark:divide-slate-800/80">
          {actions.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.label}>
                <button
                  type="button"
                  onClick={item.onClick}
                  className="flex min-h-[64px] w-full items-center gap-3.5 rounded-2xl px-2.5 py-2.5 text-left transition active:scale-[0.985] active:bg-slate-50 dark:active:bg-slate-800/60"
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${item.tone}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-[#0F172A] dark:text-white">
                      {item.label}
                    </span>
                    <span className="mt-0.5 block truncate text-xs text-slate-500 dark:text-slate-400">
                      {item.desc}
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
