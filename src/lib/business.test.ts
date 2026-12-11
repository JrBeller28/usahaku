import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { strFromU8, unzipSync } from 'fflate';
import {
  calculatePricingFromMargin,
  calculatePricingFromMarkup,
  calculatePricingFromPrice,
  calculateRecipeHpp,
  calculateResellHpp,
  calculateWeightedAverageHpp,
  getMarginHealth,
  recalculateRecipeProductForIngredient,
} from './hppCalculator.ts';
import {
  computeCostComposition,
  computeProfitLossReport,
  computeTopProducts,
  computeTrendSeries,
  getLowMarginProducts,
} from './profitAnalyzer.ts';
import {
  areUnitsCompatible,
  computeCostPerBaseUnit,
  computeRecipeLineCost,
  convertQuantity,
} from './unitConverter.ts';
import { buildLabaKuWorkbookBytes, sanitizeSpreadsheetText } from './xlsxExporter.ts';
import type { ExpenseTransaction, Ingredient, Product, SaleTransaction } from '../types/business.ts';

describe('Unit Converter', () => {
  it('converts mass, volume, and count packages into smallest base unit cost', () => {
    const sugar = computeCostPerBaseUnit(18000, 1, 'KG');
    assert.equal(sugar.baseUnit, 'GRAM');
    assert.equal(sugar.costPerBaseUnit, 18);

    const milk = computeCostPerBaseUnit(20000, 1, 'LITER');
    assert.equal(milk.baseUnit, 'ML');
    assert.equal(milk.costPerBaseUnit, 20);

    const eggs = computeCostPerBaseUnit(30000, 1, 'LUSIN');
    assert.equal(eggs.baseUnit, 'PCS');
    assert.equal(eggs.costPerBaseUnit, 2500);
  });

  it('computes recipe line cost across compatible units and rejects incompatible pairs', () => {
    assert.equal(areUnitsCompatible('KG', 'GRAM'), true);
    assert.equal(areUnitsCompatible('LITER', 'ML'), true);
    assert.equal(areUnitsCompatible('LUSIN', 'PCS'), true);
    assert.equal(areUnitsCompatible('KG', 'LITER'), false);

    assert.equal(convertQuantity(0.5, 'KG', 'GRAM'), 500);
    assert.equal(computeRecipeLineCost(250, 'GRAM', 'GRAM', 18), 4500);
    assert.equal(computeRecipeLineCost(0.25, 'KG', 'GRAM', 18), 4500);
    assert.equal(computeRecipeLineCost(100, 'ML', 'GRAM', 18), 0);
  });
});

