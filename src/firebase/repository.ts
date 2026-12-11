import {
  collection,
  deleteDoc,
  doc,
  type DocumentData,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  type Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  computeCostPerBaseUnit,
  roundPrecision,
} from '../lib/unitConverter.ts';
import { recalculateRecipeProductForIngredient } from '../lib/hppCalculator.ts';
import {
  EXPENSE_CATEGORIES,
  LIMITS,
  PAYMENT_METHODS,
  PURCHASE_UNITS,
  type ExpenseInput,
  type ExpenseTransaction,
  type Ingredient,
  type IngredientInput,
  type Product,
  type ProductInput,
  type RecipeItem,
  type SaleInput,
  type SaleItem,
  type SaleTransaction,
  type StoreProfile,
  type ThemeMode,
} from '../types/business.ts';
import { db } from './config.ts';
import { handleFirestoreError, OperationType } from './errors.ts';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (val && typeof val === 'object' && 'seconds' in val) {
    const sec = Number((val as { seconds: unknown }).seconds);
    if (Number.isFinite(sec)) return sec * 1000;
  }
  return Date.now();
}

function clampStr(value: string, maxLen: number): string {
  return String(value ?? '').trim().slice(0, maxLen);
}

function clampNum(value: number, min: number, max: number, decimals = 2): number {
  const safe = Number.isFinite(value) ? value : min;
  return roundPrecision(Math.min(max, Math.max(min, safe)), decimals);
}

