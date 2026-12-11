import type { PeriodFilter } from '../types/business.ts';

export const PERIOD_LABELS: Record<PeriodFilter, string> = {
  TODAY: 'Hari Ini',
  WEEK: '7 Hari',
  MONTH: 'Bulan Ini',
  YEAR: 'Tahun Ini',
  ALL: 'Semua',
};

export const PERIOD_OPTIONS: PeriodFilter[] = ['TODAY', 'WEEK', 'MONTH', 'YEAR', 'ALL'];

const idrFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
});

const idrDecimalFormatter = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const shortDateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: '2-digit',
  month: 'short',
});

const monthLabelFormatter = new Intl.DateTimeFormat('id-ID', {
  month: 'short',
  year: '2-digit',
});

export function formatRupiah(value: number, showDecimals = false): string {
  const safe = Number.isFinite(value) ? value : 0;
  const isNegative = safe < -0.004;
  const abs = Math.abs(safe);
  const formatted = showDecimals
    ? idrDecimalFormatter.format(abs)
    : idrFormatter.format(Math.round(abs));
  return `${isNegative ? '-Rp ' : 'Rp '}${formatted}`;
}

export function formatCompactRupiah(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  if (abs >= 1_000_000_000) {
    return `${sign}Rp ${(abs / 1_000_000_000).toFixed(1).replace('.', ',')}M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp ${(abs / 1_000_000).toFixed(1).replace('.', ',')}jt`;
  }
  if (abs >= 1_000) {
    return `${sign}Rp ${Math.round(abs / 1_000)}rb`;
  }
  return `${sign}Rp ${Math.round(abs)}`;
}

export function formatUnitCost(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  if (safe > 0 && safe < 10) {
    return `Rp ${safe.toLocaleString('id-ID', { maximumFractionDigits: 3 })}`;
  }
  if (safe > 0 && safe < 1000 && !Number.isInteger(safe)) {
    return `Rp ${safe.toLocaleString('id-ID', { maximumFractionDigits: 2 })}`;
  }
  return formatRupiah(safe);
}

export function formatPercent(value: number, decimals = 1): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(decimals).replace('.', ',')}%`;
}

export function formatNumber(value: number, maxDecimals = 2): string {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toLocaleString('id-ID', { maximumFractionDigits: maxDecimals });
}

export function formatDateId(epochMs: number): string {
  if (!Number.isFinite(epochMs)) return '-';
  return dateFormatter.format(new Date(epochMs));
}

export function formatShortDateId(epochMs: number): string {
  if (!Number.isFinite(epochMs)) return '-';
  return shortDateFormatter.format(new Date(epochMs));
}

export function formatMonthLabelId(year: number, monthZeroBased: number): string {
  return monthLabelFormatter.format(new Date(year, monthZeroBased, 1));
}

export function formatDateInput(epochMs: number): string {
  const d = new Date(Number.isFinite(epochMs) ? epochMs : Date.now());
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function parseDateInputToMillis(value: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return Date.now();
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const dt = new Date(year, month, day, 12, 0, 0, 0);
  return dt.getTime();
}

export interface PeriodRange {
  startMs: number | null;
  endMs: number | null;
  label: string;
}

export function getPeriodRange(period: PeriodFilter, now: Date = new Date()): PeriodRange {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  switch (period) {
    case 'TODAY':
      return {
        startMs: startOfToday.getTime(),
        endMs: endOfToday.getTime(),
        label: `Hari Ini (${formatDateId(startOfToday.getTime())})`,
      };
    case 'WEEK': {
      const start = new Date(startOfToday);
      start.setDate(start.getDate() - 6);
      return {
        startMs: start.getTime(),
        endMs: endOfToday.getTime(),
        label: `7 Hari Terakhir (${formatShortDateId(start.getTime())} – ${formatDateId(endOfToday.getTime())})`,
      };
    }
    case 'MONTH': {
      const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      const monthName = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(start);
      return {
        startMs: start.getTime(),
        endMs: end.getTime(),
        label: `Bulan ${monthName}`,
      };
    }
    case 'YEAR': {
      const start = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      const end = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
      return {
        startMs: start.getTime(),
        endMs: end.getTime(),
        label: `Tahun ${now.getFullYear()}`,
      };
    }
    case 'ALL':
    default:
      return {
        startMs: null,
        endMs: null,
        label: 'Semua Periode',
      };
  }
}

export function sanitizeDecimalInput(raw: string): number {
  const cleaned = raw.replace(/[^\d.,]/g, '').replace(',', '.');
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}
