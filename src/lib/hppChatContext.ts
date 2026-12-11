import {
  calculateRecipeHpp,
  calculateResellHpp,
  getMarginHealth,
} from './hppCalculator.ts';
import type { ProfitLossReport } from './profitAnalyzer.ts';
import { getUnitShortLabel } from './unitConverter.ts';
import type { Ingredient, Product, StoreProfile } from '../types/business.ts';

export interface HppChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  createdAtMs: number;
  matchedProductIds?: string[];
  error?: string;
}

export interface HppChatIngredientDto {
  name: string;
  category: string;
  purchasePrice: number;
  packageQty: number;
  purchaseUnit: string;
  baseUnit: string;
  costPerBaseUnit: number;
}

export interface HppChatRecipeLineDto {
  name: string;
  qty: number;
  unit: string;
  lineCost: number;
}

export interface HppChatProductDto {
  name: string;
  category: string;
  mode: 'RECIPE' | 'RESELL';
  unitLabel: string;
  isActive: boolean;
  hppPerUnit: number;
  sellingPrice: number;
  commissionPercent: number;
  profitPerUnit: number;
  marginPercent: number;
  markupPercent: number;
  marginStatus: string;
  batchYield?: number;
  wastePercent?: number;
  ingredientsTotal?: number;
  wasteCost?: number;
  packagingBatchTotal?: number;
  laborCost?: number;
  overheadCost?: number;
  recipeLines?: HppChatRecipeLineDto[];
  resellPurchasePrice?: number;
  resellPackQty?: number;
  resellShippingCost?: number;
  resellAdminCost?: number;
  resellDiscount?: number;
  packagingPerUnit?: number;
}

export interface HppChatContextPayload {
  isAuthenticated: boolean;
  businessName: string;
  defaultMarginPercent: number;
  ingredients: HppChatIngredientDto[];
  products: HppChatProductDto[];
  summary: {
    periodLabel: string;
    netSales: number;
    totalHpp: number;
    grossProfit: number;
    grossMarginPercent: number;
    totalExpenses: number;
    netProfit: number;
    netMarginPercent: number;
    bepRevenue: number | null;
    totalSalesCount: number;
  } | null;
}

const MAX_CONTEXT_ITEMS = 150;

