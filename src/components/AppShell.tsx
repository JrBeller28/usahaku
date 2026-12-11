import type { ReactNode } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Bot,
  Download,
  FileSpreadsheet,
  LayoutDashboard,
  Package,
  Plus,
  Settings,
} from 'lucide-react';
import { PERIOD_LABELS, PERIOD_OPTIONS } from '../lib/format.ts';
import type { NavTab, PeriodFilter } from '../types/business.ts';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  period: PeriodFilter;
  onChangePeriod: (period: PeriodFilter) => void;
  businessName: string;
  userDisplayName: string;
  userEmail: string;
  userPhotoUrl: string | null;
  showInstallAction: boolean;
  onInstallClick: () => void;
  onOpenQuickActions: () => void;
  onOpenChat: () => void;
  onOpenExport: () => void;
  onOpenSettings: () => void;
  children: ReactNode;
}

const LEFT_MOBILE_NAV: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'DASHBOARD', label: 'Beranda', icon: LayoutDashboard },
  { id: 'PRODUCTS', label: 'Produk', icon: Package },
];

const RIGHT_MOBILE_NAV: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'TRANSACTIONS', label: 'Transaksi', icon: ArrowLeftRight },
  { id: 'REPORTS', label: 'Laporan', icon: BarChart3 },
];

const ALL_NAV_ITEMS = [...LEFT_MOBILE_NAV, ...RIGHT_MOBILE_NAV];

const TAB_TITLES: Record<NavTab, { title: string; subtitle: string }> = {
  DASHBOARD: {
    title: 'Beranda',
    subtitle: 'Ringkasan laba bersih, arus biaya, dan kesehatan margin',
  },
  PRODUCTS: {
    title: 'Produk & Bahan Baku',
    subtitle: 'Kelola master bahan dan kalkulator HPP dua mode',
  },
  TRANSACTIONS: {
    title: 'Transaksi',
    subtitle: 'Pencatatan penjualan cepat dan beban operasional usaha',
  },
  REPORTS: {
    title: 'Laporan Keuangan',
    subtitle: 'Laporan laba rugi, titik impas (BEP), dan analisis visual',
  },
};

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 11) return 'Selamat pagi';
  if (hour < 15) return 'Selamat siang';
  if (hour < 19) return 'Selamat sore';
  return 'Selamat malam';
}

