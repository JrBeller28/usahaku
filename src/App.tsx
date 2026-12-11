import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { AppShell } from './components/AppShell.tsx';
import { AuthScreen, LabaKuMark } from './components/AuthScreen.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { ExpenseModal } from './components/ExpenseModal.tsx';
import { ExportExcelModal } from './components/ExportExcelModal.tsx';
import { HppChatSheet } from './components/HppChatSheet.tsx';
import { IngredientModal } from './components/IngredientModal.tsx';
import { ProductEditorModal } from './components/ProductEditorModal.tsx';
import { ProductsView } from './components/ProductsView.tsx';
import { InstallGuideModal, OfflineIndicator } from './components/PWAInstallUI.tsx';
import { QuickActionSheet } from './components/QuickActionSheet.tsx';
import { ReportsView } from './components/ReportsView.tsx';
import { SaleModal } from './components/SaleModal.tsx';
import { SettingsModal } from './components/SettingsModal.tsx';
import { Snackbar, type ToastMessage } from './components/Snackbar.tsx';
import { TransactionsView } from './components/TransactionsView.tsx';
import { usePWAInstall } from './hooks/usePWAInstall.ts';
import { auth, googleProvider, testFirestoreConnection } from './firebase/config.ts';
import {
  createSale,
  deleteExpense,
  deleteIngredient,
  deleteProduct,
  deleteSale,
  saveExpense,
  saveIngredientWithProductRecalc,
  saveProduct,
  saveStoreProfile,
  subscribeExpenses,
  subscribeIngredients,
  subscribeProducts,
  subscribeSales,
  subscribeStoreProfile,
  toggleProductActive,
} from './firebase/repository.ts';
import { getPeriodRange } from './lib/format.ts';
import {
  computeCostComposition,
  computeProfitLossReport,
  computeTopProducts,
  computeTrendSeries,
  filterByPeriod,
  getLowMarginProducts,
} from './lib/profitAnalyzer.ts';
import type {
  ExpenseInput,
  ExpenseTransaction,
  Ingredient,
  IngredientInput,
  NavTab,
  PeriodFilter,
  Product,
  ProductInput,
  SaleInput,
  SaleTransaction,
  StoreProfile,
  ThemeMode,
} from './types/business.ts';

const THEME_STORAGE_KEY = 'labaku_theme_mode';

function readStoredTheme(): ThemeMode {
  try {
    const val = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (val === 'DARK' || val === 'SYSTEM' || val === 'LIGHT') return val;
  } catch {
    // ignore storage errors
  }
  return 'LIGHT';
}

function defaultProfile(uid = ''): StoreProfile {
  return {
    ownerId: uid,
    businessName: 'Usaha Saya',
    defaultMarginPercent: 30,
    themeMode: readStoredTheme(),
    createdAtMs: null,
    updatedAtMs: null,
    exists: false,
  };
}

function mapAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : '';
  switch (code) {
    case 'auth/popup-blocked':
      return 'Jendela masuk Google diblokir peramban. Izinkan pop-up untuk situs ini lalu coba lagi.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Proses masuk Google dibatalkan sebelum selesai.';
    case 'auth/network-request-failed':
      return 'Koneksi internet terganggu. Periksa jaringan Anda lalu coba masuk kembali.';
    case 'auth/unauthorized-domain':
      return 'Domain aplikasi belum diizinkan pada konfigurasi Firebase Authentication.';
    default:
      return 'Gagal masuk dengan akun Google. Silakan coba kembali beberapa saat lagi.';
  }
}