export function buildHppChatContextPayload(params: {
  isAuthenticated: boolean;
  profile: Pick<StoreProfile, 'businessName' | 'defaultMarginPercent'>;
  ingredients: Ingredient[];
  products: Product[];
  report?: ProfitLossReport | null;
  periodLabel?: string;
}): HppChatContextPayload {
  const ingredients: HppChatIngredientDto[] = params.ingredients
    .slice(0, MAX_CONTEXT_ITEMS)
    .map((ing) => ({
      name: ing.name,
      category: ing.category,
      purchasePrice: ing.purchasePrice,
      packageQty: ing.packageQty,
      purchaseUnit: getUnitShortLabel(ing.purchaseUnit),
      baseUnit: getUnitShortLabel(ing.baseUnit),
      costPerBaseUnit: ing.costPerBaseUnit,
    }));

  const products: HppChatProductDto[] = params.products
    .slice(0, MAX_CONTEXT_ITEMS)
    .map((p) => {
      const marginStatus = getMarginHealth(p.marginPercent).shortLabel;
      const base: HppChatProductDto = {
        name: p.name,
        category: p.category,
        mode: p.mode,
        unitLabel: p.unitLabel,
        isActive: p.isActive,
        hppPerUnit: p.hppPerUnit,
        sellingPrice: p.sellingPrice,
        commissionPercent: p.commissionPercent,
        profitPerUnit: p.profitPerUnit,
        marginPercent: p.marginPercent,
        markupPercent: p.markupPercent,
        marginStatus,
      };

      if (p.mode === 'RECIPE') {
        const breakdown = calculateRecipeHpp({
          recipeItems: p.recipeItems,
          packagingCost: p.packagingCost,
          packagingPerBatch: p.packagingPerBatch,
          laborCost: p.laborCost,
          overheadCost: p.overheadCost,
          wastePercent: p.wastePercent,
          batchYield: p.batchYield,
        });
        return {
          ...base,
          batchYield: p.batchYield,
          wastePercent: p.wastePercent,
          ingredientsTotal: breakdown.ingredientsTotal,
          wasteCost: breakdown.wasteCost,
          packagingBatchTotal: breakdown.packagingBatchTotal,
          laborCost: breakdown.laborTotal,
          overheadCost: breakdown.overheadTotal,
          recipeLines: p.recipeItems.map((line) => ({
            name: line.ingredientName,
            qty: line.qty,
            unit: getUnitShortLabel(line.unit),
            lineCost: line.lineCost,
          })),
        };
      }

      const resell = calculateResellHpp({
        purchasePrice: p.resellPurchasePrice,
        packQty: p.resellPackQty,
        shippingCost: p.resellShippingCost,
        adminCost: p.resellAdminCost,
        discount: p.resellDiscount,
        packagingCost: p.packagingCost,
      });
      return {
        ...base,
        resellPurchasePrice: p.resellPurchasePrice,
        resellPackQty: p.resellPackQty,
        resellShippingCost: p.resellShippingCost,
        resellAdminCost: p.resellAdminCost,
        resellDiscount: p.resellDiscount,
        packagingPerUnit: resell.packagingPerUnit,
      };
    });

  const summary =
    params.isAuthenticated && params.report
      ? {
          periodLabel: params.periodLabel ?? params.report.periodLabel,
          netSales: params.report.netSales,
          totalHpp: params.report.totalHpp,
          grossProfit: params.report.grossProfit,
          grossMarginPercent: params.report.grossMarginPercent,
          totalExpenses: params.report.totalExpenses,
          netProfit: params.report.netProfit,
          netMarginPercent: params.report.netMarginPercent,
          bepRevenue: params.report.bepRevenue,
          totalSalesCount: params.report.totalSalesCount,
        }
      : null;

  return {
    isAuthenticated: params.isAuthenticated,
    businessName: params.profile.businessName || 'Usaha Saya',
    defaultMarginPercent: params.profile.defaultMarginPercent,
    ingredients,
    products,
    summary,
  };
}

function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STOP_WORDS = new Set([
  'cek',
  'hpp',
  'berapa',
  'harga',
  'jual',
  'modal',
  'laba',
  'untung',
  'margin',
  'markup',
  'produk',
  'menu',
  'yang',
  'dan',
  'atau',
  'dari',
  'untuk',
  'kalau',
  'jika',
  'dengan',
  'saya',
  'per',
  'unit',
  'cup',
  'pcs',
  'porsi',
  'pack',
  'box',
]);

/**
 * Deterministically detects saved catalog products mentioned in a user query
 * so verified Firestore HPP snapshot cards can be paired with the chat reply.
 */
