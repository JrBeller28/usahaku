import type {
  Ingredient,
  MarginHealthLevel,
  Product,
  RecipeItem,
} from '../types/business.ts';
import { areUnitsCompatible, computeRecipeLineCost, roundPrecision } from './unitConverter.ts';

export interface RecipeHppParams {
  recipeItems: RecipeItem[];
  packagingCost: number;
  packagingPerBatch: boolean;
  laborCost: number;
  overheadCost: number;
  wastePercent: number;
  batchYield: number;
}

export interface RecipeHppBreakdown {
  ingredientsTotal: number;
  wasteCost: number;
  packagingBatchTotal: number;
  laborTotal: number;
  overheadTotal: number;
  totalBatchCost: number;
  hppPerUnit: number;
}

export function calculateRecipeHpp(params: RecipeHppParams): RecipeHppBreakdown {
  const safeYield = Number.isFinite(params.batchYield) && params.batchYield > 0 ? params.batchYield : 0;
  const ingredientsTotal = roundPrecision(
    params.recipeItems.reduce((sum, item) => sum + (Number.isFinite(item.lineCost) && item.lineCost > 0 ? item.lineCost : 0), 0),
    2
  );
  const wastePct = clamp(params.wastePercent, 0, 95);
  const wasteCost = roundPrecision(ingredientsTotal * (wastePct / 100), 2);
  const rawPackaging = nonNegative(params.packagingCost);
  const packagingBatchTotal = roundPrecision(
    params.packagingPerBatch ? rawPackaging : rawPackaging * (safeYield || 1),
    2
  );
  const laborTotal = roundPrecision(nonNegative(params.laborCost), 2);
  const overheadTotal = roundPrecision(nonNegative(params.overheadCost), 2);
  const totalBatchCost = roundPrecision(
    ingredientsTotal + wasteCost + packagingBatchTotal + laborTotal + overheadTotal,
    2
  );
  const hppPerUnit = safeYield > 0 ? roundPrecision(totalBatchCost / safeYield, 2) : 0;

  return {
    ingredientsTotal,
    wasteCost,
    packagingBatchTotal,
    laborTotal,
    overheadTotal,
    totalBatchCost,
    hppPerUnit,
  };
}

export interface ResellHppParams {
  purchasePrice: number;
  packQty: number;
  shippingCost: number;
  adminCost: number;
  discount: number;
  packagingCost: number;
}

export interface ResellHppBreakdown {
  netPurchaseTotal: number;
  unitPurchaseCost: number;
  unitAdditionalCost: number;
  packagingPerUnit: number;
  hppPerUnit: number;
}

export function calculateResellHpp(params: ResellHppParams): ResellHppBreakdown {
  const safePackQty = Number.isFinite(params.packQty) && params.packQty > 0 ? params.packQty : 0;
  const purchase = nonNegative(params.purchasePrice);
  const discount = nonNegative(params.discount);
  const shipping = nonNegative(params.shippingCost);
  const admin = nonNegative(params.adminCost);
  const packaging = nonNegative(params.packagingCost);

  const netPurchaseTotal = roundPrecision(Math.max(0, purchase - discount), 2);
  const totalLotCost = netPurchaseTotal + shipping + admin;
  const unitPurchaseCost = safePackQty > 0 ? roundPrecision(netPurchaseTotal / safePackQty, 2) : 0;
  const unitAdditionalCost = safePackQty > 0 ? roundPrecision((shipping + admin) / safePackQty, 2) : 0;
  const hppPerUnit = safePackQty > 0 ? roundPrecision(totalLotCost / safePackQty + packaging, 2) : 0;

  return {
    netPurchaseTotal,
    unitPurchaseCost,
    unitAdditionalCost,
    packagingPerUnit: roundPrecision(packaging, 2),
    hppPerUnit,
  };
}

export interface PricingSnapshot {
  sellingPrice: number;
  commissionAmount: number;
  netReceived: number;
  profitPerUnit: number;
  marginPercent: number;
  markupPercent: number;
  isValidDenominator: boolean;
}

