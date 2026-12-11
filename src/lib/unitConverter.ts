import type { BaseUnit, PurchaseUnit } from '../types/business.ts';

export type UnitFamily = 'MASS' | 'VOLUME' | 'COUNT' | 'PACK' | 'BOX';

export interface UnitMeta {
  code: PurchaseUnit;
  label: string;
  shortLabel: string;
  family: UnitFamily;
  baseUnit: BaseUnit;
  factorToBase: number;
}

export const UNIT_META: Record<PurchaseUnit, UnitMeta> = {
  KG: {
    code: 'KG',
    label: 'Kilogram (kg)',
    shortLabel: 'kg',
    family: 'MASS',
    baseUnit: 'GRAM',
    factorToBase: 1000,
  },
  GRAM: {
    code: 'GRAM',
    label: 'Gram (g)',
    shortLabel: 'g',
    family: 'MASS',
    baseUnit: 'GRAM',
    factorToBase: 1,
  },
  LITER: {
    code: 'LITER',
    label: 'Liter (L)',
    shortLabel: 'L',
    family: 'VOLUME',
    baseUnit: 'ML',
    factorToBase: 1000,
  },
  ML: {
    code: 'ML',
    label: 'Mililiter (ml)',
    shortLabel: 'ml',
    family: 'VOLUME',
    baseUnit: 'ML',
    factorToBase: 1,
  },
  LUSIN: {
    code: 'LUSIN',
    label: 'Lusin (12 pcs)',
    shortLabel: 'lusin',
    family: 'COUNT',
    baseUnit: 'PCS',
    factorToBase: 12,
  },
  PCS: {
    code: 'PCS',
    label: 'Buah / Pcs',
    shortLabel: 'pcs',
    family: 'COUNT',
    baseUnit: 'PCS',
    factorToBase: 1,
  },
  PACK: {
    code: 'PACK',
    label: 'Pack / Bungkus',
    shortLabel: 'pack',
    family: 'PACK',
    baseUnit: 'PACK',
    factorToBase: 1,
  },
  BOX: {
    code: 'BOX',
    label: 'Box / Dus',
    shortLabel: 'box',
    family: 'BOX',
    baseUnit: 'BOX',
    factorToBase: 1,
  },
};

export function getBaseUnit(unit: PurchaseUnit): BaseUnit {
  return UNIT_META[unit].baseUnit;
}

export function getUnitShortLabel(unit: PurchaseUnit | BaseUnit): string {
  return UNIT_META[unit].shortLabel;
}

export function areUnitsCompatible(a: PurchaseUnit, b: PurchaseUnit): boolean {
  return UNIT_META[a].family === UNIT_META[b].family;
}

export function getCompatibleUnits(unit: PurchaseUnit): PurchaseUnit[] {
  const family = UNIT_META[unit].family;
  return (Object.values(UNIT_META) as UnitMeta[])
    .filter((meta) => meta.family === family)
    .map((meta) => meta.code);
}

export function convertToBaseQuantity(qty: number, unit: PurchaseUnit): number {
  if (!Number.isFinite(qty) || qty <= 0) return 0;
  return qty * UNIT_META[unit].factorToBase;
}

export function convertQuantity(qty: number, from: PurchaseUnit, to: PurchaseUnit): number {
  if (!areUnitsCompatible(from, to)) {
    throw new Error(`Satuan ${from} tidak kompatibel dengan ${to}.`);
  }
  const baseQty = convertToBaseQuantity(qty, from);
  return baseQty / UNIT_META[to].factorToBase;
}

export function computeCostPerBaseUnit(
  purchasePrice: number,
  packageQty: number,
  purchaseUnit: PurchaseUnit
): { baseUnit: BaseUnit; totalBaseQty: number; costPerBaseUnit: number } {
  const baseUnit = getBaseUnit(purchaseUnit);
  const totalBaseQty = convertToBaseQuantity(packageQty, purchaseUnit);
  if (!Number.isFinite(purchasePrice) || purchasePrice <= 0 || totalBaseQty <= 0) {
    return { baseUnit, totalBaseQty: 0, costPerBaseUnit: 0 };
  }
  const costPerBaseUnit = roundPrecision(purchasePrice / totalBaseQty, 6);
  return { baseUnit, totalBaseQty, costPerBaseUnit };
}

export function computeRecipeLineCost(
  usageQty: number,
  usageUnit: PurchaseUnit,
  baseUnit: BaseUnit,
  costPerBaseUnit: number
): number {
  if (!areUnitsCompatible(usageUnit, baseUnit)) {
    return 0;
  }
  const usageInBase = convertToBaseQuantity(usageQty, usageUnit);
  if (usageInBase <= 0 || !Number.isFinite(costPerBaseUnit) || costPerBaseUnit <= 0) {
    return 0;
  }
  return roundPrecision(usageInBase * costPerBaseUnit, 2);
}

export function roundPrecision(value: number, decimals: number): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}
