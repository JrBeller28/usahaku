import { useRef, useState, type TouchEvent } from 'react';
import {
  Bot,
  Calculator,
  Cloud,
  Download,
  FileSpreadsheet,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';

interface AuthScreenProps {
  signingIn: boolean;
  errorMessage: string | null;
  showInstallAction: boolean;
  onSignInGoogle: () => void;
  onInstallClick: () => void;
  onOpenChat: () => void;
}

export function LabaKuMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="lkMarkBg" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#173A64" />
          <stop offset="100%" stopColor="#0A1B31" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="9" fill="url(#lkMarkBg)" />
      <rect x="8.5" y="18.5" width="4.6" height="9.2" rx="1.5" fill="#60A5FA" />
      <rect x="15.7" y="13.8" width="4.6" height="13.9" rx="1.5" fill="#BAE6FD" />
      <rect x="22.9" y="8.6" width="4.6" height="19.1" rx="1.5" fill="#34D399" />
    </svg>
  );
}

function LedgerIllustration() {
  return (
    <svg
      viewBox="15 15 430 270"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full max-w-[440px]"
      role="img"
      aria-label="Ilustrasi geometris buku besar keuangan dan pertumbuhan margin"
    >
      <defs>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#34D399" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#34D399" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="cardSurface" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#163254" />
          <stop offset="100%" stopColor="#102540" />
        </linearGradient>
      </defs>

      <rect
        x="16"
        y="16"
        width="428"
        height="268"
        rx="16"
        fill="url(#cardSurface)"
        stroke="#2B4C73"
        strokeWidth="1.2"
      />

      <line x1="44" y1="78" x2="416" y2="78" stroke="#244368" strokeWidth="1" />
      <line x1="44" y1="126" x2="416" y2="126" stroke="#1E3A5C" strokeWidth="1" strokeDasharray="3 4" />
      <line x1="44" y1="174" x2="416" y2="174" stroke="#1E3A5C" strokeWidth="1" strokeDasharray="3 4" />
      <line x1="44" y1="222" x2="416" y2="222" stroke="#244368" strokeWidth="1" />

      <rect x="44" y="40" width="94" height="9" rx="4.5" fill="#93C5FD" fillOpacity="0.65" />
      <rect x="44" y="56" width="58" height="6" rx="3" fill="#CBD5E1" fillOpacity="0.28" />
      <rect x="336" y="42" width="80" height="18" rx="6" fill="#0E8A5F" fillOpacity="0.22" stroke="#34D399" strokeOpacity="0.45" />
      <rect x="352" y="48.5" width="48" height="5" rx="2.5" fill="#6EE7B7" />

      <rect x="64" y="168" width="16" height="54" rx="3" fill="#2B4C73" />
      <rect x="84" y="142" width="16" height="80" rx="3" fill="#60A5FA" />

      <rect x="136" y="160" width="16" height="62" rx="3" fill="#2B4C73" />
      <rect x="156" y="128" width="16" height="94" rx="3" fill="#60A5FA" />

      <rect x="208" y="152" width="16" height="70" rx="3" fill="#2B4C73" />
      <rect x="228" y="118" width="16" height="104" rx="3" fill="#60A5FA" />

      <rect x="280" y="146" width="16" height="76" rx="3" fill="#2B4C73" />
      <rect x="300" y="102" width="16" height="120" rx="3" fill="#60A5FA" />

      <rect x="352" y="138" width="16" height="84" rx="3" fill="#2B4C73" />
      <rect x="372" y="92" width="16" height="130" rx="3" fill="#34D399" />

      <path
        d="M82 186 L154 170 L226 154 L298 134 L380 108 L380 222 L82 222 Z"
        fill="url(#areaGrad)"
      />
      <path
        d="M82 186 L154 170 L226 154 L298 134 L380 108"
        stroke="#34D399"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="82" cy="186" r="4" fill="#0F2744" stroke="#34D399" strokeWidth="2.2" />
      <circle cx="154" cy="170" r="4" fill="#0F2744" stroke="#34D399" strokeWidth="2.2" />
      <circle cx="226" cy="154" r="4" fill="#0F2744" stroke="#34D399" strokeWidth="2.2" />
      <circle cx="298" cy="134" r="4" fill="#0F2744" stroke="#34D399" strokeWidth="2.2" />
      <circle cx="380" cy="108" r="5" fill="#34D399" stroke="#0F2744" strokeWidth="2.2" />

      <rect x="44" y="246" width="10" height="10" rx="2.5" fill="#60A5FA" />
      <rect x="61" y="248.5" width="46" height="5" rx="2.5" fill="#CBD5E1" fillOpacity="0.5" />

      <rect x="132" y="246" width="10" height="10" rx="2.5" fill="#2B4C73" />
      <rect x="149" y="248.5" width="52" height="5" rx="2.5" fill="#CBD5E1" fillOpacity="0.5" />

      <rect x="226" y="246" width="10" height="10" rx="2.5" fill="#34D399" />
      <rect x="243" y="248.5" width="60" height="5" rx="2.5" fill="#CBD5E1" fillOpacity="0.5" />
    </svg>
  );
}