/**
 * Given selling price, HPP per unit, and optional marketplace/promo commission %,
 * computes net revenue received after commission, net profit, margin %, and markup %.
 */
export function calculatePricingFromPrice(
  hppPerUnit: number,
  sellingPrice: number,
  commissionPercent = 0
): PricingSnapshot {
  const hpp = nonNegative(hppPerUnit);
  const price = nonNegative(sellingPrice);
  const commPct = clamp(commissionPercent, 0, 95);
  const commissionAmount = roundPrecision(price * (commPct / 100), 2);
  const netReceived = roundPrecision(price - commissionAmount, 2);
  const profitPerUnit = roundPrecision(netReceived - hpp, 2);

  const marginPercent =
    price > 0 ? clamp(roundPrecision((profitPerUnit / price) * 100, 2), -10_000, 100) : 0;
  const markupPercent =
    hpp > 0
      ? clamp(roundPrecision((profitPerUnit / hpp) * 100, 2), -100, 1_000_000)
      : profitPerUnit > 0
        ? 100
        : 0;

  return {
    sellingPrice: roundPrecision(price, 2),
    commissionAmount,
    netReceived,
    profitPerUnit,
    marginPercent,
    markupPercent,
    isValidDenominator: true,
  };
}

/**
 * Solves selling price such that (price * (1 - c) - hpp) / price = targetMargin.
 * Requires targetMargin + commissionPercent < 100%.
 */
export function calculatePricingFromMargin(
  hppPerUnit: number,
  targetMarginPercent: number,
  commissionPercent = 0
): PricingSnapshot {
  const hpp = nonNegative(hppPerUnit);
  const commPct = clamp(commissionPercent, 0, 95);
  const denominator = 1 - targetMarginPercent / 100 - commPct / 100;

  if (denominator <= 0.0001) {
    const fallback = calculatePricingFromPrice(hpp, 0, commPct);
    return { ...fallback, isValidDenominator: false };
  }

  const rawPrice = hpp / denominator;
  const roundedPrice = Math.round(rawPrice);
  return calculatePricingFromPrice(hpp, roundedPrice, commPct);
}

/**
 * Solves selling price such that (price * (1 - c) - hpp) / hpp = targetMarkup.
 * Requires commissionPercent < 100%.
 */
export function calculatePricingFromMarkup(
  hppPerUnit: number,
  targetMarkupPercent: number,
  commissionPercent = 0
): PricingSnapshot {
  const hpp = nonNegative(hppPerUnit);
  const commPct = clamp(commissionPercent, 0, 95);
  const netFactor = 1 - commPct / 100;

  if (netFactor <= 0.0001 || targetMarkupPercent < -100) {
    const fallback = calculatePricingFromPrice(hpp, 0, commPct);
    return { ...fallback, isValidDenominator: false };
  }

  const desiredNet = hpp * (1 + targetMarkupPercent / 100);
  const roundedPrice = Math.max(0, Math.round(desiredNet / netFactor));
  return calculatePricingFromPrice(hpp, roundedPrice, commPct);
}

export interface MarginHealthInfo {
  level: MarginHealthLevel;
  label: string;
  shortLabel: string;
  description: string;
}

export function getMarginHealth(marginPercent: number): MarginHealthInfo {
  if (marginPercent >= 30) {
    return {
      level: 'SEHAT',
      label: 'Margin Sehat',
      shortLabel: 'Sehat',
      description: 'Di atas 30%, ruang aman kuat untuk promo dan beban usaha.',
    };
  }
  if (marginPercent >= 15) {
    return {
      level: 'CUKUP',
      label: 'Margin Cukup',
      shortLabel: 'Cukup',
      description: 'Rentang 15–29%, pantau fluktuasi harga bahan & komisi.',
    };
  }
  return {
    level: 'TIPIS',
    label: 'Margin Tipis',
    shortLabel: 'Tipis',
    description: 'Di bawah 15%, pertimbangkan naikkan harga atau efisiensi modal.',
  };
}

