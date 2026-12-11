import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  tone: 'success' | 'error' | 'info';
  text: string;
}

interface SnackbarProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Snackbar({ toast, onDismiss }: SnackbarProps) {
  if (!toast) return null;

  const toneStyle =
    toast.tone === 'success'
      ? 'border-emerald-700/20 bg-[#0F2744] text-white dark:border-emerald-500/30 dark:bg-[#132136]'
      : toast.tone === 'error'
        ? 'border-rose-700/30 bg-[#9F1239] text-white'
        : 'border-slate-700/30 bg-[#1E293B] text-white';

  const Icon =
    toast.tone === 'success'
      ? CheckCircle2
      : toast.tone === 'error'
        ? AlertCircle
        : Info;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[92px] z-50 flex justify-center px-4 md:bottom-6"
    >
      <div
        className={`pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-xl border px-4 py-3 shadow-lg ${toneStyle}`}
      >
        <Icon className="h-4 w-4 shrink-0 opacity-95" />
        <p className="flex-1 text-sm font-medium leading-snug">{toast.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup notifikasi"
          className="rounded-lg p-1 text-white/75 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