function LabaKuWorkspace() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [profile, setProfile] = useState<StoreProfile>(() => defaultProfile());
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<SaleTransaction[]>([]);
  const [expenses, setExpenses] = useState<ExpenseTransaction[]>([]);

  const [activeTab, setActiveTab] = useState<NavTab>('DASHBOARD');
  const [period, setPeriod] = useState<PeriodFilter>('MONTH');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Modal state
  const [ingredientModalOpen, setIngredientModalOpen] = useState(false);
  const [editingIngredient, setEditingIngredient] = useState<Ingredient | null>(null);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [saleModalOpen, setSaleModalOpen] = useState(false);

  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseTransaction | null>(null);

  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [quickActionOpen, setQuickActionOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [pendingChatPrompt, setPendingChatPrompt] = useState<string | null>(null);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [installingPwa, setInstallingPwa] = useState(false);
  const shortcutHandledRef = useRef(false);

  const openHppChat = useCallback((initialPrompt?: string) => {
    if (initialPrompt && initialPrompt.trim()) {
      setPendingChatPrompt(initialPrompt.trim());
    }
    setChatOpen(true);
  }, []);

  const pwa = usePWAInstall();

  const notify = useCallback((tone: ToastMessage['tone'], text: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), tone, text });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3800);
  }, []);

  // Verify Firestore reachability once on boot
  useEffect(() => {
    void testFirestoreConnection();
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Apply light/dark/system theme polarity to <html>
  useEffect(() => {
    const mode = profile.themeMode;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const isDark = mode === 'DARK' || (mode === 'SYSTEM' && media.matches);
      document.documentElement.classList.toggle('dark', isDark);
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute('content', isDark ? '#0B1422' : '#0F2744');
      }
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [profile.themeMode]);

  // Listen to Firebase Auth session
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (!nextUser) {
        setProfile(defaultProfile());
        setIngredients([]);
        setProducts([]);
        setSales([]);
        setExpenses([]);
        setFatalError(null);
        setActiveTab('DASHBOARD');
      }
    });
    return unsub;
  }, []);

  // Gate all Cloud Firestore realtime listeners strictly on verified signed-in UID
  useEffect(() => {
    if (!authReady || !user?.uid) return;
    const uid = user.uid;
    const onListenerError = (err: Error) => {
      setFatalError(err);
    };

    const unsubs = [
      subscribeStoreProfile(uid, setProfile, onListenerError),
      subscribeIngredients(uid, setIngredients, onListenerError),
      subscribeProducts(uid, setProducts, onListenerError),
      subscribeSales(uid, setSales, onListenerError),
      subscribeExpenses(uid, setExpenses, onListenerError),
    ];

    return () => {
      for (const unsub of unsubs) unsub();
    };
  }, [authReady, user?.uid]);

  // Honor Android/PWA launcher shortcut deep links (?action=sale|product|expense)
  useEffect(() => {
    if (!authReady || !user?.uid || shortcutHandledRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    if (!action) return;
    shortcutHandledRef.current = true;
    if (action === 'sale') {
      setSaleModalOpen(true);
    } else if (action === 'product') {
      setEditingProduct(null);
      setProductModalOpen(true);
    } else if (action === 'expense') {
      setEditingExpense(null);
      setExpenseModalOpen(true);
    } else if (action === 'chat') {
      setChatOpen(true);
    }
    window.history.replaceState({}, '', '/');
  }, [authReady, user?.uid]);

  const handleInstallClick = useCallback(async () => {
    if (pwa.isInstallable) {
      setInstallingPwa(true);
      try {
        const outcome = await pwa.promptInstall();
        if (outcome === 'accepted') {
          setInstallGuideOpen(false);
          notify('success', 'LabaKu sedang dipasang ke layar utama perangkat Anda.');
        }
      } finally {
        setInstallingPwa(false);
      }
      return;
    }
    setInstallGuideOpen(true);
  }, [pwa, notify]);

  if (fatalError) {
    throw fatalError;
  }

  const periodRange = useMemo(() => getPeriodRange(period), [period]);
  const periodSales = useMemo(() => filterByPeriod(sales, period), [sales, period]);
  const periodExpenses = useMemo(() => filterByPeriod(expenses, period), [expenses, period]);
  const report = useMemo(
    () => computeProfitLossReport(sales, expenses, period),
    [sales, expenses, period]
  );
  const trend = useMemo(() => computeTrendSeries(sales, expenses, period), [sales, expenses, period]);
  const costSlices = useMemo(() => computeCostComposition(report), [report]);
  const topProducts = useMemo(() => computeTopProducts(sales, period, 6), [sales, period]);
  const lowMarginProducts = useMemo(() => getLowMarginProducts(products, 15), [products]);

  const handleSignInGoogle = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(mapAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setSettingsModalOpen(false);
    notify('info', 'Anda telah keluar dari akun.');
  };

  const handleSaveIngredient = async (input: IngredientInput, editingId?: string) => {
    if (!user?.uid) return;
    const { updatedProductsCount } = await saveIngredientWithProductRecalc(
      user.uid,
      input,
      products,
      editingId
    );
    if (!editingId) {
      notify('success', `Bahan baku "${input.name}" berhasil disimpan.`);
    } else if (updatedProductsCount > 0) {
      notify(
        'success',
        `Bahan diperbarui. ${updatedProductsCount} produk resep dihitung ulang otomatis.`
      );
    } else {
      notify('success', `Bahan baku "${input.name}" berhasil diperbarui.`);
    }
  };

  const handleDeleteIngredient = async (ingredient: Ingredient) => {
    if (!user?.uid) return;
    await deleteIngredient(user.uid, ingredient.id);
    notify('success', `Bahan "${ingredient.name}" dihapus.`);
  };

  const handleSaveProduct = async (input: ProductInput, editingId?: string) => {
    if (!user?.uid) return;
    await saveProduct(user.uid, input, editingId);
    notify(
      'success',
      editingId
        ? `Produk "${input.name}" berhasil diperbarui.`
        : `Produk "${input.name}" ditambahkan ke katalog.`
    );
  };

  const handleToggleProductActive = async (product: Product) => {
    if (!user?.uid) return;
    await toggleProductActive(user.uid, product.id, !product.isActive);
    notify(
      'info',
      !product.isActive
        ? `"${product.name}" diaktifkan di pilihan kasir.`
        : `"${product.name}" disembunyikan dari pilihan kasir.`
    );
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!user?.uid) return;
    await deleteProduct(user.uid, product.id);
    notify('success', `Produk "${product.name}" dihapus.`);
  };

  const handleCreateSale = async (input: SaleInput) => {
    if (!user?.uid) return;
    await createSale(user.uid, input);
    notify('success', 'Transaksi penjualan disimpan dengan snapshot HPP terkunci.');
  };

  const handleDeleteSale = async (sale: SaleTransaction) => {
    if (!user?.uid) return;
    await deleteSale(user.uid, sale.id);
    notify('success', 'Transaksi penjualan dihapus.');
  };

  const handleSaveExpense = async (input: ExpenseInput, editingId?: string) => {
    if (!user?.uid) return;
    await saveExpense(user.uid, input, editingId);
    notify(
      'success',
      editingId ? 'Beban usaha berhasil diperbarui.' : 'Beban operasional berhasil dicatat.'
    );
  };

  const handleDeleteExpense = async (expense: ExpenseTransaction) => {
    if (!user?.uid) return;
    await deleteExpense(user.uid, expense.id);
    notify('success', `Beban "${expense.description}" dihapus.`);
  };

  const handleSaveSettings = async (data: {
    businessName: string;
    defaultMarginPercent: number;
    themeMode: ThemeMode;
  }) => {
    if (!user?.uid) return;
    await saveStoreProfile(user.uid, profile.exists, data);
    notify('success', 'Pengaturan toko disimpan.');
  };

  if (!authReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#F3F5F9] text-[#0F2744] dark:bg-[#0B1422] dark:text-slate-100">
        <LabaKuMark className="h-11 w-11" />
        <p className="text-sm font-semibold">Memuat LabaKu...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AuthScreen
          signingIn={signingIn}
          errorMessage={authError}
          showInstallAction={!pwa.isInstalled}
          onSignInGoogle={handleSignInGoogle}
          onInstallClick={() => void handleInstallClick()}
          onOpenChat={() => openHppChat()}
        />
        <HppChatSheet
          open={chatOpen}
          isAuthenticated={false}
          userUid={null}
          profile={profile}
          ingredients={[]}
          products={[]}
          report={null}
          initialPrompt={pendingChatPrompt}
          onConsumeInitialPrompt={() => setPendingChatPrompt(null)}
          onClose={() => setChatOpen(false)}
          onRequestSignIn={() => void handleSignInGoogle()}
        />
        <InstallGuideModal
          open={installGuideOpen}
          pwa={pwa}
          installing={installingPwa}
          onTriggerInstall={() => void handleInstallClick()}
          onClose={() => setInstallGuideOpen(false)}
        />
        <OfflineIndicator />
        <Snackbar toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  return (
    <>
      <AppShell
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        period={period}
        onChangePeriod={setPeriod}
        businessName={profile.businessName}
        userDisplayName={user.displayName ?? ''}
        userEmail={user.email ?? ''}
        userPhotoUrl={user.photoURL ?? null}
        showInstallAction={!pwa.isInstalled}
        onInstallClick={() => void handleInstallClick()}
        onOpenQuickActions={() => setQuickActionOpen(true)}
        onOpenChat={() => openHppChat()}
        onOpenExport={() => setExportModalOpen(true)}
        onOpenSettings={() => setSettingsModalOpen(true)}
      >
        {activeTab === 'DASHBOARD' && (
          <DashboardView
            period={period}
            onChangePeriod={setPeriod}
            pwa={pwa}
            onInstallClick={() => void handleInstallClick()}
            report={report}
            trend={trend}
            topProducts={topProducts}
            lowMarginProducts={lowMarginProducts}
            ingredientsCount={ingredients.length}
            productsCount={products.length}
            totalAllTransactions={sales.length + expenses.length}
            onQuickSale={() => setSaleModalOpen(true)}
            onQuickExpense={() => {
              setEditingExpense(null);
              setExpenseModalOpen(true);
            }}
            onQuickProduct={() => {
              setEditingProduct(null);
              setProductModalOpen(true);
            }}
            onQuickIngredient={() => {
              setEditingIngredient(null);
              setIngredientModalOpen(true);
            }}
            onOpenExport={() => setExportModalOpen(true)}
            onEditProduct={(p) => {
              setEditingProduct(p);
              setProductModalOpen(true);
            }}
            onGoToReports={() => setActiveTab('REPORTS')}
          />
        )}

        {activeTab === 'PRODUCTS' && (
          <ProductsView
            products={products}
            ingredients={ingredients}
            onAddProduct={() => {
              setEditingProduct(null);
              setProductModalOpen(true);
            }}
            onEditProduct={(p) => {
              setEditingProduct(p);
              setProductModalOpen(true);
            }}
            onToggleProductActive={handleToggleProductActive}
            onDeleteProduct={handleDeleteProduct}
            onAddIngredient={() => {
              setEditingIngredient(null);
              setIngredientModalOpen(true);
            }}
            onEditIngredient={(ing) => {
              setEditingIngredient(ing);
              setIngredientModalOpen(true);
            }}
            onDeleteIngredient={handleDeleteIngredient}
            onOpenChat={() => openHppChat()}
            onAskProductHpp={(product) =>
              openHppChat(
                `Cek rincian HPP, laba bersih per ${product.unitLabel}, dan kesehatan margin untuk ${product.name}.`
              )
            }
          />
        )}

        {activeTab === 'TRANSACTIONS' && (
          <TransactionsView
            sales={periodSales}
            expenses={periodExpenses}
            periodLabel={periodRange.label}
            onAddSale={() => setSaleModalOpen(true)}
            onDeleteSale={handleDeleteSale}
            onAddExpense={() => {
              setEditingExpense(null);
              setExpenseModalOpen(true);
            }}
            onEditExpense={(exp) => {
              setEditingExpense(exp);
              setExpenseModalOpen(true);
            }}
            onDeleteExpense={handleDeleteExpense}
          />
        )}

        {activeTab === 'REPORTS' && (
          <ReportsView
            businessName={profile.businessName}
            report={report}
            trend={trend}
            costSlices={costSlices}
            topProducts={topProducts}
            onOpenExport={() => setExportModalOpen(true)}
          />
        )}
      </AppShell>

      <ProductEditorModal
        open={productModalOpen}
        editing={editingProduct}
        ingredients={ingredients}
        defaultMarginPercent={profile.defaultMarginPercent}
        onClose={() => setProductModalOpen(false)}
        onSave={handleSaveProduct}
        onQuickCreateIngredient={() => {
          setEditingIngredient(null);
          setIngredientModalOpen(true);
        }}
      />

      <IngredientModal
        open={ingredientModalOpen}
        editing={editingIngredient}
        products={products}
        onClose={() => setIngredientModalOpen(false)}
        onSave={handleSaveIngredient}
      />

      <SaleModal
        open={saleModalOpen}
        products={products}
        onClose={() => setSaleModalOpen(false)}
        onSave={handleCreateSale}
        onCreateProductFirst={() => {
          setEditingProduct(null);
          setProductModalOpen(true);
        }}
      />

      <ExpenseModal
        open={expenseModalOpen}
        editing={editingExpense}
        onClose={() => setExpenseModalOpen(false)}
        onSave={handleSaveExpense}
      />

      <ExportExcelModal
        open={exportModalOpen}
        defaultPeriod={period}
        businessName={profile.businessName}
        ingredients={ingredients}
        products={products}
        sales={sales}
        expenses={expenses}
        onClose={() => setExportModalOpen(false)}
        onNotify={notify}
      />

      <SettingsModal
        open={settingsModalOpen}
        profile={profile}
        userDisplayName={user.displayName ?? ''}
        userEmail={user.email ?? ''}
        userPhotoUrl={user.photoURL ?? null}
        isInstalled={pwa.isInstalled}
        onInstallClick={() => {
          setSettingsModalOpen(false);
          void handleInstallClick();
        }}
        onClose={() => setSettingsModalOpen(false)}
        onSave={handleSaveSettings}
        onSignOut={handleSignOut}
      />

      <QuickActionSheet
        open={quickActionOpen}
        onClose={() => setQuickActionOpen(false)}
        onSale={() => setSaleModalOpen(true)}
        onExpense={() => {
          setEditingExpense(null);
          setExpenseModalOpen(true);
        }}
        onProduct={() => {
          setEditingProduct(null);
          setProductModalOpen(true);
        }}
        onIngredient={() => {
          setEditingIngredient(null);
          setIngredientModalOpen(true);
        }}
        onChat={() => openHppChat()}
        onExport={() => setExportModalOpen(true)}
      />

      <HppChatSheet
        open={chatOpen}
        isAuthenticated={true}
        userUid={user.uid}
        profile={profile}
        ingredients={ingredients}
        products={products}
        report={report}
        periodLabel={periodRange.label}
        initialPrompt={pendingChatPrompt}
        onConsumeInitialPrompt={() => setPendingChatPrompt(null)}
        onClose={() => setChatOpen(false)}
        onEditProduct={(product) => {
          setEditingProduct(product);
          setProductModalOpen(true);
        }}
      />

      <InstallGuideModal
        open={installGuideOpen}
        pwa={pwa}
        installing={installingPwa}
        onTriggerInstall={() => void handleInstallClick()}
        onClose={() => setInstallGuideOpen(false)}
      />

      <OfflineIndicator />
      <Snackbar toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LabaKuWorkspace />
    </ErrorBoundary>
  );
}
