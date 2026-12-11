import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHppChatContextPayload,
  buildQuickPrompts,
  extractFollowUpSuggestions,
  findMentionedProducts,
  parseChatBlocks,
} from './hppChatContext.ts';
import type { Ingredient, Product } from '../types/business.ts';

function makeIngredient(overrides: Partial<Ingredient> = {}): Ingredient {
  return {
    id: 'ing-1',
    ownerId: 'u1',
    name: 'Kopi Arabika',
    category: 'Minuman',
    supplier: 'Roastery',
    purchasePrice: 180000,
    packageQty: 1,
    purchaseUnit: 'KG',
    baseUnit: 'GRAM',
    costPerBaseUnit: 180,
    createdAtMs: 1000,
    updatedAtMs: 1000,
    ...overrides,
  };
}

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'prod-1',
    ownerId: 'u1',
    name: 'Es Kopi Susu Gula Aren',
    category: 'Minuman',
    sku: 'EKS-01',
    mode: 'RECIPE',
    unitLabel: 'cup',
    isActive: true,
    recipeItems: [
      {
        ingredientId: 'ing-1',
        ingredientName: 'Kopi Arabika',
        qty: 18,
        unit: 'GRAM',
        lineCost: 3240,
      },
    ],
    packagingCost: 1500,
    packagingPerBatch: false,
    laborCost: 1000,
    overheadCost: 500,
    wastePercent: 5,
    batchYield: 1,
    resellPurchasePrice: 0,
    resellPackQty: 1,
    resellShippingCost: 0,
    resellAdminCost: 0,
    resellDiscount: 0,
    hppPerUnit: 6402,
    sellingPrice: 15000,
    commissionPercent: 0,
    profitPerUnit: 8598,
    marginPercent: 57.32,
    markupPercent: 134.3,
    notes: '',
    createdAtMs: 1000,
    updatedAtMs: 1000,
    ...overrides,
  };
}

test('buildHppChatContextPayload includes accurate recipe and resell breakdowns', () => {
  const recipe = makeProduct();
  const resell = makeProduct({
    id: 'prod-2',
    name: 'Croissant Butter',
    mode: 'RESELL',
    unitLabel: 'pcs',
    recipeItems: [],
    packagingCost: 1200,
    resellPurchasePrice: 100000,
    resellPackQty: 10,
    resellShippingCost: 10000,
    resellAdminCost: 0,
    resellDiscount: 5000,
    hppPerUnit: 11700,
    sellingPrice: 18000,
    profitPerUnit: 6300,
    marginPercent: 35,
  });

  const dto = buildHppChatContextPayload({
    isAuthenticated: true,
    profile: { businessName: 'Kopi Senja', defaultMarginPercent: 35 },
    ingredients: [makeIngredient()],
    products: [recipe, resell],
    report: null,
  });

  assert.equal(dto.businessName, 'Kopi Senja');
  assert.equal(dto.products.length, 2);
  assert.equal(dto.products[0].ingredientsTotal, 3240);
  assert.equal(dto.products[0].wasteCost, 162);
  assert.equal(dto.products[0].packagingBatchTotal, 1500);
  assert.equal(dto.products[0].marginStatus, 'Sehat');
  assert.equal(dto.products[1].mode, 'RESELL');
  assert.equal(dto.products[1].resellPurchasePrice, 100000);
  assert.equal(dto.products[1].packagingPerUnit, 1200);
});

test('findMentionedProducts matches exact product names, SKUs, and partial tokens', () => {
  const products = [
    makeProduct({ id: 'p1', name: 'Es Kopi Susu Gula Aren', sku: 'EKS-01' }),
    makeProduct({ id: 'p2', name: 'Matcha Latte Dingin', sku: 'MTC-02' }),
    makeProduct({ id: 'p3', name: 'Ayam Geprek Sambal Matah', sku: 'AYM-03' }),
  ];

  const byName = findMentionedProducts('Berapa HPP matcha latte dingin sekarang?', products);
  assert.deepEqual(
    byName.map((p) => p.id),
    ['p2']
  );

  const bySku = findMentionedProducts('Cek margin kode AYM-03 dong', products);
  assert.deepEqual(
    bySku.map((p) => p.id),
    ['p3']
  );

  const generic = findMentionedProducts('Berapa margin ideal untuk produk cup?', products);
  assert.equal(generic.length, 0);
});