const VALUE_PILLARS = [
  {
    icon: Calculator,
    shortTitle: 'Hitung HPP lebih cepat & presisi',
    title: 'Kalkulator HPP Dua Mode',
    desc: 'Hitung modal Resep Bahan (konversi kg/g, L/ml, lusin/pcs, susut, BTKL, overhead) dan Beli-Jual lengkap dengan rata-rata tertimbang.',
    mobileDesc:
      'Mode Resep Bahan dan Beli-Jual dengan konversi satuan otomatis, susut, serta simulator harga jual dua arah.',
  },
  {
    icon: ShieldCheck,
    shortTitle: 'Snapshot modal terkunci di kasir',
    title: 'Snapshot HPP & Laba Rugi Presisi',
    desc: 'Setiap penjualan mengunci HPP saat transaksi terjadi agar laporan laba rugi dan BEP tetap akurat meski harga bahan berubah.',
    mobileDesc:
      'Catat penjualan dalam beberapa ketukan. HPP dikunci otomatis saat transaksi agar riwayat laba tetap akurat.',
  },
  {
    icon: FileSpreadsheet,
    shortTitle: 'Laporan rapi siap kirim ke Excel',
    title: 'Ekspor Excel Multi-Sheet (.xlsx)',
    desc: 'Unduh atau bagikan 5 lembar kerja terformat rapi: Laba Rugi, HPP Produk, Bahan Baku, Penjualan, dan Beban Operasional.',
    mobileDesc:
      'Pantau laba bersih, titik impas (BEP), dan 3 grafik interaktif, lalu ekspor 5 sheet Excel.',
  },
];

