import {
  EXPENSE_CATEGORIES,
  EXPENSE_CATEGORY_COLORS,
  EXPENSE_CATEGORY_LABELS,
  type ExpenseCategory,
  type ExpenseTransaction,
  type PeriodFilter,
  type Product,
  type SaleTransaction,
} from '../types/business.ts';
import { formatMonthLabelId, formatShortDateId, getPeriodRange } from './format.ts';
import { roundPrecision } from './unitConverter.ts';

export interface CategoryExpenseRow {
  category: ExpenseCategory;
  label: string;
  amount: number;
  shareOfExpensesPercent: number;
  color: string;
  count: number;
}

export interface ProfitLossReport {
  period: PeriodFilter;
  periodLabel: string;
  grossSales: number;
  totalDiscount: number;
  netSales: number;
  totalHpp: number;
  grossProfit: number;
  grossMarginPercent: number;
  expensesByCategory: CategoryExpenseRow[];
  totalExpenses: number;
  netProfit: number;
  netMarginPercent: number;
  bepRevenue: number | null;
  bepGap: number | null;
  totalSalesCount: number;
  totalExpensesCount: number;
  totalUnitsSold: number;
}

export function filterByPeriod<T extends { transactionDate: number }>(
  records: T[],
  period: PeriodFilter,
  now: Date = new Date()
): T[] {
  const range = getPeriodRange(period, now);
  if (range.startMs === null || range.endMs === null) {
    return records;
  }
  return records.filter(
    (item) => item.transactionDate >= range.startMs! && item.transactionDate <= range.endMs!
  );
}