test('buildQuickPrompts adapts to populated catalog vs empty workspace', () => {
  const emptyPrompts = buildQuickPrompts({
    isAuthenticated: false,
    products: [],
    ingredients: [],
  });
  assert.equal(emptyPrompts.length, 4);
  assert.match(emptyPrompts[0].label, /kopi/i);

  const populatedPrompts = buildQuickPrompts({
    isAuthenticated: true,
    products: [makeProduct({ name: 'Nasi Bakar Cakalang', marginPercent: 18 })],
    ingredients: [makeIngredient()],
  });
  assert.equal(populatedPrompts.length, 4);
  assert.match(populatedPrompts[0].prompt, /Nasi Bakar Cakalang/);
});

test('parseChatBlocks parses headings, bold, inline code, lists, tables, and keeps raw HTML as plain text', () => {
  const md = [
    '### Rincian HPP',
    'Modal per cup adalah **Rp 7.450** (`margin 50,3%`) *belum termasuk listrik*.',
    '',
    '- Bahan: **Rp 4.950**',
    '- Kemasan: Rp 1.500',
    '',
    '| Komponen | Biaya |',
    '| --- | ---: |',
    '| Kopi | Rp 3.240 |',
    '| Susu | Rp 1.710 |',
    '',
    '<script>alert(1)</script>',
  ].join('\n');

  const blocks = parseChatBlocks(md);
  assert.equal(blocks[0].type, 'heading');
  assert.equal(blocks[1].type, 'paragraph');
  if (blocks[1].type === 'paragraph') {
    assert.ok(blocks[1].spans.some((s) => s.type === 'bold' && s.value === 'Rp 7.450'));
    assert.ok(blocks[1].spans.some((s) => s.type === 'code' && s.value === 'margin 50,3%'));
    assert.ok(
      blocks[1].spans.some((s) => s.type === 'italic' && s.value === 'belum termasuk listrik')
    );
  }
  assert.equal(blocks[2].type, 'ul');
  assert.equal(blocks[3].type, 'table');
  if (blocks[3].type === 'table') {
    assert.equal(blocks[3].headers.length, 2);
    assert.equal(blocks[3].rows.length, 2);
  }
  assert.equal(blocks[4].type, 'paragraph');
  if (blocks[4].type === 'paragraph') {
    assert.deepEqual(blocks[4].spans, [{ type: 'text', value: '<script>alert(1)</script>' }]);
  }
});

test('extractFollowUpSuggestions strips completed and partial streaming directives cleanly', () => {
  const full =
    'HPP per cup adalah **Rp 7.450**.\n\n[[saran: Simulasi komisi 20% | Target margin 40% | Bulatkan harga jual | Extra diabaikan]]';
  const parsed = extractFollowUpSuggestions(full);
  assert.equal(parsed.visibleText, 'HPP per cup adalah **Rp 7.450**.');
  assert.deepEqual(parsed.suggestions, [
    'Simulasi komisi 20%',
    'Target margin 40%',
    'Bulatkan harga jual',
  ]);

  const partial = 'HPP per cup adalah **Rp 7.450**.\n[[saran: Simulasi kom';
  const parsedPartial = extractFollowUpSuggestions(partial);
  assert.equal(parsedPartial.visibleText, 'HPP per cup adalah **Rp 7.450**.');
  assert.deepEqual(parsedPartial.suggestions, []);

  const plain = 'Margin Anda sudah sehat di atas 30%.';
  assert.deepEqual(extractFollowUpSuggestions(plain), {
    visibleText: plain,
    suggestions: [],
  });
});
