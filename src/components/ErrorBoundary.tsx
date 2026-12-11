import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let readable = 'Terjadi kendala tak terduga saat memuat data.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed.error?.toLowerCase().includes('permission')) {
        readable =
          'Akses data ditolak oleh aturan keamanan. Pastikan Anda masuk dengan akun Google terverifikasi lalu muat ulang.';
      } else if (parsed.error) {
        readable = parsed.error;
      }
    } catch {
      if (error.message && error.message.length < 220) {
        readable = error.message;
      }
    }
    return { hasError: true, message: readable };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('LabaKu ErrorBoundary:', error, info);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F3F5F9] p-6 text-[#0F172A] dark:bg-[#0B1422] dark:text-[#F1F5F9]">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 dark:border-slate-800 dark:bg-[#132136]">
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFE4E6] text-[#BE123C] dark:bg-rose-950/60 dark:text-rose-300">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <h1 className="text-lg font-bold tracking-tight">Halaman Perlu Dimuat Ulang</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F2744] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#18365B] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
            >
              <RotateCcw className="h-4 w-4" />
              Muat Ulang Aplikasi
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