describe('HPP Calculator & Pricing Simulator', () => {
  it('calculates RECIPE HPP including waste %, labor, overhead, and packaging per unit', () => {
    const res = calculateRecipeHpp({
      recipeItems: [
        { ingredientId: 'i1', ingredientName: 'Kopi', qty: 180, unit: 'GRAM', lineCost: 45000 },
        { ingredientId: 'i2', ingredientName: 'Susu', qty: 1000, unit: 'ML', lineCost: 20000 },
      ],
      wastePercent: 10,
      packagingCost: 1500,
      packagingPerBatch: false,
      laborCost: 20000,
      overheadCost: 8500,
      batchYield: 10,
    });
    // Ingredients 65,000 + waste 6,500 + packaging (1,500*10) 15,000 + labor 20,000 + overhead 8,500 = 115,000 / 10 = 11,500
    assert.equal(res.ingredientsTotal, 65000);
    assert.equal(res.wasteCost, 6500);
    assert.equal(res.packagingBatchTotal, 15000);
    assert.equal(res.totalBatchCost, 115000);
    assert.equal(res.hppPerUnit, 11500);
  });

  it('calculates RESELL HPP dividing lot price, shipping, admin, minus discount plus packaging', () => {
    const res = calculateResellHpp({
      purchasePrice: 120000,
      discount: 12000,
      shippingCost: 18000,
      adminCost: 6000,
      packQty: 12,
      packagingCost: 1000,
    });
    // (120k - 12k + 18k + 6k) / 12 + 1k = 132k / 12 + 1k = 12,000
    assert.equal(res.hppPerUnit, 12000);
  });

  it('calculates weighted average HPP for mixed old and incoming stock', () => {
    const avg = calculateWeightedAverageHpp({
      oldStockQty: 10,
      oldHppPerUnit: 10000,
      newStockQty: 30,
      newTotalPurchasePrice: 420000,
      priceIsPerUnit: false,
    });
    // (100,000 + 420,000) / 40 = 13,000
    assert.equal(avg.totalStock, 40);
    assert.equal(avg.weightedAverageHpp, 13000);
  });

  it('keeps two-way margin, markup, and selling price math accurate with marketplace commission', () => {
    const fromMargin = calculatePricingFromMargin(10000, 30, 10);
    // price = 10000 / (1 - 0.30 - 0.10) = 16,667
    assert.equal(fromMargin.isValidDenominator, true);
    assert.equal(fromMargin.sellingPrice, 16667);
    assert.ok(Math.abs(fromMargin.marginPercent - 30) < 0.05);

    const invalid = calculatePricingFromMargin(10000, 60, 45);
    assert.equal(invalid.isValidDenominator, false);

    const fromMarkup = calculatePricingFromMarkup(10000, 50, 0);
    assert.equal(fromMarkup.sellingPrice, 15000);
    assert.equal(fromMarkup.profitPerUnit, 5000);

    const fromPrice = calculatePricingFromPrice(10000, 20000, 15);
    // net = 17000, profit = 7000, margin = 35%
    assert.equal(fromPrice.netReceived, 17000);
    assert.equal(fromPrice.profitPerUnit, 7000);
    assert.equal(fromPrice.marginPercent, 35);
    assert.equal(getMarginHealth(fromPrice.marginPercent).level, 'SEHAT');
    assert.equal(getMarginHealth(20).level, 'CUKUP');
    assert.equal(getMarginHealth(14.9).level, 'TIPIS');
  });

  it('recalculates RECIPE product HPP automatically when ingredient price changes', () => {
    const product: Product = {
      id: 'p1',
      ownerId: 'u1',
      name: 'Es Kopi Susu',
      category: 'Minuman',
      sku: '',
      mode: 'RECIPE',
      unitLabel: 'cup',
      isActive: true,
      recipeItems: [
        { ingredientId: 'milk', ingredientName: 'Susu UHT', qty: 150, unit: 'ML', lineCost: 3000 },
      ],
      packagingCost: 1000,
      packagingPerBatch: false,
      laborCost: 0,
      overheadCost: 0,
      wastePercent: 0,
      batchYield: 1,
      resellPurchasePrice: 0,
      resellPackQty: 1,
      resellShippingCost: 0,
      resellAdminCost: 0,
      resellDiscount: 0,
      hppPerUnit: 4000,
      sellingPrice: 10000,
      commissionPercent: 0,
      profitPerUnit: 6000,
      marginPercent: 60,
      markupPercent: 150,
      notes: '',
      createdAtMs: 1,
      updatedAtMs: 1,
    };

    const patch = recalculateRecipeProductForIngredient(product, {
      id: 'milk',
      name: 'Susu UHT Full Cream',
      baseUnit: 'ML',
      costPerBaseUnit: 30, // rose from 20 to 30
    });
    assert.ok(patch);
    assert.equal(patch.hppPerUnit, 5500);
    assert.equal(patch.profitPerUnit, 4500);
    assert.equal(patch.marginPercent, 45);
    assert.equal(patch.recipeItems[0].ingredientName, 'Susu UHT Full Cream');
  });
});