export function AppShell({
  activeTab,
  onSelectTab,
  period,
  onChangePeriod,
  businessName,
  userDisplayName,
  userEmail,
  userPhotoUrl,
  showInstallAction,
  onInstallClick,
  onOpenQuickActions,
  onOpenChat,
  onOpenExport,
  onOpenSettings,
  children,
}: AppShellProps) {
  const showDesktopPeriodBar =
    activeTab === 'DASHBOARD' || activeTab === 'TRANSACTIONS' || activeTab === 'REPORTS';
  const showMobileInlinePeriodBar = activeTab === 'TRANSACTIONS' || activeTab === 'REPORTS';
  const isMobileDashboard = activeTab === 'DASHBOARD';
  const meta = TAB_TITLES[activeTab];
  const initial = (userDisplayName || userEmail || 'U').slice(0, 1).toUpperCase();

  return (
    <div className="min-h-screen bg-[#F3F5F9] text-[#0F172A] dark:bg-[#0B1422] dark:text-[#F1F5F9]">
      {/* Desktop / Tablet Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white md:flex dark:border-slate-800 dark:bg-[#0E1A2B]">
        <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-5 dark:border-slate-800">
          <img
            src="/pwa-192x192.png"
            alt="LabaKu"
            className="h-9 w-9 shrink-0 rounded-xl shadow-xs"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold tracking-tight text-[#0F2744] dark:text-white">
              {businessName || 'LabaKu'}
            </p>
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              LabaKu Finance
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Navigasi utama">
          {ALL_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-[#0F2744] text-white dark:bg-[#2563EB] dark:text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="pt-3">
            <button
              type="button"
              onClick={onOpenChat}
              className="flex min-h-[44px] w-full items-center gap-3 rounded-xl border border-[#2563EB]/25 bg-[#EFF6FF] px-3.5 text-sm font-bold text-[#0F2744] transition hover:bg-[#DBEAFE] dark:border-[#60A5FA]/30 dark:bg-[#172B47] dark:text-[#93C5FD] dark:hover:bg-[#1E3659]"
            >
              <Bot className="h-[18px] w-[18px] shrink-0 text-[#2563EB] dark:text-[#60A5FA]" />
              <span>LabaBot AI</span>
            </button>
          </div>
        </nav>

        <div className="space-y-2 border-t border-slate-200 p-3 dark:border-slate-800">
          {showInstallAction && (
            <button
              type="button"
              onClick={onInstallClick}
              className="flex min-h-[40px] w-full items-center gap-3 rounded-xl bg-[#E6EBF2] px-3.5 text-xs font-bold text-[#0F2744] transition hover:bg-slate-200 dark:bg-[#1B314F] dark:text-[#93C5FD] dark:hover:bg-[#223C61]"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span>Install Aplikasi</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenExport}
            className="flex min-h-[42px] w-full items-center gap-3 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-sm font-semibold text-[#0F2744] transition hover:bg-[#E6EBF2] dark:border-slate-700 dark:bg-[#132136] dark:text-slate-100 dark:hover:bg-[#1A2D48]"
          >
            <FileSpreadsheet className="h-4 w-4 shrink-0 text-[#0E8A5F] dark:text-emerald-400" />
            <span>Ekspor Excel (.xlsx)</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition hover:bg-slate-100 dark:hover:bg-slate-800/70"
          >
            {userPhotoUrl ? (
              <img
                src={userPhotoUrl}
                alt={userDisplayName || 'Profil'}
                referrerPolicy="no-referrer"
                className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-slate-200 dark:ring-slate-700"
              />
            ) : (
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#0F2744] text-xs font-bold text-white dark:bg-[#2563EB]">
                {initial}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#0F172A] dark:text-slate-100">
                {userDisplayName || 'Pemilik Usaha'}
              </p>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {userEmail}
              </p>
            </div>
            <Settings className="h-4 w-4 shrink-0 text-slate-400" />
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-h-screen flex-col md:pl-64">
        {/* Compact Native Android Top App Bar (Mobile < md, height 56px) */}
        <header
          className={`pt-safe sticky top-0 z-20 transition-colors md:hidden ${
            isMobileDashboard
              ? 'bg-[#0F2744] text-white'
              : 'border-b border-slate-200/80 bg-white/92 text-[#0F172A] backdrop-blur-md dark:border-slate-800 dark:bg-[#0E1A2B]/92 dark:text-white'
          }`}
        >
          <div className="flex h-14 items-center justify-between gap-3 px-4">
            {isMobileDashboard ? (
              <div className="flex min-w-0 items-center gap-2.5">
                <img
                  src="/pwa-192x192.png"
                  alt="LabaKu"
                  className="h-9 w-9 shrink-0 rounded-xl ring-1 ring-white/20"
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-medium leading-tight text-slate-300">
                    {getTimeGreeting()}
                  </p>
                  <p className="truncate text-sm font-extrabold leading-tight tracking-tight text-white">
                    {businessName || 'Usaha Saya'}
                  </p>
                </div>
              </div>
            ) : (
              <h1 className="truncate text-[17px] font-extrabold tracking-tight">{meta.title}</h1>
            )}

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenChat}
                aria-label="Buka LabaBot AI cek HPP"
                className={`flex h-10 w-10 items-center justify-center rounded-full transition active:scale-95 ${
                  isMobileDashboard
                    ? 'bg-white/14 text-[#6EE7B7] active:bg-white/24'
                    : 'bg-[#EFF6FF] text-[#2563EB] active:bg-[#DBEAFE] dark:bg-[#1B314F] dark:text-[#60A5FA]'
                }`}
              >
                <Bot className="h-[20px] w-[20px]" />
              </button>

              {showInstallAction && (
                <button
                  type="button"
                  onClick={onInstallClick}
                  aria-label="Install aplikasi LabaKu"
                  className={`flex h-10 w-10 items-center justify-center rounded-full transition active:scale-95 ${
                    isMobileDashboard
                      ? 'bg-white/12 text-white active:bg-white/20'
                      : 'text-[#0F2744] active:bg-slate-100 dark:text-[#60A5FA] dark:active:bg-slate-800'
                  }`}
                >
                  <Download className="h-[19px] w-[19px]" />
                </button>
              )}

              {!isMobileDashboard && (
                <button
                  type="button"
                  onClick={onOpenExport}
                  aria-label="Ekspor laporan Excel"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-[#0E8A5F] transition active:scale-95 active:bg-slate-100 dark:text-emerald-400 dark:active:bg-slate-800"
                >
                  <FileSpreadsheet className="h-[19px] w-[19px]" />
                </button>
              )}

              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Buka pengaturan toko"
                className="flex h-10 w-10 items-center justify-center rounded-full transition active:scale-95"
              >
                {userPhotoUrl ? (
                  <img
                    src={userPhotoUrl}
                    alt={userDisplayName || 'Profil'}
                    referrerPolicy="no-referrer"
                    className={`h-8 w-8 rounded-full object-cover ring-2 ${
                      isMobileDashboard
                        ? 'ring-white/30'
                        : 'ring-slate-200 dark:ring-slate-700'
                    }`}
                  />
                ) : (
                  <span
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                      isMobileDashboard
                        ? 'bg-white/20 text-white ring-1 ring-white/30'
                        : 'bg-[#0F2744] text-white dark:bg-[#2563EB]'
                    }`}
                  >
                    {initial}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Desktop Sticky Header (md+) */}
        <header className="sticky top-0 z-20 hidden border-b border-slate-200 bg-white/95 backdrop-blur-sm md:block dark:border-slate-800 dark:bg-[#0E1A2B]/95">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-6 py-3.5 lg:px-8">
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold tracking-tight text-[#0F172A] dark:text-white">
                {meta.title}
              </h1>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {meta.subtitle}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenChat}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#0F2744] px-3.5 text-xs font-bold text-white transition hover:bg-[#18365B] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
              >
                <Bot className="h-4 w-4 text-[#6EE7B7] dark:text-white" />
                LabaBot AI
              </button>
              {showInstallAction && (
                <button
                  type="button"
                  onClick={onInstallClick}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3.5 text-xs font-semibold text-[#0F2744] transition hover:bg-[#E6EBF2] dark:border-slate-700 dark:bg-[#132136] dark:text-slate-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  Install
                </button>
              )}
              <button
                type="button"
                onClick={onOpenSettings}
                aria-label="Buka pengaturan toko"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-[#0F172A] dark:border-slate-700 dark:bg-[#132136] dark:text-slate-300 dark:hover:text-white"
              >
                <Settings className="h-4 w-4" />
              </button>
            </div>
          </div>

          {showDesktopPeriodBar && (
            <div className="border-t border-slate-100 dark:border-slate-800/80">
              <div className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-6 py-2 lg:px-8">
                {PERIOD_OPTIONS.map((opt) => {
                  const active = period === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => onChangePeriod(opt)}
                      className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-[#0F2744] text-white dark:bg-[#2563EB]'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {PERIOD_LABELS[opt]}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </header>

        {/* Scrollable Content Workspace */}
        <main
          className={`mx-auto w-full max-w-6xl flex-1 px-4 pb-28 sm:px-6 md:pt-5 md:pb-10 lg:px-8 ${
            isMobileDashboard ? 'pt-0' : 'pt-4'
          }`}
        >
          {/* Non-sticky mobile horizontal period strip for Transactions & Reports (keeps sticky chrome < 15%) */}
          {showMobileInlinePeriodBar && (
            <div className="no-scrollbar -mx-4 mb-4 flex items-center gap-1.5 overflow-x-auto px-4 md:hidden">
              {PERIOD_OPTIONS.map((opt) => {
                const active = period === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => onChangePeriod(opt)}
                    className={`min-h-[36px] shrink-0 rounded-full px-3.5 text-xs font-bold transition active:scale-95 ${
                      active
                        ? 'bg-[#0F2744] text-white shadow-xs dark:bg-[#2563EB]'
                        : 'border border-slate-200/80 bg-white text-slate-600 dark:border-slate-800 dark:bg-[#132136] dark:text-slate-300'
                    }`}
                  >
                    {PERIOD_LABELS[opt]}
                  </button>
                );
              })}
            </div>
          )}

          {children}
        </main>
      </div>

      {/* Play Store-Grade Android Bottom Navigation Bar with Raised Center FAB (Mobile < md, height 64px) */}
      <nav
        aria-label="Navigasi bawah"
        className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/85 bg-white/95 shadow-[0_-4px_20px_rgba(15,39,68,0.06)] backdrop-blur-lg md:hidden dark:border-slate-800 dark:bg-[#0E1A2B]/95"
      >
        <div className="grid h-16 grid-cols-5 items-center">
          {LEFT_MOBILE_NAV.map((item) => (
            <MobileNavItem
              key={item.id}
              label={item.label}
              icon={item.icon}
              active={activeTab === item.id}
              onClick={() => onSelectTab(item.id)}
            />
          ))}

          {/* Sculpted Floating Action Button */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={onOpenQuickActions}
              aria-label="Buka menu tambah cepat"
              className="-mt-6 flex h-[54px] w-[54px] items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#0F2744] text-white shadow-[0_8px_20px_rgba(15,39,68,0.35)] ring-4 ring-[#F3F5F9] transition active:scale-92 dark:ring-[#0B1422]"
            >
              <Plus className="h-6 w-6 stroke-[2.5]" />
            </button>
          </div>

          {RIGHT_MOBILE_NAV.map((item) => (
            <MobileNavItem
              key={item.id}
              label={item.label}
              icon={item.icon}
              active={activeTab === item.id}
              onClick={() => onSelectTab(item.id)}
            />
          ))}
        </div>
      </nav>
    </div>
  );
}

function MobileNavItem({
  label,
  icon: Icon,
  active,
  onClick,
}: {
  label: string;
  icon: typeof LayoutDashboard;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-full flex-col items-center justify-center gap-0.5 text-[10.5px] transition active:scale-95 ${
        active
          ? 'font-bold text-[#0F2744] dark:text-[#60A5FA]'
          : 'font-medium text-slate-500 dark:text-slate-400'
      }`}
    >
      <span
        className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
          active ? 'bg-[#E6EBF2] dark:bg-[#1B314F]' : ''
        }`}
      >
        <Icon className={`h-[19px] w-[19px] ${active ? 'stroke-[2.3]' : 'stroke-[1.9]'}`} />
      </span>
      <span className="leading-tight tracking-tight">{label}</span>
    </button>
  );
}
