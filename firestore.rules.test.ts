/**
 * Security Rules Verification Suite (Dirty Dozen Specification)
 * Intended for execution with Firebase Rules Unit Testing + Firestore Emulator when available.
 */

export interface AdversarialCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: AdversarialCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read on user product',
    operation: 'get',
    path: '/users/uid_a/products/prod_1',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email token creating ingredient',
    operation: 'create',
    path: '/users/uid_a/ingredients/ing_1',
    auth: { uid: 'uid_a', email_verified: false },
    payload: {
      ownerId: 'uid_a',
      name: 'Gula Pasir',
      category: 'Bahan Pokok',
      supplier: '',
      purchasePrice: 18000,
      packageQty: 1,
      purchaseUnit: 'KG',
      baseUnit: 'GRAM',
      costPerBaseUnit: 18,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-tenant list on sales collection',
    operation: 'list',
    path: '/users/uid_a/sales',
    auth: { uid: 'uid_b', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Identity spoofing ownerId on expense create',
    operation: 'create',
    path: '/users/uid_a/expenses/exp_1',
    auth: { uid: 'uid_a', email_verified: true },
    payload: {
      ownerId: 'uid_b',
      transactionDate: 1735689600000,
      category: 'UTILITAS',
      description: 'Listrik',
      amount: 150000,
      paymentMethod: 'QRIS',
      notes: '',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow/ghost field injection on store profile',
    operation: 'create',
    path: '/users/uid_a/profile/store',
    auth: { uid: 'uid_a', email_verified: true },
    payload: {
      ownerId: 'uid_a',
      businessName: 'Kedai Maju',
      defaultMarginPercent: 30,
      themeMode: 'LIGHT',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Path ID poisoning exceeding 128 chars',
    operation: 'create',
    path: `/users/uid_a/ingredients/${'a'.repeat(200)}`,
    auth: { uid: 'uid_a', email_verified: true },
    payload: { ownerId: 'uid_a', name: 'Tepung' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Immutable createdAt tampering on ingredient update',
    operation: 'update',
    path: '/users/uid_a/ingredients/ing_1',
    auth: { uid: 'uid_a', email_verified: true },
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Client-forged updatedAt timestamp on create',
    operation: 'create',
    path: '/users/uid_a/expenses/exp_2',
    auth: { uid: 'uid_a', email_verified: true },
    payload: {
      ownerId: 'uid_a',
      transactionDate: 1735689600000,
      category: 'SEWA',
      description: 'Sewa Ruko',
      amount: 2000000,
      paymentMethod: 'TRANSFER',
      notes: '',
      createdAt: '2024-01-01T00:00:00Z',
      updatedAt: '2024-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Negative purchasePrice value poisoning',
    operation: 'update',
    path: '/users/uid_a/ingredients/ing_1',
    auth: { uid: 'uid_a', email_verified: true },
    payload: { purchasePrice: -5000 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Sale discount exceeding subtotal',
    operation: 'create',
    path: '/users/uid_a/sales/sale_1',
    auth: { uid: 'uid_a', email_verified: true },
    payload: {
      ownerId: 'uid_a',
      transactionDate: 1735689600000,
      items: [
        {
          productId: 'prod_1',
          productName: 'Es Kopi',
          unitLabel: 'cup',
          qty: 1,
          unitPrice: 20000,
          unitHppSnapshot: 8000,
          lineSubtotal: 20000,
          lineHppTotal: 8000,
          lineProfit: 12000,
        },
      ],
      subtotal: 20000,
      discount: 50000,
      totalAmount: 0,
      totalHpp: 8000,
      grossProfit: -8000,
      paymentMethod: 'TUNAI',
      notes: '',
      status: 'COMPLETED',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Oversized notes string and recipeItems exhaustion',
    operation: 'create',
    path: '/users/uid_a/products/prod_overflow',
    auth: { uid: 'uid_a', email_verified: true },
    payload: {
      ownerId: 'uid_a',
      name: 'Produk Overflow',
      notes: 'x'.repeat(5000),
      recipeItems: Array.from({ length: 51 }, (_, i) => ({
        ingredientId: `ing_${i}`,
        ingredientName: 'Gula',
        qty: 1,
        unit: 'GRAM',
        lineCost: 18,
      })),
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Mutating terminal COMPLETED sale snapshot',
    operation: 'update',
    path: '/users/uid_a/sales/sale_1',
    auth: { uid: 'uid_a', email_verified: true },
    payload: { totalHpp: 0, grossProfit: 20000 },
    expected: 'PERMISSION_DENIED',
  },
];