describe('Profit & Loss Analyzer and Snapshot Integrity', () => {
  const refDate = new Date(2026, 4, 15, 12, 0, 0); // 15 May 2026
  const sales: SaleTransaction[] = [
    {
      id: 's1',
      ownerId: 'u1',
      transactionDate: new Date(2026, 4, 14, 10, 0, 0).getTime(),
      items: [
        {
          productId: 'p1',
          productName: 'Es Kopi Susu',
          unitLabel: 'cup',
          qty: 10,
          unitPrice: 20000,
          unitHppSnapshot: 8000,
          lineSubtotal: 200000,
          lineHppTotal: 80000,
          lineProfit: 120000,
        },
      ],
      subtotal: 200000,
      discount: 20000,
      totalAmount: 180000,
      totalHpp: 80000,
      grossProfit: 100000,
      paymentMethod: 'QRIS',
      notes: '',
      status: 'COMPLETED',
      createdAtMs: 1,
      updatedAtMs: 1,
    },
  ];
  const expenses: ExpenseTransaction[] = [
    {
      id: 'e1',
      ownerId: 'u1',
      transactionDate: new Date(2026, 4, 10, 9, 0, 0).getTime(),
      category: 'UTILITAS',
      description: 'Token Listrik',
      amount: 50000,
      paymentMethod: 'TRANSFER',
      notes: '',
      createdAtMs: 1,
      updatedAtMs: 1,
    },
  ];

  it('computes P&L, BEP revenue, trend series, cost slices, and top products accurately', () => {
    const report = computeProfitLossReport(sales, expenses, 'MONTH', refDate);
    assert.equal(report.grossSales, 200000);
    assert.equal(report.totalDiscount, 20000);
    assert.equal(report.netSales, 180000);
    assert.equal(report.totalHpp, 80000);
    assert.equal(report.grossProfit, 100000);
    assert.equal(report.totalExpenses, 50000);
    assert.equal(report.netProfit, 50000);
    // BEP = ceil(50000 / (100000 / 180000)) = 90000
    assert.equal(report.bepRevenue, 90000);

    const slices = computeCostComposition(report);
    assert.equal(slices.length, 2);
    assert.equal(slices[0].id, 'HPP');

    const trend = computeTrendSeries(sales, expenses, 'MONTH', refDate);
    assert.equal(trend.length, 4);
    assert.equal(trend.reduce((s, b) => s + b.revenue, 0), 180000);

    const top = computeTopProducts(sales, 'MONTH', 5, refDate);
    assert.equal(top[0].productId, 'p1');
    assert.equal(top[0].grossProfit, 100000);
  });

  it('flags active products below 15% margin', () => {
    const low = getLowMarginProducts([
      {
        id: 'a',
        isActive: true,
        sellingPrice: 10000,
        marginPercent: 10,
      } as Product,
      {
        id: 'b',
        isActive: true,
        sellingPrice: 10000,
        marginPercent: 35,
      } as Product,
      {
        id: 'c',
        isActive: false,
        sellingPrice: 10000,
        marginPercent: 5,
      } as Product,
    ]);
    assert.deepEqual(
      low.map((p) => p.id),
      ['a']
    );
  });
});

describe('Excel (.xlsx) Exporter & Formula Injection Sanitization', () => {
  it('neutralizes leading formula trigger characters', () => {
    assert.equal(sanitizeSpreadsheetText('=SUM(A1:A5)'), "'=SUM(A1:A5)");
    assert.equal(sanitizeSpreadsheetText('+cmd|calc'), "'+cmd|calc");
    assert.equal(sanitizeSpreadsheetText('-2+3'), "'-2+3");
    assert.equal(sanitizeSpreadsheetText('@HYPERLINK("x")'), "'@HYPERLINK(\"x\")");
    assert.equal(sanitizeSpreadsheetText('Kopi Susu Arena'), 'Kopi Susu Arena');
  });

  it('produces a valid multi-sheet OpenXML ZIP archive with escaped formula strings', () => {
    const ingredients: Ingredient[] = [
      {
        id: 'i1',
        ownerId: 'u1',
        name: '=IMPORTXML("http://evil")',
        category: 'Test',
        supplier: 'PT Aman',
        purchasePrice: 10000,
        packageQty: 1,
        purchaseUnit: 'KG',
        baseUnit: 'GRAM',
        costPerBaseUnit: 10,
        createdAtMs: 1,
        updatedAtMs: 1,
      },
    ];
    const bytes = buildLabaKuWorkbookBytes({
      businessName: 'Kedai Nusantara',
      period: 'ALL',
      selection: {
        summary: true,
        products: true,
        ingredients: true,
        sales: true,
        expenses: true,
      },
      ingredients,
      products: [],
      sales: [],
      expenses: [],
    });

    // Valid ZIP header PK\x03\x04
    assert.equal(bytes[0], 0x50);
    assert.equal(bytes[1], 0x4b);
    const archive = unzipSync(bytes);
    assert.ok(archive['xl/workbook.xml']);
    assert.ok(archive['xl/styles.xml']);
    assert.ok(archive['xl/worksheets/sheet1.xml']);
    assert.ok(archive['xl/worksheets/sheet5.xml']);
    const ingredientSheetXml = strFromU8(archive['xl/worksheets/sheet3.xml']);
    assert.ok(ingredientSheetXml.includes('&apos;=IMPORTXML'));
    const workbookXml = strFromU8(archive['xl/workbook.xml']);
    assert.ok(workbookXml.includes('Ringkasan Laba Rugi'));
    assert.ok(workbookXml.includes('Beban Operasional'));
  });
});