export function computeProfitLossReport(
  allSales: SaleTransaction[],
  allExpenses: ExpenseTransaction[],
  period: PeriodFilter,
  now: Date = new Date()
): ProfitLossReport {
  const range = getPeriodRange(period, now);
  const sales = filterByPeriod(allSales, period, now);
  const expenses = filterByPeriod(allExpenses, period, now);

  let grossSales = 0;
  let totalDiscount = 0;
  let netSales = 0;
  let totalHpp = 0;
  let totalUnitsSold = 0;

  for (const sale of sales) {
    grossSales += sale.subtotal;
    totalDiscount += sale.discount;
    netSales += sale.totalAmount;
    totalHpp += sale.totalHpp;
    for (const item of sale.items) {
      totalUnitsSold += item.qty;
    }
  }

  grossSales = roundPrecision(grossSales, 2);
  totalDiscount = roundPrecision(totalDiscount, 2);
  netSales = roundPrecision(netSales, 2);
  totalHpp = roundPrecision(totalHpp, 2);
  const grossProfit = roundPrecision(netSales - totalHpp, 2);
  const grossMarginRatio = netSales > 0 ? grossProfit / netSales : 0;
  const grossMarginPercent = roundPrecision(grossMarginRatio * 100, 1);

  const catTotals = new Map<ExpenseCategory, { amount: number; count: number }>();
  for (const cat of EXPENSE_CATEGORIES) {
    catTotals.set(cat, { amount: 0, count: 0 });
  }
  let totalExpenses = 0;
  for (const exp of expenses) {
    const entry = catTotals.get(exp.category) ?? { amount: 0, count: 0 };
    entry.amount += exp.amount;
    entry.count += 1;
    catTotals.set(exp.category, entry);
    totalExpenses += exp.amount;
  }
  totalExpenses = roundPrecision(totalExpenses, 2);

  const expensesByCategory: CategoryExpenseRow[] = EXPENSE_CATEGORIES.map((category) => {
    const entry = catTotals.get(category)!;
    const amount = roundPrecision(entry.amount, 2);
    return {
      category,
      label: EXPENSE_CATEGORY_LABELS[category],
      amount,
      shareOfExpensesPercent: totalExpenses > 0 ? roundPrecision((amount / totalExpenses) * 100, 1) : 0,
      color: EXPENSE_CATEGORY_COLORS[category],
      count: entry.count,
    };
  })
    .filter((row) => row.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const netProfit = roundPrecision(grossProfit - totalExpenses, 2);
  const netMarginPercent = netSales > 0 ? roundPrecision((netProfit / netSales) * 100, 1) : 0;

  // Break-Even Point (BEP Omzet) = Beban Operasional / Rasio Margin Kotor
  const bepRevenue =
    totalExpenses === 0
      ? 0
      : grossMarginRatio > 0.0001
        ? Math.ceil(totalExpenses / grossMarginRatio)
        : null;

  const bepGap = bepRevenue !== null ? roundPrecision(netSales - bepRevenue, 2) : null;

  return {
    period,
    periodLabel: range.label,
    grossSales,
    totalDiscount,
    netSales,
    totalHpp,
    grossProfit,
    grossMarginPercent,
    expensesByCategory,
    totalExpenses,
    netProfit,
    netMarginPercent,
    bepRevenue,
    bepGap,
    totalSalesCount: sales.length,
    totalExpensesCount: expenses.length,
    totalUnitsSold,
  };
}

export interface TrendBucket {
  key: string;
  label: string;
  revenue: number;
  hpp: number;
  expenses: number;
  totalCost: number;
  netProfit: number;
}

export function computeTrendSeries(
  allSales: SaleTransaction[],
  allExpenses: ExpenseTransaction[],
  period: PeriodFilter,
  now: Date = new Date()
): TrendBucket[] {
  const sales = filterByPeriod(allSales, period, now);
  const expenses = filterByPeriod(allExpenses, period, now);
  const buckets = new Map<string, TrendBucket>();

  const ensureBucket = (key: string, label: string): TrendBucket => {
    const existing = buckets.get(key);
    if (existing) return existing;
    const created: TrendBucket = {
      key,
      label,
      revenue: 0,
      hpp: 0,
      expenses: 0,
      totalCost: 0,
      netProfit: 0,
    };
    buckets.set(key, created);
    return created;
  };

  if (period === 'TODAY') {
    const ranges = [
      { key: '00', label: '00–05' },
      { key: '06', label: '06–11' },
      { key: '12', label: '12–17' },
      { key: '18', label: '18–23' },
    ];
    for (const r of ranges) ensureBucket(r.key, r.label);
    const toKey = (ms: number) => {
      const h = new Date(ms).getHours();
      if (h < 6) return '00';
      if (h < 12) return '06';
      if (h < 18) return '12';
      return '18';
    };
    for (const s of sales) {
      const b = buckets.get(toKey(s.transactionDate))!;
      b.revenue += s.totalAmount;
      b.hpp += s.totalHpp;
    }
    for (const e of expenses) {
      const b = buckets.get(toKey(e.transactionDate))!;
      b.expenses += e.amount;
    }
  } else if (period === 'WEEK') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    start.setDate(start.getDate() - 6);
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      ensureBucket(dayKey(d), formatShortDateId(d.getTime()));
    }
    for (const s of sales) {
      const d = new Date(s.transactionDate);
      const b = buckets.get(dayKey(d));
      if (b) {
        b.revenue += s.totalAmount;
        b.hpp += s.totalHpp;
      }
    }
    for (const e of expenses) {
      const d = new Date(e.transactionDate);
      const b = buckets.get(dayKey(d));
      if (b) {
        b.expenses += e.amount;
      }
    }
  } else if (period === 'MONTH') {
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const weekDefs = [
      { key: 'W1', label: 'Tgl 1–7' },
      { key: 'W2', label: 'Tgl 8–14' },
      { key: 'W3', label: 'Tgl 15–21' },
      { key: 'W4', label: `Tgl 22–${daysInMonth}` },
    ];
    for (const w of weekDefs) ensureBucket(w.key, w.label);
    const toKey = (ms: number) => {
      const day = new Date(ms).getDate();
      if (day <= 7) return 'W1';
      if (day <= 14) return 'W2';
      if (day <= 21) return 'W3';
      return 'W4';
    };
    for (const s of sales) {
      const b = buckets.get(toKey(s.transactionDate))!;
      b.revenue += s.totalAmount;
      b.hpp += s.totalHpp;
    }
    for (const e of expenses) {
      const b = buckets.get(toKey(e.transactionDate))!;
      b.expenses += e.amount;
    }
  } else if (period === 'YEAR') {
    const year = now.getFullYear();
    for (let m = 0; m < 12; m++) {
      ensureBucket(`${year}-${String(m + 1).padStart(2, '0')}`, formatMonthLabelId(year, m));
    }
    for (const s of sales) {
      const d = new Date(s.transactionDate);
      const b = buckets.get(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
      if (b) {
        b.revenue += s.totalAmount;
        b.hpp += s.totalHpp;
      }
    }
    for (const e of expenses) {
      const d = new Date(e.transactionDate);
      const b = buckets.get(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
      if (b) {
        b.expenses += e.amount;
      }
    }
  } else {
    const allDates = [...sales.map((s) => s.transactionDate), ...expenses.map((e) => e.transactionDate)];
    if (allDates.length > 0) {
      const monthKeys = new Set<string>();
      for (const ms of allDates) {
        const d = new Date(ms);
        monthKeys.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
      }
      const sorted = Array.from(monthKeys).sort().slice(-12);
      for (const mk of sorted) {
        const [y, m] = mk.split('-').map(Number);
        ensureBucket(mk, formatMonthLabelId(y, m - 1));
      }
      for (const s of sales) {
        const d = new Date(s.transactionDate);
        const b = buckets.get(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
        if (b) {
          b.revenue += s.totalAmount;
          b.hpp += s.totalHpp;
        }
      }
      for (const e of expenses) {
        const d = new Date(e.transactionDate);
        const b = buckets.get(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
        if (b) {
          b.expenses += e.amount;
        }
      }
    }
  }

  return Array.from(buckets.values()).map((b) => {
    const revenue = roundPrecision(b.revenue, 2);
    const hpp = roundPrecision(b.hpp, 2);
    const exp = roundPrecision(b.expenses, 2);
    const totalCost = roundPrecision(hpp + exp, 2);
    return {
      ...b,
      revenue,
      hpp,
      expenses: exp,
      totalCost,
      netProfit: roundPrecision(revenue - totalCost, 2),
    };
  });
}

export interface CostSlice {
  id: string;
  label: string;
  amount: number;
  percent: number;
  color: string;
}

export function computeCostComposition(report: ProfitLossReport): CostSlice[] {
  const total = report.totalHpp + report.totalExpenses;
  if (total <= 0) return [];

  const slices: CostSlice[] = [];
  if (report.totalHpp > 0) {
    slices.push({
      id: 'HPP',
      label: 'Total HPP (Modal Produk)',
      amount: report.totalHpp,
      percent: roundPrecision((report.totalHpp / total) * 100, 1),
      color: '#0F2744',
    });
  }
  for (const row of report.expensesByCategory) {
    slices.push({
      id: row.category,
      label: row.label,
      amount: row.amount,
      percent: roundPrecision((row.amount / total) * 100, 1),
      color: row.color,
    });
  }
  return slices;
}

export interface TopProductPerformance {
  productId: string;
  productName: string;
  unitLabel: string;
  qtySold: number;
  revenue: number;
  hppTotal: number;
  grossProfit: number;
  marginPercent: number;
}

export function computeTopProducts(
  allSales: SaleTransaction[],
  period: PeriodFilter,
  limitCount = 6,
  now: Date = new Date()
): TopProductPerformance[] {
  const sales = filterByPeriod(allSales, period, now);
  const map = new Map<string, TopProductPerformance>();

  for (const sale of sales) {
    // Allocate transaction discount proportionally so reported product profit reflects net intake
    const discountRatio = sale.subtotal > 0 ? sale.discount / sale.subtotal : 0;
    for (const item of sale.items) {
      const existing = map.get(item.productId) ?? {
        productId: item.productId,
        productName: item.productName,
        unitLabel: item.unitLabel,
        qtySold: 0,
        revenue: 0,
        hppTotal: 0,
        grossProfit: 0,
        marginPercent: 0,
      };
      const netLineRevenue = item.lineSubtotal * (1 - discountRatio);
      existing.qtySold += item.qty;
      existing.revenue += netLineRevenue;
      existing.hppTotal += item.lineHppTotal;
      existing.grossProfit += netLineRevenue - item.lineHppTotal;
      map.set(item.productId, existing);
    }
  }

  return Array.from(map.values())
    .map((entry) => ({
      ...entry,
      revenue: roundPrecision(entry.revenue, 2),
      hppTotal: roundPrecision(entry.hppTotal, 2),
      grossProfit: roundPrecision(entry.grossProfit, 2),
      marginPercent:
        entry.revenue > 0 ? roundPrecision((entry.grossProfit / entry.revenue) * 100, 1) : 0,
    }))
    .sort((a, b) => b.grossProfit - a.grossProfit)
    .slice(0, limitCount);
}

export function getLowMarginProducts(products: Product[], thresholdPercent = 15): Product[] {
  return products
    .filter((p) => p.isActive && p.sellingPrice > 0 && p.marginPercent < thresholdPercent)
    .sort((a, b) => a.marginPercent - b.marginPercent);
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