export interface WeightedAverageInput {
  oldStockQty: number;
  oldHppPerUnit: number;
  newStockQty: number;
  newTotalPurchasePrice: number;
  priceIsPerUnit: boolean;
}

export interface WeightedAverageResult {
  totalStock: number;
  oldInventoryValue: number;
  newInventoryValue: number;
  weightedAverageHpp: number;
}

export function calculateWeightedAverageHpp(input: WeightedAverageInput): WeightedAverageResult {
  const oldQty = nonNegative(input.oldStockQty);
  const oldHpp = nonNegative(input.oldHppPerUnit);
  const newQty = nonNegative(input.newStockQty);
  const newPrice = nonNegative(input.newTotalPurchasePrice);

  const oldInventoryValue = roundPrecision(oldQty * oldHpp, 2);
  const newInventoryValue = roundPrecision(input.priceIsPerUnit ? newQty * newPrice : newPrice, 2);
  const totalStock = roundPrecision(oldQty + newQty, 4);
  const weightedAverageHpp =
    totalStock > 0 ? roundPrecision((oldInventoryValue + newInventoryValue) / totalStock, 2) : 0;

  return {
    totalStock,
    oldInventoryValue,
    newInventoryValue,
    weightedAverageHpp,
  };
}

export interface RecalculatedProductPatch {
  productId: string;
  productName: string;
  oldHppPerUnit: number;
  newHppPerUnit: number;
  oldMarginPercent: number;
  newMarginPercent: number;
  recipeItems: RecipeItem[];
  hppPerUnit: number;
  profitPerUnit: number;
  marginPercent: number;
  markupPercent: number;
}

export function findImpactedRecipeProducts(products: Product[], ingredientId: string): Product[] {
  return products.filter(
    (product) =>
      product.mode === 'RECIPE' &&
      product.recipeItems.some((item) => item.ingredientId === ingredientId)
  );
}

/**
 * Recalculates recipe line costs, HPP/unit, profit, margin, and markup for a RECIPE
 * product when an ingredient's name, unit, or costPerBaseUnit changes.
 */
export function recalculateRecipeProductForIngredient(
  product: Product,
  updatedIngredient: Pick<Ingredient, 'id' | 'name' | 'baseUnit' | 'costPerBaseUnit'>
): RecalculatedProductPatch | null {
  if (product.mode !== 'RECIPE') return null;

  let touched = false;
  const nextItems: RecipeItem[] = product.recipeItems.map((item) => {
    if (item.ingredientId !== updatedIngredient.id) {
      return item;
    }
    touched = true;
    const compatibleUnit = areUnitsCompatible(item.unit, updatedIngredient.baseUnit)
      ? item.unit
      : updatedIngredient.baseUnit;
    const nextLineCost = computeRecipeLineCost(
      item.qty,
      compatibleUnit,
      updatedIngredient.baseUnit,
      updatedIngredient.costPerBaseUnit
    );
    return {
      ...item,
      ingredientName: updatedIngredient.name,
      unit: compatibleUnit,
      lineCost: nextLineCost,
    };
  });

  if (!touched) return null;

  const hpp = calculateRecipeHpp({
    recipeItems: nextItems,
    packagingCost: product.packagingCost,
    packagingPerBatch: product.packagingPerBatch,
    laborCost: product.laborCost,
    overheadCost: product.overheadCost,
    wastePercent: product.wastePercent,
    batchYield: product.batchYield,
  });

  const pricing = calculatePricingFromPrice(
    hpp.hppPerUnit,
    product.sellingPrice,
    product.commissionPercent
  );

  return {
    productId: product.id,
    productName: product.name,
    oldHppPerUnit: product.hppPerUnit,
    newHppPerUnit: hpp.hppPerUnit,
    oldMarginPercent: product.marginPercent,
    newMarginPercent: pricing.marginPercent,
    recipeItems: nextItems,
    hppPerUnit: hpp.hppPerUnit,
    profitPerUnit: pricing.profitPerUnit,
    marginPercent: pricing.marginPercent,
    markupPercent: pricing.markupPercent,
  };
}

function nonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}
