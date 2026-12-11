import { type FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, Download, LogOut, Monitor, Moon, Sun, X } from 'lucide-react';
import { LIMITS, type StoreProfile, type ThemeMode } from '../types/business.ts';

interface SettingsModalProps {
  open: boolean;
  profile: StoreProfile;
  userDisplayName: string;
  userEmail: string;
  userPhotoUrl: string | null;
  isInstalled: boolean;
  onInstallClick: () => void;
  onClose: () => void;
  onSave: (data: {
    businessName: string;
    defaultMarginPercent: number;
    themeMode: ThemeMode;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
}

const THEME_OPTIONS: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
  { value: 'SYSTEM', label: 'Sistem', icon: Monitor },
  { value: 'LIGHT', label: 'Terang', icon: Sun },
  { value: 'DARK', label: 'Gelap', icon: Moon },
];

export function SettingsModal({
  open,
  profile,
  userDisplayName,
  userEmail,
  userPhotoUrl,
  isInstalled,
  onInstallClick,
  onClose,
  onSave,
  onSignOut,
}: SettingsModalProps) {
  const [businessName, setBusinessName] = useState(profile.businessName);
  const [defaultMarginStr, setDefaultMarginStr] = useState(String(profile.defaultMarginPercent));
  const [themeMode, setThemeMode] = useState<ThemeMode>(profile.themeMode);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setBusinessName(profile.businessName);
    setDefaultMarginStr(String(profile.defaultMarginPercent));
    setThemeMode(profile.themeMode);
    setSaving(false);
    setSigningOut(false);
    setError(null);
  }, [open, profile]);

  if (!open) return null;

  const initial = (userDisplayName || userEmail || 'U').slice(0, 1).toUpperCase();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = businessName.trim();
    if (!trimmed) {
      setError('Nama usaha wajib diisi.');
      return;
    }
    const margin = Number.parseFloat(defaultMarginStr.replace(',', '.'));
    if (!Number.isFinite(margin) || margin < 0 || margin > LIMITS.MAX_PERCENT) {
      setError(`Target margin default harus antara 0% hingga ${LIMITS.MAX_PERCENT}%.`);
      return;
    }
    setError(null);
    setSaving(true);
    try {
      await onSave({
        businessName: trimmed,
        defaultMarginPercent: margin,
        themeMode,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="animate-backdrop fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-[2px] p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving && !signingOut) onClose();
      }}
    >
      <div className="animate-sheet-up pb-safe max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-[28px] border border-slate-200 bg-white shadow-2xl sm:rounded-2xl dark:border-slate-800 dark:bg-[#132136]">
        <div className="flex justify-center pt-3 pb-0.5 sm:hidden">
          <span className="h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-600" />
        </div>
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2 id="settings-modal-title" className="text-base font-bold">
            Pengaturan &amp; Profil Toko
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {/* Connected Google Account */}
          <div className="flex items-center gap-3 rounded-xl bg-[#F3F5F9] p-3.5 dark:bg-[#0E1A2B]">
            {userPhotoUrl ? (
              <img
                src={userPhotoUrl}
                alt={userDisplayName || 'Foto akun Google'}
                referrerPolicy="no-referrer"
                className="h-10 w-10 shrink-0 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0F2744] text-sm font-bold text-white dark:bg-[#2563EB]">
                {initial}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">
                {userDisplayName || 'Akun Google Terhubung'}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">{userEmail}</p>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Nama Usaha *
            </label>
            <input
              type="text"
              required
              maxLength={LIMITS.MAX_NAME_LEN}
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Contoh: Kedai Kopi Nusantara"
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-[#0E1A2B]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
              Target Margin Default (%)
            </label>
            <input
              type="number"
              min="0"
              max={LIMITS.MAX_PERCENT}
              step="any"
              inputMode="decimal"
              value={defaultMarginStr}
              onChange={(e) => setDefaultMarginStr(e.target.value)}
              className="font-num h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold focus:border-[#2563EB] focus:outline-none dark:border-slate-700 dark:bg-[#0E1A2B]"
            />
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Otomatis dipakai saat membuka kalkulator HPP untuk produk baru.
            </p>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
              Tema Tampilan
            </p>
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] p-1 dark:border-slate-700 dark:bg-[#0E1A2B]">
              {THEME_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = themeMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setThemeMode(opt.value)}
                    className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition ${
                      active
                        ? 'bg-[#0F2744] text-white dark:bg-[#2563EB]'
                        : 'text-slate-600 hover:text-[#0F172A] dark:text-slate-300'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-[#BE123C] dark:text-rose-400" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="min-h-[46px] w-full rounded-xl bg-[#0F2744] px-5 text-sm font-semibold text-white transition hover:bg-[#18365B] disabled:opacity-60 dark:bg-[#2563EB] dark:hover:bg-[#3B82F6]"
          >
            {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
          </button>

          <div className="space-y-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
            {isInstalled ? (
              <div className="flex items-center justify-center gap-2 rounded-xl bg-[#E6F4EF] px-4 py-2.5 text-xs font-semibold text-[#0B6E4B] dark:bg-emerald-950/40 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                <span>Aplikasi sudah terpasang di perangkat ini</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={onInstallClick}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 text-sm font-semibold text-[#0F2744] transition active:scale-[0.985] hover:bg-[#E6EBF2] dark:border-slate-700 dark:bg-[#0E1A2B] dark:text-[#93C5FD] dark:hover:bg-slate-800"
              >
                <Download className="h-4 w-4" />
                Install Aplikasi ke Layar Utama
              </button>
            )}

            <button
              type="button"
              disabled={signingOut}
              onClick={async () => {
                setSigningOut(true);
                try {
                  await onSignOut();
                } finally {
                  setSigningOut(false);
                }
              }}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50/70 px-4 text-sm font-semibold text-[#BE123C] transition hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-950/50"
            >
              <LogOut className="h-4 w-4" />
              {signingOut ? 'Keluar...' : 'Keluar dari Akun'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
