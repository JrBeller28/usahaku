export type ThemeMode = 'SYSTEM' | 'LIGHT' | 'DARK';

export type PeriodFilter = 'TODAY' | 'WEEK' | 'MONTH' | 'YEAR' | 'ALL';

export type NavTab = 'DASHBOARD' | 'PRODUCTS' | 'TRANSACTIONS' | 'REPORTS';

export type PurchaseUnit =
  | 'KG'
  | 'GRAM'
  | 'LITER'
  | 'ML'
  | 'PCS'
  | 'LUSIN'
  | 'PACK'
  | 'BOX';

export type BaseUnit = 'GRAM' | 'ML' | 'PCS' | 'PACK' | 'BOX';

export type ProductMode = 'RECIPE' | 'RESELL';

export type PaymentMethod = 'TUNAI' | 'QRIS' | 'TRANSFER' | 'EWALLET';

export type ExpenseCategory =
  | 'SEWA'
  | 'UTILITAS'
  | 'GAJI'
  | 'PEMASARAN'
  | 'KEMASAN'
  | 'TRANSPORTASI'
  | 'LAINNYA';

export type MarginHealthLevel = 'SEHAT' | 'CUKUP' | 'TIPIS';

export const LIMITS = {
  MAX_NAME_LEN: 80,
  MAX_CATEGORY_LEN: 40,
  MAX_SUPPLIER_LEN: 80,
  MAX_SKU_LEN: 32,
  MAX_UNIT_LABEL_LEN: 24,
  MAX_DESCRIPTION_LEN: 120,
  MAX_NOTE_LEN: 300,
  MAX_ARRAY_ITEMS: 50,
  MAX_PERCENT: 95,
  MAX_PRICE: 10_000_000_000,
  MAX_COST: 1_000_000_000,
  MAX_TOTAL: 100_000_000_000,
  MAX_QTY: 100_000_000,
  MAX_BATCH_YIELD: 1_000_000,
  MIN_EPOCH_MS: 946_684_800_000,
  MAX_EPOCH_MS: 4_102_444_800_000,
  QUERY_LIMIT: 300,
} as const;

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  TUNAI: 'Tunai',
  QRIS: 'QRIS',
  TRANSFER: 'Transfer Bank',
  EWALLET: 'E-Wallet',
};

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  SEWA: 'Sewa Tempat',
  UTILITAS: 'Listrik & Air',
  GAJI: 'Gaji Karyawan',
  PEMASARAN: 'Pemasaran',
  KEMASAN: 'Kemasan Umum',
  TRANSPORTASI: 'Transportasi',
  LAINNYA: 'Lainnya',
};

export const EXPENSE_CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  SEWA: '#2563EB',
  UTILITAS: '#0284C7',
  GAJI: '#0E8A5F',
  PEMASARAN: '#D97706',
  KEMASAN: '#4F46E5',
  TRANSPORTASI: '#0D9488',
  LAINNYA: '#64748B',
};

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'SEWA',
  'UTILITAS',
  'GAJI',
  'PEMASARAN',
  'KEMASAN',
  'TRANSPORTASI',
  'LAINNYA',
];

export const PAYMENT_METHODS: PaymentMethod[] = ['TUNAI', 'QRIS', 'TRANSFER', 'EWALLET'];

export const PURCHASE_UNITS: PurchaseUnit[] = [
  'KG',
  'GRAM',
  'LITER',
  'ML',
  'PCS',
  'LUSIN',
  'PACK',
  'BOX',
];

export interface StoreProfile {
  ownerId: string;
  businessName: string;
  defaultMarginPercent: number;
  themeMode: ThemeMode;
  createdAtMs: number | null;
  updatedAtMs: number | null;
  exists: boolean;
}

export interface Ingredient {
  id: string;
  ownerId: string;
  name: string;
  category: string;
  supplier: string;
  purchasePrice: number;
  packageQty: number;
  purchaseUnit: PurchaseUnit;
  baseUnit: BaseUnit;
  costPerBaseUnit: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface RecipeItem {
  ingredientId: string;
  ingredientName: string;
  qty: number;
  unit: PurchaseUnit;
  lineCost: number;
}

export interface Product {
  id: string;
  ownerId: string;
  name: string;
  category: string;
  sku: string;
  mode: ProductMode;
  unitLabel: string;
  isActive: boolean;
  recipeItems: RecipeItem[];
  packagingCost: number;
  packagingPerBatch: boolean;
  laborCost: number;
  overheadCost: number;
  wastePercent: number;
  batchYield: number;
  resellPurchasePrice: number;
  resellPackQty: number;
  resellShippingCost: number;
  resellAdminCost: number;
  resellDiscount: number;
  hppPerUnit: number;
  sellingPrice: number;
  commissionPercent: number;
  profitPerUnit: number;
  marginPercent: number;
  markupPercent: number;
  notes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SaleItem {
  productId: string;
  productName: string;
  unitLabel: string;
  qty: number;
  unitPrice: number;
  unitHppSnapshot: number;
  lineSubtotal: number;
  lineHppTotal: number;
  lineProfit: number;
}

export interface SaleTransaction {
  id: string;
  ownerId: string;
  transactionDate: number;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  totalAmount: number;
  totalHpp: number;
  grossProfit: number;
  paymentMethod: PaymentMethod;
  notes: string;
  status: 'COMPLETED';
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ExpenseTransaction {
  id: string;
  ownerId: string;
  transactionDate: number;
  category: ExpenseCategory;
  description: string;
  amount: number;
  paymentMethod: PaymentMethod;
  notes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface IngredientInput {
  name: string;
  category: string;
  supplier: string;
  purchasePrice: number;
  packageQty: number;
  purchaseUnit: PurchaseUnit;
}

export interface ProductInput {
  name: string;
  category: string;
  sku: string;
  mode: ProductMode;
  unitLabel: string;
  isActive: boolean;
  recipeItems: RecipeItem[];
  packagingCost: number;
  packagingPerBatch: boolean;
  laborCost: number;
  overheadCost: number;
  wastePercent: number;
  batchYield: number;
  resellPurchasePrice: number;
  resellPackQty: number;
  resellShippingCost: number;
  resellAdminCost: number;
  resellDiscount: number;
  hppPerUnit: number;
  sellingPrice: number;
  commissionPercent: number;
  profitPerUnit: number;
  marginPercent: number;
  markupPercent: number;
  notes: string;
}

export interface SaleInput {
  transactionDate: number;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  totalAmount: number;
  totalHpp: number;
  grossProfit: number;
  paymentMethod: PaymentMethod;
  notes: string;
}

export interface ExpenseInput {
  transactionDate: number;
  category: ExpenseCategory;
  description: string;
  amount: number;
  paymentMethod: PaymentMethod;
  notes: string;
}

export interface ExportSheetSelection {
  summary: boolean;
  products: boolean;
  ingredients: boolean;
  sales: boolean;
  expenses: boolean;
}