export function findMentionedProducts(
  query: string,
  products: Product[],
  maxResults = 3
): Product[] {
  const normQuery = normalizeSearchText(query);
  if (!normQuery || products.length === 0) return [];

  const queryTokens = new Set(
    normQuery.split(' ').filter((token) => token.length >= 3 && !STOP_WORDS.has(token))
  );

  const scored: { product: Product; score: number }[] = [];

  for (const product of products) {
    const normName = normalizeSearchText(product.name);
    if (!normName) continue;

    let score = 0;
    if (normName.length >= 2 && normQuery.includes(normName)) {
      score += 100 + normName.length;
    } else if (queryTokens.size > 0) {
      const nameTokens = normName
        .split(' ')
        .filter((token) => token.length >= 3 && !STOP_WORDS.has(token));
      let matched = 0;
      for (const token of nameTokens) {
        if (queryTokens.has(token)) {
          matched += 1;
        }
      }
      if (matched > 0) {
        const coverage = matched / Math.max(1, nameTokens.length);
        if (matched >= 2 || coverage >= 0.5) {
          score += Math.round(coverage * 60) + matched * 10;
        }
      }
    }

    if (product.sku) {
      const normSku = normalizeSearchText(product.sku);
      if (normSku.length >= 2 && normQuery.includes(normSku)) {
        score += 90;
      }
    }

    if (score > 0) {
      scored.push({ product, score });
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxResults)
    .map((entry) => entry.product);
}

export interface QuickPromptItem {
  label: string;
  prompt: string;
}

export function buildQuickPrompts(params: {
  isAuthenticated: boolean;
  products: Product[];
  ingredients: Ingredient[];
}): QuickPromptItem[] {
  const { products, ingredients } = params;
  if (products.length > 0) {
    const primary = products[0];
    const lowest = [...products].sort((a, b) => a.marginPercent - b.marginPercent)[0];
    const items: QuickPromptItem[] = [
      {
        label: `Cek HPP ${primary.name}`,
        prompt: `Cek rincian HPP, laba bersih per ${primary.unitLabel}, dan kesehatan margin untuk ${primary.name}.`,
      },
      {
        label: 'Cari margin paling tipis',
        prompt: 'Produk mana di katalog saya yang marginnya paling tipis dan berapa saran harga jual agar minimal 30%?',
      },
      {
        label: `Simulasi komisi 20% (${lowest.name})`,
        prompt: `Kalau ${lowest.name} dijual di aplikasi online dengan komisi 20%, berapa harga jual agar margin tetap aman 30%?`,
      },
      {
        label: 'Ringkas HPP semua produk',
        prompt: 'Buatkan tabel ringkas HPP, harga jual, laba/unit, dan status margin seluruh produk saya.',
      },
    ];
    return items;
  }

  if (ingredients.length > 0) {
    const sampleIng = ingredients
      .slice(0, 3)
      .map((i) => i.name)
      .join(', ');
    return [
      {
        label: 'Cek daftar harga bahan baku',
        prompt: 'Rangkum harga per satuan dasar dari seluruh bahan baku yang sudah saya simpan.',
      },
      {
        label: 'Simulasi resep dari bahan saya',
        prompt: `Bantu saya simulasi HPP resep baru memakai bahan ${sampleIng} dengan target margin 35%.`,
      },
      {
        label: 'Hitung HPP produk beli-jual',
        prompt: 'Hitung HPP reseller: beli 1 lusin Rp 360.000, ongkir Rp 24.000, kemasan Rp 2.000/pcs, target margin 30%.',
      },
      {
        label: 'Simulasi harga komisi 20%',
        prompt: 'Jika HPP produk Rp 12.000 dan ingin margin bersih 30% setelah potongan komisi aplikasi 20%, berapa harga jualnya?',
      },
    ];
  }

  return [
    {
      label: 'Hitung HPP es kopi susu',
      prompt:
        'Hitung HPP es kopi susu 1 cup: kopi 18g (Rp 180.000/kg), susu UHT 150ml (Rp 19.000/L), gula aren 25ml (Rp 28.000/L), cup + es Rp 1.500. Rekomendasikan harga jual untuk margin 45%.',
    },
    {
      label: 'Cek HPP reseller 1 lusin',
      prompt:
        'Hitung HPP beli-jual: beli 1 lusin kaus Rp 480.000, diskon Rp 20.000, ongkir Rp 26.000, kemasan Rp 2.500/pcs. Berapa harga jual agar margin 35%?',
    },
    {
      label: 'Simulasi komisi aplikasi 20%',
      prompt:
        'HPP ayam geprek saya Rp 11.500/porsi. Berapa harga jual di GoFood/ShopeeFood kalau komisi 20% dan saya mau margin bersih 30%?',
    },
    {
      label: 'Beda margin & markup',
      prompt:
        'Jelaskan singkat perbedaan margin dan markup beserta contoh angka Rupiah agar tidak salah pasang harga jual.',
    },
  ];
}

export type InlineSpan =
  | { type: 'text'; value: string }
  | { type: 'bold'; value: string }
  | { type: 'italic'; value: string }
  | { type: 'code'; value: string };

export type ChatBlock =
  | { type: 'heading'; level: number; spans: InlineSpan[] }
  | { type: 'paragraph'; spans: InlineSpan[] }
  | { type: 'ul'; items: InlineSpan[][] }
  | { type: 'ol'; items: InlineSpan[][] }
  | { type: 'table'; headers: InlineSpan[][]; rows: InlineSpan[][][] }
  | { type: 'rule' };

export function parseInlineSpans(input: string): InlineSpan[] {
  const spans: InlineSpan[] = [];
  const pattern = /(\*\*[^*\n]+\*\*|`[^`\n]+`|\*(?!\s)[^*\n]+?(?<!\s)\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(input)) !== null) {
    if (match.index > lastIndex) {
      spans.push({ type: 'text', value: input.slice(lastIndex, match.index) });
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      spans.push({ type: 'bold', value: token.slice(2, -2) });
    } else if (token.startsWith('`') && token.endsWith('`')) {
      spans.push({ type: 'code', value: token.slice(1, -1) });
    } else if (token.startsWith('*') && token.endsWith('*')) {
      spans.push({ type: 'italic', value: token.slice(1, -1) });
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < input.length) {
    spans.push({ type: 'text', value: input.slice(lastIndex) });
  }
  return spans;
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|') || !trimmed.includes('-')) return false;
  return /^\|?[\s:|-]+\|?$/.test(trimmed);
}

/**
 * Safe lightweight markdown parser producing pure AST nodes for React rendering.
 * Never evaluates or emits raw HTML strings.
 */
export function parseChatBlocks(markdown: string): ChatBlock[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: ChatBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (/^---+$|^\*\*\*+$/.test(trimmed)) {
      blocks.push({ type: 'rule' });
      i += 1;
      continue;
    }

    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        spans: parseInlineSpans(headingMatch[2]),
      });
      i += 1;
      continue;
    }

    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(trimmed).map(parseInlineSpans);
      const rows: InlineSpan[][][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim().includes('|') && !isTableSeparator(lines[i])) {
        rows.push(splitTableRow(lines[i]).map(parseInlineSpans));
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      const items: InlineSpan[][] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(parseInlineSpans(lines[i].trim().replace(/^[-*•]\s+/, '')));
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: InlineSpan[][] = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(parseInlineSpans(lines[i].trim().replace(/^\d+[.)]\s+/, '')));
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    const paragraphLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^#{1,4}\s+/.test(lines[i].trim()) &&
      !/^[-*•]\s+/.test(lines[i].trim()) &&
      !/^\d+[.)]\s+/.test(lines[i].trim()) &&
      !/^---+$|^\*\*\*+$/.test(lines[i].trim()) &&
      !(
        lines[i].trim().includes('|') &&
        i + 1 < lines.length &&
        isTableSeparator(lines[i + 1])
      )
    ) {
      paragraphLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push({ type: 'paragraph', spans: parseInlineSpans(paragraphLines.join(' ')) });
  }

  return blocks;
}

export interface ParsedBotReply {
  visibleText: string;
  suggestions: string[];
}

/**
 * Extracts trailing [[saran: chip 1 | chip 2 | chip 3]] follow-up directives from a
 * bot reply and hides incomplete directive fragments while SSE chunks are streaming.
 */
export function extractFollowUpSuggestions(rawText: string): ParsedBotReply {
  if (!rawText) return { visibleText: '', suggestions: [] };

  const suggestions: string[] = [];
  const completeRegex = /\[\[saran:\s*([\s\S]*?)\]\]/gi;
  let cleaned = rawText.replace(completeRegex, (_match, inner: string) => {
    const parts = inner
      .split('|')
      .map((part) => part.replace(/^["'•\-\s]+|["'\s]+$/g, '').trim())
      .filter((part) => part.length >= 2 && part.length <= 60);
    for (const part of parts) {
      if (suggestions.length < 3 && !suggestions.includes(part)) {
        suggestions.push(part);
      }
    }
    return '';
  });

  // Hide any partial unclosed marker at the tail while text is still streaming
  const partialIdx = cleaned.search(/\[\[(?:s(?:a(?:r(?:a(?:n(?::[\s\S]*)?)?)?)?)?)?$/i);
  if (partialIdx !== -1) {
    cleaned = cleaned.slice(0, partialIdx);
  }

  return {
    visibleText: cleaned.trimEnd(),
    suggestions,
  };
}

const chatTimeFormatter = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit',
  minute: '2-digit',
});

export function formatChatTime(epochMs: number): string {
  if (!Number.isFinite(epochMs)) return '';
  return chatTimeFormatter.format(new Date(epochMs));
}
