# LabaKu — Security Specification & Payload-First TDD

## 1. Data Invariants
1. **Strict Tenant Isolation**: Every document lives under `/users/{userId}/...` and carries an `ownerId` that strictly equals both `userId` and `request.auth.uid`. Cross-user reads, lists, writes, or deletes are unconditionally denied.
2. **Verified Authentication Required**: Unauthenticated callers and unverified tokens (`request.auth.token.email_verified != true`) cannot read or write any document.
3. **No PII Stored in Firestore**: User email/avatar come solely from Firebase Auth's Google session token; Firestore stores only business ledger data (`businessName`, ingredients, products, sales, expenses).
4. **Path ID Hardening**: All single-document path IDs (`userId`, `profileId`, `ingredientId`, `productId`, `saleId`, `expenseId`) must match `^[a-zA-Z0-9_\-]+$` with max length 128. `profileId` is additionally pinned to `'store'`.
5. **Profile Uniqueness & No Listing**: `/users/{userId}/profile/{profileId}` only permits `profileId == 'store'` and explicitly forbids `list`.
6. **Strict Schema & No Ghost Fields**: Every `create` verifies both `keys().hasAll(...)` and `keys().hasOnly(...)`. Every `update` invokes its standalone `isValid[Entity](incoming())` helper AND partitions writes with `affectedKeys().hasOnly(...)`.
7. **Immortal Ownership & Temporal Integrity**: `ownerId` and `createdAt` are immutable on update. `createdAt == request.time` is required on create; `updatedAt == request.time` is required on both create and update.
8. **Bounded Arrays & Element Typing**: `Product.recipeItems` is strictly capped at `<= 50` entries (first element verified as a valid recipe map when non-empty). `SaleTransaction.items` requires `1..50` entries (first element verified as a valid sale snapshot map).
9. **Financial Domain Bounds**: `Ingredient.purchasePrice > 0`, `Ingredient.packageQty > 0`, `Product.batchYield > 0`, `Product.resellPackQty > 0`, `0 <= wastePercent <= 95`, `0 <= commissionPercent <= 95`, `0 <= SaleTransaction.discount <= SaleTransaction.subtotal`, `ExpenseTransaction.amount > 0`.
10. **Terminal Snapshot Lock on Sales**: `SaleTransaction.status` is `'COMPLETED'` upon creation and updates are permanently denied (`allow update: if false`) so historical `unitHppSnapshot` values cannot be altered retroactively. Mistakes are corrected by deleting and re-recording the sale.
11. **Secure Query Enforcement**: Every `allow list` verifies `isVerifiedOwner(userId) && existing().ownerId == request.auth.uid`, forcing client queries to explicitly filter with `where('ownerId', '==', uid)`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Read** — `GET /users/uid_a/products/prod_1` with `auth = null` → `PERMISSION_DENIED`.
2. **Unverified Email Token Write** — `CREATE /users/uid_a/ingredients/ing_1` with `email_verified: false` → `PERMISSION_DENIED`.
3. **Cross-Tenant Read/List** — `uid_b` calls `LIST /users/uid_a/sales` (with or without `where('ownerId', '==', 'uid_a')`) → `PERMISSION_DENIED`.
4. **Identity Spoofing on Create** — `uid_a` creates `/users/uid_a/expenses/exp_1` with `{ "ownerId": "uid_b", ... }` → `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection** — `uid_a` creates `/users/uid_a/profile/store` adding `{ "isAdmin": true }` → `PERMISSION_DENIED`.
6. **Path ID Poisoning** — `uid_a` creates `/users/uid_a/ingredients/<200-char-junk-id>` → `PERMISSION_DENIED`.
7. **Immutable `createdAt` Tampering** — `uid_a` updates `/users/uid_a/ingredients/ing_1` modifying `createdAt` → `PERMISSION_DENIED`.
8. **Client-Forged `updatedAt` Timestamp** — `uid_a` creates `/users/uid_a/expenses/exp_1` with a past client timestamp instead of `serverTimestamp()` (`request.time`) → `PERMISSION_DENIED`.
9. **Value Poisoning on Whitelisted Key** — `uid_a` updates `/users/uid_a/ingredients/ing_1` with `{ "purchasePrice": -5000, "updatedAt": request.time }` → `PERMISSION_DENIED`.
10. **Discount Exceeding Subtotal** — `uid_a` creates `/users/uid_a/sales/sale_1` with `{ "subtotal": 20000, "discount": 50000, ... }` → `PERMISSION_DENIED`.
11. **Oversized String / Array Exhaustion** — `uid_a` creates `/users/uid_a/products/prod_1` with a 5,000-character `notes` string or 51 `recipeItems` → `PERMISSION_DENIED`.
12. **Terminal Sale Snapshot Mutation** — `uid_a` updates `/users/uid_a/sales/sale_1` attempting to rewrite `totalHpp` or `grossProfit` on a `'COMPLETED'` record → `PERMISSION_DENIED`.