function MobileOnboardingVisual({ slide }: { slide: number }) {
  if (slide === 0) {
    return (
      <div className="mx-auto w-full max-w-[332px] rounded-3xl border border-white/15 bg-white/[0.09] p-5 shadow-2xl shadow-black/25 backdrop-blur-md">
        <div className="flex items-center justify-between text-[11px] text-slate-300">
          <span className="font-semibold text-white">Es Kopi Susu</span>
          <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 font-semibold text-emerald-300">
            Margin Sehat
          </span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-[#0B1D36]/75 p-3">
            <p className="text-[10px] text-slate-300">HPP / cup</p>
            <p className="font-num mt-0.5 text-sm font-bold text-white">Rp 7.450</p>
          </div>
          <div className="rounded-2xl bg-[#0B1D36]/75 p-3">
            <p className="text-[10px] text-slate-300">Harga Jual</p>
            <p className="font-num mt-0.5 text-sm font-bold text-emerald-300">Rp 15.000</p>
          </div>
        </div>
        <div className="mt-3 space-y-1.5">
          <div className="flex justify-between text-[11px] text-slate-300">
            <span>Estimasi Laba / cup</span>
            <span className="font-num font-bold text-emerald-300">+Rp 7.550 (50,3%)</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/15">
            <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#60A5FA] to-[#34D399]" />
          </div>
        </div>
      </div>
    );
  }

  if (slide === 1) {
    return (
      <div className="mx-auto w-full max-w-[332px] rounded-3xl border border-white/15 bg-white/[0.09] p-5 shadow-2xl shadow-black/25 backdrop-blur-md">
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-semibold text-white">Transaksi Kasir</span>
          <span className="font-medium text-sky-300">QRIS · HPP Terkunci</span>
        </div>
        <div className="mt-3 space-y-2">
          <div className="flex items-center justify-between rounded-2xl bg-[#0B1D36]/75 px-3 py-2.5 text-xs">
            <div>
              <p className="font-semibold text-white">Es Kopi Susu</p>
              <p className="font-num text-[10px] text-slate-300">3 × Rp 15.000</p>
            </div>
            <span className="font-num font-bold text-white">Rp 45.000</span>
          </div>
          <div className="flex items-center justify-between rounded-2xl bg-[#0B1D36]/75 px-3 py-2.5 text-xs">
            <div>
              <p className="font-semibold text-white">Croissant Butter</p>
              <p className="font-num text-[10px] text-slate-300">2 × Rp 18.000</p>
            </div>
            <span className="font-num font-bold text-white">Rp 36.000</span>
          </div>
        </div>
        <div className="mt-2.5 flex items-center justify-between px-1 text-xs">
          <span className="text-slate-300">Laba Kotor Terkunci</span>
          <span className="font-num font-bold text-emerald-300">+Rp 39.200</span>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[332px] rounded-3xl border border-white/15 bg-white/[0.09] p-5 shadow-2xl shadow-black/25 backdrop-blur-md">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-semibold text-white">Ringkasan Bulan Ini</span>
        <span className="font-semibold text-emerald-300">5 Sheet .xlsx</span>
      </div>
      <div className="mt-3 flex h-24 items-end justify-between gap-2.5 px-2">
        {[
          { label: 'M1', costH: 'h-10', revH: 'h-16', peak: false },
          { label: 'M2', costH: 'h-11', revH: 'h-[72px]', peak: false },
          { label: 'M3', costH: 'h-[42px]', revH: 'h-20', peak: false },
          { label: 'M4', costH: 'h-12', revH: 'h-[92px]', peak: true },
        ].map((bar) => (
          <div key={bar.label} className="flex h-full flex-1 items-end justify-center gap-1.5">
            <div className={`w-3.5 rounded-t-md bg-white/30 ${bar.costH}`} />
            <div
              className={`w-3.5 rounded-t-md ${bar.revH} ${
                bar.peak
                  ? 'bg-gradient-to-t from-emerald-500 to-emerald-300'
                  : 'bg-gradient-to-t from-blue-500 to-sky-300'
              }`}
            />
          </div>
        ))}
      </div>
      <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2 text-[11px] text-slate-300">
        <span>Omzet vs Biaya</span>
        <span className="font-semibold text-white">Siap dibagikan</span>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg className="h-[18px] w-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.2-1.4 3.6-5.4 3.6-3.2 0-5.9-2.7-5.9-6s2.7-6 5.9-6c1.8 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2.2 12 2.2 6.6 2.2 2.2 6.6 2.2 12s4.4 9.8 9.8 9.8c5.6 0 9.4-4 9.4-9.6 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#34A853"
        d="M3.3 7.3l3.2 2.3C7.4 7.7 9.5 6 12 6c1.8 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.1 14.6 2.2 12 2.2 8.2 2.2 4.9 4.3 3.3 7.3z"
      />
      <path
        fill="#FBBC05"
        d="M12 21.8c2.5 0 4.7-.8 6.2-2.3l-2.9-2.3c-.8.6-1.9 1-3.3 1-3.9 0-5.1-2.5-5.4-3.7l-3.2 2.5c1.6 2.9 4.8 4.8 8.6 4.8z"
      />
      <path
        fill="#4285F4"
        d="M21.4 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.2-1 2.2-2 2.9l2.9 2.3c1.7-1.6 3.1-4 3.1-7.5z"
      />
    </svg>
  );
}

export function AuthScreen({
  signingIn,
  errorMessage,
  showInstallAction,
  onSignInGoogle,
  onInstallClick,
  onOpenChat,
}: AuthScreenProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const touchStartXRef = useRef<number | null>(null);

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    touchStartXRef.current = null;
    if (startX === null || endX === null) return;
    const delta = endX - startX;
    if (delta < -40) {
      setActiveSlide((prev) => (prev + 1) % VALUE_PILLARS.length);
    } else if (delta > 40) {
      setActiveSlide((prev) => (prev - 1 + VALUE_PILLARS.length) % VALUE_PILLARS.length);
    }
  };

  const currentSlide = VALUE_PILLARS[activeSlide];

  return (
    <div className="min-h-screen bg-[#0F2744] text-white">
      {/* Native Android Play Store-Style Mobile Onboarding (< lg) */}
      <div className="flex min-h-screen flex-col lg:hidden">
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="relative flex flex-1 flex-col justify-between overflow-hidden bg-gradient-to-b from-[#0D233E] via-[#13335A] to-[#0B1D34] px-5 pt-[calc(1.25rem+env(safe-area-inset-top,0px))] pb-14"
        >
          {/* Subtle architectural circles */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-16 h-60 w-60 rounded-full bg-[#60A5FA]/10"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-[#34D399]/10"
          />

          {/* Top App Header */}
          <div className="relative flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <img
                src="/pwa-192x192.png"
                alt="Logo LabaKu"
                className="h-10 w-10 shrink-0 rounded-2xl shadow-lg ring-1 ring-white/20"
              />
              <div className="min-w-0">
                <p className="truncate text-base font-extrabold leading-tight tracking-tight text-white">
                  LabaKu
                </p>
                <p className="truncate text-[11px] font-medium text-slate-300">HPP &amp; Keuangan</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenChat}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-emerald-400/18 px-3 text-xs font-bold text-[#A7F3D0] ring-1 ring-emerald-300/35 backdrop-blur-md transition active:scale-95"
              >
                <Bot className="h-4 w-4" />
                LabaBot
              </button>

              {showInstallAction && (
                <button
                  type="button"
                  onClick={onInstallClick}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-white/14 px-3.5 text-xs font-bold text-white ring-1 ring-white/25 backdrop-blur-md transition active:scale-95"
                >
                  <Download className="h-3.5 w-3.5" />
                  Install
                </button>
              )}
            </div>
          </div>

          {/* Interactive Preview Card centered in stage */}
          <div className="relative my-auto pt-6 pb-2">
            <MobileOnboardingVisual slide={activeSlide} />

            {/* Slide Stepper Indicators */}
            <div className="mt-5 flex items-center justify-center gap-1" role="tablist" aria-label="Fitur utama">
              {VALUE_PILLARS.map((slide, idx) => {
                const selected = idx === activeSlide;
                return (
                  <button
                    key={slide.title}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-label={slide.title}
                    onClick={() => setActiveSlide(idx)}
                    className="flex h-9 min-w-[28px] items-center justify-center px-1"
                  >
                    <span
                      className={`h-1.5 rounded-full transition-all duration-200 ${
                        selected ? 'w-7 bg-[#34D399]' : 'w-2 bg-white/30'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            <p className="text-center text-[11px] font-medium text-slate-300/80">
              Geser untuk melihat keunggulan
            </p>
          </div>
        </div>

        {/* Rising Native Bottom Sheet Container */}
        <div className="relative -mt-7 flex flex-col rounded-t-[30px] bg-white px-6 pt-3.5 pb-[calc(1.75rem+env(safe-area-inset-bottom,0px))] text-[#0F172A] shadow-[0_-12px_36px_rgba(6,15,28,0.28)] dark:border-t dark:border-white/12 dark:bg-[#132136] dark:text-[#F1F5F9]">
          <div>
            <div className="mx-auto mb-5 h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-600/80" />
            <h1 className="text-center text-[1.45rem] font-extrabold leading-tight tracking-tight">
              {currentSlide.shortTitle}
            </h1>
            <p className="mx-auto mt-2.5 max-w-xs text-center text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {currentSlide.mobileDesc}
            </p>
          </div>

          <div className="mt-7 space-y-3">
            {errorMessage && (
              <div
                role="alert"
                className="rounded-2xl border border-rose-200 bg-[#FFE4E6] px-4 py-3 text-xs font-medium leading-relaxed text-[#9F1239] dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
              >
                {errorMessage}
              </div>
            )}

            <button
              type="button"
              onClick={onSignInGoogle}
              disabled={signingIn}
              className="flex min-h-[54px] w-full items-center justify-center gap-3 rounded-2xl bg-[#0F2744] px-5 text-sm font-bold text-white shadow-lg shadow-[#0F2744]/25 transition active:scale-[0.985] disabled:opacity-65 dark:bg-[#2563EB]"
            >
              {signingIn ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                  Menghubungkan ke Google...
                </>
              ) : (
                <>
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white">
                    <GoogleIcon />
                  </span>
                  <span>Masuk dengan Google</span>
                </>
              )}
            </button>

            {showInstallAction && (
              <button
                type="button"
                onClick={onInstallClick}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-[#F8FAFC] px-4 text-sm font-semibold text-[#0F2744] transition active:scale-[0.985] dark:border-slate-700 dark:bg-[#0E1A2B] dark:text-slate-100"
              >
                <Smartphone className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" />
                <span>Pasang ke Layar Utama HP</span>
              </button>
            )}

            <p className="flex items-center justify-center gap-1.5 pt-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <Cloud className="h-3.5 w-3.5 shrink-0" />
              <span>Akun baru dimulai bersih · Data aman per akun Google</span>
            </p>
          </div>
        </div>
      </div>

      {/* Executive Split Desktop Layout (lg+) */}
      <div className="hidden min-h-screen lg:grid lg:grid-cols-12">
        <div className="flex flex-col justify-between bg-gradient-to-br from-[#0F2744] via-[#112C4D] to-[#0A1C33] px-16 py-14 lg:col-span-7">
          <div className="flex items-center gap-3">
            <img
              src="/pwa-192x192.png"
              alt="Logo LabaKu"
              className="h-10 w-10 rounded-xl shadow-md ring-1 ring-white/15"
            />
            <div>
              <span className="text-lg font-extrabold tracking-tight text-white">LabaKu</span>
              <p className="text-xs text-slate-300">Pembukuan &amp; Kalkulasi HPP</p>
            </div>
          </div>

          <div className="max-w-xl">
            <h2 className="text-[2.65rem] font-extrabold leading-[1.15] tracking-tight text-white">
              Kendalikan modal, margin, dan laba bersih usaha dalam satu layar.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-300">
              Dirancang khusus untuk UMKM kuliner, ritel, dan reseller agar penentuan harga jual
              serta laporan laba rugi selalu berdasarkan angka nyata.
            </p>

            <div className="mt-8">
              <LedgerIllustration />
            </div>
          </div>

          <p className="text-xs text-slate-400">
            LabaKu menyimpan seluruh data secara terisolasi per akun Google di Cloud Firestore.
          </p>
        </div>

        <div className="flex items-center justify-center bg-[#F3F5F9] px-12 py-12 text-[#0F172A] lg:col-span-5 dark:bg-[#0B1422] dark:text-[#F1F5F9]">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-9 dark:border-slate-800 dark:bg-[#132136]">
            <h2 className="text-2xl font-bold tracking-tight">Masuk ke LabaKu</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Gunakan akun Google Anda untuk mengakses katalog produk, resep bahan, transaksi, dan
              laporan tersinkronisasi.
            </p>

            <ul className="mt-7 space-y-5">
              {VALUE_PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.title} className="flex items-start gap-3.5">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E6EBF2] text-[#0F2744] dark:bg-[#1C3252] dark:text-[#60A5FA]">
                      <Icon className="h-[18px] w-[18px]" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold leading-snug">{item.title}</h3>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {item.desc}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>

            {errorMessage && (
              <div
                role="alert"
                className="mt-6 rounded-xl border border-rose-200 bg-[#FFE4E6] px-4 py-3 text-xs font-medium leading-relaxed text-[#9F1239] dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
              >
                {errorMessage}
              </div>
            )}

            <div className="mt-7 space-y-2.5">
              <button
                type="button"
                onClick={onSignInGoogle}
                disabled={signingIn}
                className="flex min-h-[48px] w-full items-center justify-center gap-3 rounded-xl bg-[#0F2744] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#18365B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563EB] disabled:cursor-not-allowed disabled:opacity-65 dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
              >
                {signingIn ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    Menghubungkan ke Google...
                  </>
                ) : (
                  <>
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white">
                      <GoogleIcon />
                    </span>
                    Masuk dengan Google
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onOpenChat}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#2563EB]/25 bg-[#EFF6FF] px-4 text-xs font-bold text-[#0F2744] transition hover:bg-[#DBEAFE] dark:border-[#60A5FA]/30 dark:bg-[#172B47] dark:text-[#93C5FD] dark:hover:bg-[#1E3659]"
              >
                <Bot className="h-4 w-4 text-[#2563EB] dark:text-[#60A5FA]" />
                Tanya LabaBot AI (Cek HPP Cepat)
              </button>

              {showInstallAction && (
                <button
                  type="button"
                  onClick={onInstallClick}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 text-xs font-semibold text-[#0F2744] transition hover:bg-[#E6EBF2] dark:border-slate-700 dark:bg-[#0E1A2B] dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  Install Aplikasi LabaKu
                </button>
              )}
            </div>

            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Cloud className="h-3.5 w-3.5 shrink-0" />
              <span>Akun baru dimulai bersih tanpa data contoh</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
