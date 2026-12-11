import { type FormEvent, useEffect, useState } from 'react';
import { Receipt, X } from 'lucide-react';
import { formatDateInput, parseDateInputToMillis } from '../lib/format.ts';
import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_LABELS,
  LIMITS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHODS,
  type ExpenseCategory,
  type ExpenseInput,
  type ExpenseTransaction,
  type PaymentMethod,
} from '../types/business.ts';

interface ExpenseModalProps {
  open: boolean;
  editing: ExpenseTransaction | null;
  onClose: () => void;
  onSave: (input: ExpenseInput, editingId?: string) => Promise<void>;
}

export function ExpenseModal({ open, editing, onClose, onSave }: ExpenseModalProps) {
  const [category, setCategory] = useState<ExpenseCategory>('UTILITAS');
  const [description, setDescription] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [dateStr, setDateStr] = useState(() => formatDateInput(Date.now()));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('TUNAI');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setCategory(editing.category);
      setDescription(editing.description);
      setAmountStr(String(editing.amount));
      setDateStr(formatDateInput(editing.transactionDate));
      setPaymentMethod(editing.paymentMethod);
      setNotes(editing.notes);
    } else {
      setCategory('UTILITAS');
      setDescription('');
      setAmountStr('');
      setDateStr(formatDateInput(Date.now()));
      setPaymentMethod('TUNAI');
      setNotes('');
    }
    setError(null);
    setSaving(false);
  }, [open, editing]);

  if (!open) return null;

  const amount = Number.parseFloat(amountStr.replace(',', '.')) || 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = description.trim();
    if (!trimmed) {
      setError('Deskripsi pengeluaran wajib diisi.');
      return;
    }
    if (amount <= 0) {
      setError('Nominal beban harus lebih dari Rp 0.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSave(
        {
          transactionDate: parseDateInputToMillis(dateStr),
          category,
          description: trimmed,
          amount,
          paymentMethod,
          notes: notes.trim(),
        },
        editing?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan beban usaha.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="animate-backdrop fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-[2px] p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="expense-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="animate-sheet-up pb-safe max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-[28px] border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-slate-800 dark:bg-[#132136]">
        <div className="flex justify-center pt-3 pb-0.5 sm:hidden">
          <span className="h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Receipt className="h-5 w-5 text-[#B45309] dark:text-amber-400" />
            <h2 id="expense-modal-title" className="text-base font-bold">
              {editing ? 'Ubah Beban Usaha' : 'Catat Beban Operasional'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Tutup form beban"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Kategori Beban *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-[#0E1A2B]"
            >
              {EXPENSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {EXPENSE_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Deskripsi Pengeluaran *
            </label>
            <input
              type="text"
              required
              maxLength={LIMITS.MAX_DESCRIPTION_LEN}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Token listrik toko, Sewa kios bulan ini"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-[#0E1A2B]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Nominal (Rp) *
              </label>
              <input
                type="number"
                min="1"
                step="any"
                required
                inputMode="decimal"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="150000"
                className="font-num h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-[#0E1A2B]"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Tanggal *
              </label>
              <input
                type="date"
                required
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-[#0E1A2B]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Metode Pembayaran
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PAYMENT_METHODS.map((pm) => (
                <button
                  key={pm}
                  type="button"
                  onClick={() => setPaymentMethod(pm)}
                  className={`min-h-[38px] rounded-xl border px-2 text-xs font-semibold transition ${
                    paymentMethod === pm
                      ? 'border-[#0F2744] bg-[#0F2744] text-white dark:border-[#2563EB] dark:bg-[#2563EB]'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0E1A2B] dark:text-slate-200'
                  }`}
                >
                  {PAYMENT_METHOD_LABELS[pm]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Catatan (opsional)
            </label>
            <input
              type="text"
              maxLength={LIMITS.MAX_NOTE_LEN}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Nomor struk atau keterangan tambahan"
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-[#0E1A2B]"
            />
          </div>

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
              {saving ? 'Menyimpan...' : editing ? 'Simpan Perubahan' : 'Simpan Beban'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