export function subscribeStoreProfile(
  uid: string,
  onData: (profile: StoreProfile) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/profile/store`;
  const ref = doc(db, 'users', uid, 'profile', 'store');
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData({
          ownerId: uid,
          businessName: 'Usaha Saya',
          defaultMarginPercent: 30,
          themeMode: 'LIGHT',
          createdAtMs: null,
          updatedAtMs: null,
          exists: false,
        });
        return;
      }
      const d = snap.data() as DocumentData;
      const mode: ThemeMode =
        d.themeMode === 'DARK' || d.themeMode === 'SYSTEM' ? d.themeMode : 'LIGHT';
      onData({
        ownerId: String(d.ownerId ?? uid),
        businessName: String(d.businessName ?? 'Usaha Saya'),
        defaultMarginPercent: Number(d.defaultMarginPercent ?? 30),
        themeMode: mode,
        createdAtMs: d.createdAt ? toMillis(d.createdAt) : null,
        updatedAtMs: d.updatedAt ? toMillis(d.updatedAt) : null,
        exists: true,
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeIngredients(
  uid: string,
  onData: (items: Ingredient[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/ingredients`;
  const q = query(
    collection(db, 'users', uid, 'ingredients'),
    where('ownerId', '==', uid),
    limit(LIMITS.QUERY_LIMIT)
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows: Ingredient[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId ?? uid),
          name: String(d.name ?? ''),
          category: String(d.category ?? ''),
          supplier: String(d.supplier ?? ''),
          purchasePrice: Number(d.purchasePrice ?? 0),
          packageQty: Number(d.packageQty ?? 1),
          purchaseUnit: d.purchaseUnit ?? 'GRAM',
          baseUnit: d.baseUnit ?? 'GRAM',
          costPerBaseUnit: Number(d.costPerBaseUnit ?? 0),
          createdAtMs: toMillis(d.createdAt),
          updatedAtMs: toMillis(d.updatedAt),
        };
      });
      rows.sort((a, b) => a.name.localeCompare(b.name, 'id'));
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeProducts(
  uid: string,
  onData: (items: Product[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/products`;
  const q = query(
    collection(db, 'users', uid, 'products'),
    where('ownerId', '==', uid),
    limit(LIMITS.QUERY_LIMIT)
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows: Product[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId ?? uid),
          name: String(d.name ?? ''),
          category: String(d.category ?? ''),
          sku: String(d.sku ?? ''),
          mode: d.mode === 'RESELL' ? 'RESELL' : 'RECIPE',
          unitLabel: String(d.unitLabel ?? 'pcs'),
          isActive: d.isActive !== false,
          recipeItems: Array.isArray(d.recipeItems) ? (d.recipeItems as RecipeItem[]) : [],
          packagingCost: Number(d.packagingCost ?? 0),
          packagingPerBatch: Boolean(d.packagingPerBatch),
          laborCost: Number(d.laborCost ?? 0),
          overheadCost: Number(d.overheadCost ?? 0),
          wastePercent: Number(d.wastePercent ?? 0),
          batchYield: Number(d.batchYield ?? 1),
          resellPurchasePrice: Number(d.resellPurchasePrice ?? 0),
          resellPackQty: Number(d.resellPackQty ?? 1),
          resellShippingCost: Number(d.resellShippingCost ?? 0),
          resellAdminCost: Number(d.resellAdminCost ?? 0),
          resellDiscount: Number(d.resellDiscount ?? 0),
          hppPerUnit: Number(d.hppPerUnit ?? 0),
          sellingPrice: Number(d.sellingPrice ?? 0),
          commissionPercent: Number(d.commissionPercent ?? 0),
          profitPerUnit: Number(d.profitPerUnit ?? 0),
          marginPercent: Number(d.marginPercent ?? 0),
          markupPercent: Number(d.markupPercent ?? 0),
          notes: String(d.notes ?? ''),
          createdAtMs: toMillis(d.createdAt),
          updatedAtMs: toMillis(d.updatedAt),
        };
      });
      rows.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeSales(
  uid: string,
  onData: (items: SaleTransaction[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/sales`;
  const q = query(
    collection(db, 'users', uid, 'sales'),
    where('ownerId', '==', uid),
    limit(LIMITS.QUERY_LIMIT)
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows: SaleTransaction[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId ?? uid),
          transactionDate: Number(d.transactionDate ?? Date.now()),
          items: Array.isArray(d.items) ? (d.items as SaleItem[]) : [],
          subtotal: Number(d.subtotal ?? 0),
          discount: Number(d.discount ?? 0),
          totalAmount: Number(d.totalAmount ?? 0),
          totalHpp: Number(d.totalHpp ?? 0),
          grossProfit: Number(d.grossProfit ?? 0),
          paymentMethod: d.paymentMethod ?? 'TUNAI',
          notes: String(d.notes ?? ''),
          status: 'COMPLETED',
          createdAtMs: toMillis(d.createdAt),
          updatedAtMs: toMillis(d.updatedAt),
        };
      });
      rows.sort((a, b) => b.transactionDate - a.transactionDate || b.createdAtMs - a.createdAtMs);
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeExpenses(
  uid: string,
  onData: (items: ExpenseTransaction[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/expenses`;
  const q = query(
    collection(db, 'users', uid, 'expenses'),
    where('ownerId', '==', uid),
    limit(LIMITS.QUERY_LIMIT)
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows: ExpenseTransaction[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: String(d.ownerId ?? uid),
          transactionDate: Number(d.transactionDate ?? Date.now()),
          category: d.category ?? 'LAINNYA',
          description: String(d.description ?? ''),
          amount: Number(d.amount ?? 0),
          paymentMethod: d.paymentMethod ?? 'TUNAI',
          notes: String(d.notes ?? ''),
          createdAtMs: toMillis(d.createdAt),
          updatedAtMs: toMillis(d.updatedAt),
        };
      });
      rows.sort((a, b) => b.transactionDate - a.transactionDate || b.createdAtMs - a.createdAtMs);
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export async function saveStoreProfile(
  uid: string,
  exists: boolean,
  data: { businessName: string; defaultMarginPercent: number; themeMode: ThemeMode }
): Promise<void> {
  const path = `users/${uid}/profile/store`;
  const ref = doc(db, 'users', uid, 'profile', 'store');
  const businessName = clampStr(data.businessName, LIMITS.MAX_NAME_LEN) || 'Usaha Saya';
  const defaultMarginPercent = clampNum(data.defaultMarginPercent, 0, LIMITS.MAX_PERCENT, 1);
  const themeMode: ThemeMode =
    data.themeMode === 'DARK' || data.themeMode === 'SYSTEM' ? data.themeMode : 'LIGHT';

  try {
    if (!exists) {
      await setDoc(ref, {
        ownerId: uid,
        businessName,
        defaultMarginPercent,
        themeMode,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        businessName,
        defaultMarginPercent,
        themeMode,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, exists ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function saveIngredientWithProductRecalc(
  uid: string,
  input: IngredientInput,
  existingProducts: Product[],
  editingId?: string
): Promise<{ ingredientId: string; updatedProductsCount: number }> {
  const name = clampStr(input.name, LIMITS.MAX_NAME_LEN);
  if (!name) throw new Error('Nama bahan baku wajib diisi.');
  if (!PURCHASE_UNITS.includes(input.purchaseUnit)) {
    throw new Error('Satuan pembelian tidak valid.');
  }
  const purchasePrice = clampNum(input.purchasePrice, 0.01, LIMITS.MAX_PRICE, 2);
  const packageQty = clampNum(input.packageQty, 0.0001, LIMITS.MAX_QTY, 4);
  const { baseUnit, costPerBaseUnit } = computeCostPerBaseUnit(
    purchasePrice,
    packageQty,
    input.purchaseUnit
  );

  const category = clampStr(input.category, LIMITS.MAX_CATEGORY_LEN);
  const supplier = clampStr(input.supplier, LIMITS.MAX_SUPPLIER_LEN);

  if (!editingId) {
    const ref = doc(collection(db, 'users', uid, 'ingredients'));
    const path = `users/${uid}/ingredients/${ref.id}`;
    try {
      await setDoc(ref, {
        ownerId: uid,
        name,
        category,
        supplier,
        purchasePrice,
        packageQty,
        purchaseUnit: input.purchaseUnit,
        baseUnit,
        costPerBaseUnit: clampNum(costPerBaseUnit, 0, LIMITS.MAX_PRICE, 6),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { ingredientId: ref.id, updatedProductsCount: 0 };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const ref = doc(db, 'users', uid, 'ingredients', editingId);
  const path = `users/${uid}/ingredients/${editingId}`;
  const patches = existingProducts
    .map((p) =>
      recalculateRecipeProductForIngredient(p, {
        id: editingId,
        name,
        baseUnit,
        costPerBaseUnit,
      })
    )
    .filter((patch): patch is NonNullable<typeof patch> => patch !== null);

  try {
    const batch = writeBatch(db);
    batch.update(ref, {
      name,
      category,
      supplier,
      purchasePrice,
      packageQty,
      purchaseUnit: input.purchaseUnit,
      baseUnit,
      costPerBaseUnit: clampNum(costPerBaseUnit, 0, LIMITS.MAX_PRICE, 6),
      updatedAt: serverTimestamp(),
    });

    for (const patch of patches.slice(0, 450)) {
      const prodRef = doc(db, 'users', uid, 'products', patch.productId);
      batch.update(prodRef, {
        recipeItems: patch.recipeItems.slice(0, LIMITS.MAX_ARRAY_ITEMS).map(sanitizeRecipeItem),
        hppPerUnit: clampNum(patch.hppPerUnit, 0, LIMITS.MAX_PRICE, 2),
        profitPerUnit: clampNum(patch.profitPerUnit, -LIMITS.MAX_PRICE, LIMITS.MAX_PRICE, 2),
        marginPercent: clampNum(patch.marginPercent, -10_000, 100, 2),
        markupPercent: clampNum(patch.markupPercent, -100, 1_000_000, 2),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return { ingredientId: editingId, updatedProductsCount: patches.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteIngredient(uid: string, ingredientId: string): Promise<void> {
  const path = `users/${uid}/ingredients/${ingredientId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'ingredients', ingredientId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function sanitizeRecipeItem(item: RecipeItem): RecipeItem {
  return {
    ingredientId: clampStr(item.ingredientId, 128),
    ingredientName: clampStr(item.ingredientName, LIMITS.MAX_NAME_LEN) || 'Bahan',
    qty: clampNum(item.qty, 0.0001, LIMITS.MAX_QTY, 4),
    unit: PURCHASE_UNITS.includes(item.unit) ? item.unit : 'GRAM',
    lineCost: clampNum(item.lineCost, 0, LIMITS.MAX_PRICE, 2),
  };
}

export async function saveProduct(
  uid: string,
  input: ProductInput,
  editingId?: string
): Promise<string> {
  const name = clampStr(input.name, LIMITS.MAX_NAME_LEN);
  if (!name) throw new Error('Nama produk wajib diisi.');

  const fields = {
    name,
    category: clampStr(input.category, LIMITS.MAX_CATEGORY_LEN),
    sku: clampStr(input.sku, LIMITS.MAX_SKU_LEN),
    mode: input.mode === 'RESELL' ? 'RESELL' : 'RECIPE',
    unitLabel: clampStr(input.unitLabel, LIMITS.MAX_UNIT_LABEL_LEN) || 'pcs',
    isActive: Boolean(input.isActive),
    recipeItems:
      input.mode === 'RECIPE'
        ? input.recipeItems.slice(0, LIMITS.MAX_ARRAY_ITEMS).map(sanitizeRecipeItem)
        : [],
    packagingCost: clampNum(input.packagingCost, 0, LIMITS.MAX_COST, 2),
    packagingPerBatch: Boolean(input.packagingPerBatch),
    laborCost: clampNum(input.laborCost, 0, LIMITS.MAX_COST, 2),
    overheadCost: clampNum(input.overheadCost, 0, LIMITS.MAX_COST, 2),
    wastePercent: clampNum(input.wastePercent, 0, LIMITS.MAX_PERCENT, 2),
    batchYield: clampNum(input.batchYield, 0.0001, LIMITS.MAX_BATCH_YIELD, 4),
    resellPurchasePrice: clampNum(input.resellPurchasePrice, 0, LIMITS.MAX_PRICE, 2),
    resellPackQty: clampNum(input.resellPackQty, 0.0001, LIMITS.MAX_BATCH_YIELD, 4),
    resellShippingCost: clampNum(input.resellShippingCost, 0, LIMITS.MAX_COST, 2),
    resellAdminCost: clampNum(input.resellAdminCost, 0, LIMITS.MAX_COST, 2),
    resellDiscount: clampNum(input.resellDiscount, 0, LIMITS.MAX_PRICE, 2),
    hppPerUnit: clampNum(input.hppPerUnit, 0, LIMITS.MAX_PRICE, 2),
    sellingPrice: clampNum(input.sellingPrice, 0, LIMITS.MAX_PRICE, 2),
    commissionPercent: clampNum(input.commissionPercent, 0, LIMITS.MAX_PERCENT, 2),
    profitPerUnit: clampNum(input.profitPerUnit, -LIMITS.MAX_PRICE, LIMITS.MAX_PRICE, 2),
    marginPercent: clampNum(input.marginPercent, -10_000, 100, 2),
    markupPercent: clampNum(input.markupPercent, -100, 1_000_000, 2),
    notes: clampStr(input.notes, LIMITS.MAX_NOTE_LEN),
  };

  if (!editingId) {
    const ref = doc(collection(db, 'users', uid, 'products'));
    const path = `users/${uid}/products/${ref.id}`;
    try {
      await setDoc(ref, {
        ownerId: uid,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return ref.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const ref = doc(db, 'users', uid, 'products', editingId);
  const path = `users/${uid}/products/${editingId}`;
  try {
    await updateDoc(ref, {
      ...fields,
      updatedAt: serverTimestamp(),
    });
    return editingId;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleProductActive(
  uid: string,
  productId: string,
  isActive: boolean
): Promise<void> {
  const path = `users/${uid}/products/${productId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'products', productId), {
      isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProduct(uid: string, productId: string): Promise<void> {
  const path = `users/${uid}/products/${productId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createSale(uid: string, input: SaleInput): Promise<string> {
  if (input.items.length === 0) {
    throw new Error('Pilih minimal satu produk untuk mencatat penjualan.');
  }
  const items: SaleItem[] = input.items.slice(0, LIMITS.MAX_ARRAY_ITEMS).map((item) => {
    const qty = clampNum(item.qty, 1, LIMITS.MAX_BATCH_YIELD, 4);
    const unitPrice = clampNum(item.unitPrice, 0, LIMITS.MAX_PRICE, 2);
    const unitHppSnapshot = clampNum(item.unitHppSnapshot, 0, LIMITS.MAX_PRICE, 2);
    const lineSubtotal = roundPrecision(qty * unitPrice, 2);
    const lineHppTotal = roundPrecision(qty * unitHppSnapshot, 2);
    const lineProfit = roundPrecision(lineSubtotal - lineHppTotal, 2);
    return {
      productId: clampStr(item.productId, 128),
      productName: clampStr(item.productName, LIMITS.MAX_NAME_LEN) || 'Produk',
      unitLabel: clampStr(item.unitLabel, LIMITS.MAX_UNIT_LABEL_LEN) || 'pcs',
      qty,
      unitPrice,
      unitHppSnapshot,
      lineSubtotal,
      lineHppTotal,
      lineProfit,
    };
  });

  const subtotal = roundPrecision(
    items.reduce((sum, i) => sum + i.lineSubtotal, 0),
    2
  );
  const discount = clampNum(input.discount, 0, subtotal, 2);
  const totalAmount = roundPrecision(subtotal - discount, 2);
  const totalHpp = roundPrecision(
    items.reduce((sum, i) => sum + i.lineHppTotal, 0),
    2
  );
  const grossProfit = roundPrecision(totalAmount - totalHpp, 2);
  const transactionDate = Math.round(
    clampNum(input.transactionDate, LIMITS.MIN_EPOCH_MS, LIMITS.MAX_EPOCH_MS, 0)
  );
  const paymentMethod = PAYMENT_METHODS.includes(input.paymentMethod)
    ? input.paymentMethod
    : 'TUNAI';

  const ref = doc(collection(db, 'users', uid, 'sales'));
  const path = `users/${uid}/sales/${ref.id}`;
  try {
    await setDoc(ref, {
      ownerId: uid,
      transactionDate,
      items,
      subtotal,
      discount,
      totalAmount,
      totalHpp,
      grossProfit,
      paymentMethod,
      notes: clampStr(input.notes, LIMITS.MAX_NOTE_LEN),
      status: 'COMPLETED',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteSale(uid: string, saleId: string): Promise<void> {
  const path = `users/${uid}/sales/${saleId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'sales', saleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveExpense(
  uid: string,
  input: ExpenseInput,
  editingId?: string
): Promise<string> {
  const description = clampStr(input.description, LIMITS.MAX_DESCRIPTION_LEN);
  if (!description) throw new Error('Deskripsi beban wajib diisi.');
  const amount = clampNum(input.amount, 0.01, LIMITS.MAX_TOTAL, 2);
  const transactionDate = Math.round(
    clampNum(input.transactionDate, LIMITS.MIN_EPOCH_MS, LIMITS.MAX_EPOCH_MS, 0)
  );
  const category = EXPENSE_CATEGORIES.includes(input.category) ? input.category : 'LAINNYA';
  const paymentMethod = PAYMENT_METHODS.includes(input.paymentMethod)
    ? input.paymentMethod
    : 'TUNAI';
  const notes = clampStr(input.notes, LIMITS.MAX_NOTE_LEN);

  if (!editingId) {
    const ref = doc(collection(db, 'users', uid, 'expenses'));
    const path = `users/${uid}/expenses/${ref.id}`;
    try {
      await setDoc(ref, {
        ownerId: uid,
        transactionDate,
        category,
        description,
        amount,
        paymentMethod,
        notes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return ref.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }

  const ref = doc(db, 'users', uid, 'expenses', editingId);
  const path = `users/${uid}/expenses/${editingId}`;
  try {
    await updateDoc(ref, {
      transactionDate,
      category,
      description,
      amount,
      paymentMethod,
      notes,
      updatedAt: serverTimestamp(),
    });
    return editingId;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteExpense(uid: string, expenseId: string): Promise<void> {
  const path = `users/${uid}/expenses/${expenseId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'expenses', expenseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
