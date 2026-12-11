import { CheckCircle2, Download, MoreVertical, PlusSquare, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, type PWAInstallState } from '../hooks/usePWAInstall.ts';

interface InstallGuideModalProps {
  open: boolean;
  pwa: PWAInstallState;
  installing: boolean;
  onTriggerInstall: () => void;
  onClose: () => void;
}

export function InstallGuideModal({
  open,
  pwa,
  installing,
  onTriggerInstall,
  onClose,
}: InstallGuideModalProps) {
  if (!open) return null;

  return (
    <div
      className="animate-backdrop fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-guide-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-sheet-up pb-safe w-full max-w-md rounded-t-[28px] border border-slate-200/80 bg-white shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#132136]">
        {/* Material 3 drag handle */}
        <div className="flex justify-center pt-3 pb-1 sm:hidden">
          <span className="h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>

        <div className="flex items-start justify-between gap-3 px-6 pt-4 pb-3">
          <div className="flex items-center gap-3.5">
            <img
              src="/pwa-192x192.png"
              alt="Ikon LabaKu"
              className="h-14 w-14 shrink-0 rounded-2xl shadow-md ring-1 ring-slate-200 dark:ring-slate-700"
            />
            <div>
              <h2 id="install-guide-title" className="text-lg font-extrabold tracking-tight">
                Install LabaKu
              </h2>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Aplikasi Web · Ringan · Layar Penuh
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan install"
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 px-6 pb-6 pt-2">
          {pwa.isInstalled ? (
            <div className="flex items-center gap-3 rounded-2xl bg-[#E6F4EF] p-4 text-sm font-medium text-[#0B6E4B] dark:bg-emerald-950/50 dark:text-emerald-300">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>LabaKu sudah terpasang dan berjalan dalam mode aplikasi layar penuh.</span>
            </div>
          ) : pwa.isInstallable ? (
            <>
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Pasang LabaKu ke layar utama perangkat Anda agar bisa dibuka cepat satu ketukan
                seperti aplikasi Android tanpa bilah alamat peramban.
              </p>
              <button
                type="button"
                disabled={installing}
                onClick={onTriggerInstall}
                className="flex min-h-[50px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#0F2744] px-5 text-sm font-bold text-white shadow-md shadow-[#0F2744]/20 transition active:scale-[0.985] hover:bg-[#18365B] disabled:opacity-65 dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
              >
                <Download className="h-4 w-4" />
                {installing ? 'Menyiapkan pemasangan...' : 'Install Sekarang'}
              </button>
            </>
          ) : pwa.isIOS ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Di iPhone / iPad (Safari), ikuti langkah berikut untuk memasang LabaKu:
              </p>
              <ol className="space-y-2.5 rounded-2xl bg-[#F3F5F9] p-4 text-sm dark:bg-[#0E1A2B]">
                <li className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F2744] shadow-xs dark:bg-[#132136] dark:text-[#60A5FA]">
                    <Share className="h-4 w-4" />
                  </span>
                  <span>
                    Ketuk tombol <strong>Bagikan (Share)</strong> di bar bawah Safari.
                  </span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F2744] shadow-xs dark:bg-[#132136] dark:text-[#60A5FA]">
                    <PlusSquare className="h-4 w-4" />
                  </span>
                  <span>
                    Pilih <strong>Tambahkan ke Layar Utama</strong>.
                  </span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#0E8A5F] shadow-xs dark:bg-[#132136] dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                  <span>
                    Ketuk <strong>Tambah</strong> di pojok kanan atas.
                  </span>
                </li>
              </ol>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {pwa.isInIframe
                  ? 'Pemasangan langsung tersedia saat aplikasi dibuka di tab browser penuh (Chrome / Edge).'
                  : 'Pasang LabaKu langsung dari menu peramban Anda untuk pengalaman layar penuh:'}
              </p>
              <ol className="space-y-2.5 rounded-2xl bg-[#F3F5F9] p-4 text-sm dark:bg-[#0E1A2B]">
                <li className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F2744] shadow-xs dark:bg-[#132136] dark:text-[#60A5FA]">
                    <MoreVertical className="h-4 w-4" />
                  </span>
                  <span>
                    Ketuk menu <strong>Lainnya (⋮)</strong> di pojok kanan atas{' '}
                    {pwa.isAndroid ? 'Chrome' : 'browser'}.
                  </span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#0F2744] shadow-xs dark:bg-[#132136] dark:text-[#60A5FA]">
                    <Smartphone className="h-4 w-4" />
                  </span>
                  <span>
                    Pilih <strong>Install aplikasi</strong> atau{' '}
                    <strong>Tambahkan ke layar utama</strong>.
                  </span>
                </li>
                <li className="flex items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-[#0E8A5F] shadow-xs dark:bg-[#132136] dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                  <span>
                    Konfirmasi <strong>Install</strong> — ikon LabaKu akan muncul di beranda HP.
                  </span>
                </li>
              </ol>
            </div>
          )}

          {!pwa.isInstallable && (
            <button
              type="button"
              onClick={onClose}
              className="flex min-h-[46px] w-full items-center justify-center rounded-2xl bg-[#E6EBF2] text-sm font-bold text-[#0F2744] transition active:scale-[0.985] hover:bg-slate-200 dark:bg-[#1C3252] dark:text-white"
            >
              Mengerti
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface PWAInstallBannerProps {
  pwa: PWAInstallState;
  onInstallClick: () => void;
}

export function PWAInstallBanner({ pwa, onInstallClick }: PWAInstallBannerProps) {
  if (pwa.isInstalled || pwa.bannerDismissed) return null;

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-[0_2px_12px_rgba(15,39,68,0.05)] dark:border-slate-800 dark:bg-[#132136]">
      <img
        src="/pwa-192x192.png"
        alt="LabaKu"
        className="h-11 w-11 shrink-0 rounded-xl shadow-xs"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-[#0F172A] dark:text-white">
          Pasang Aplikasi LabaKu
        </p>
        <p className="truncate text-xs text-slate-500 dark:text-slate-400">
          Akses lebih cepat layar penuh dari beranda HP
        </p>
      </div>
      <button
        type="button"
        onClick={onInstallClick}
        className="min-h-[38px] shrink-0 rounded-xl bg-[#0F2744] px-3.5 text-xs font-bold text-white transition active:scale-95 hover:bg-[#18365B] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
      >
        Install
      </button>
      <button
        type="button"
        onClick={pwa.dismissBanner}
        aria-label="Sembunyikan banner install"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 bottom-[84px] z-40 mx-auto flex max-w-md items-center gap-2.5 rounded-2xl bg-[#92400E] px-4 py-2.5 text-xs font-semibold text-white shadow-lg md:inset-x-auto md:bottom-5 md:left-70"
    >
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>Mode Offline — Data tersimpan tetap dapat dilihat &amp; akan tersinkronisasi otomatis.</span>
    </div>
  );
}
