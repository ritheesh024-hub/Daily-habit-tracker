import {
  doc,
  collection,
  getDoc,
  getDocs,
  setDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
  query,
  orderBy,
} from 'firebase/firestore';
import { db, auth } from '../../../lib/firebase';
import {
  FinanceSettings,
  ExpenseRecord,
  IncomeRecord,
  MonthlyBudget,
  SavingsAccount,
  SavingsTransaction,
  SavingsGoal,
  GroceryItem,
  DEFAULT_FINANCE_SETTINGS,
  BACHELOR_LIFE_STARTER_TEMPLATE,
  BACHELOR_LIFE_GROCERY_TEMPLATE,
} from '../types';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function isOfflineOrTransientError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    msg.includes('offline') ||
    msg.includes('network') ||
    msg.includes('unavailable') ||
    msg.includes('failed to get document because the client is offline')
  );
}

// Local Cache Helpers (Scoped strictly by userId)
const CACHE_PREFIX = 'dh_finance_v1_';

function readLocalCache<T>(userId: string, key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined') return fallback;
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${userId}_${key}`);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalCache<T>(userId: string, key: string, value: T): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(`${CACHE_PREFIX}${userId}_${key}`, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

// Path Builders (Valid Firestore alternating collection/doc segments)
const settingsDocRef = (userId: string) => doc(db, 'users', userId, 'finance', 'settings');
const ledgerColRef = (
  userId: string,
  subcol:
    | 'expenses'
    | 'income'
    | 'budgets'
    | 'savingsAccounts'
    | 'savingsTransactions'
    | 'savingsGoals'
    | 'groceryItems'
) => collection(db, 'users', userId, 'finance', 'ledger', subcol);

const ledgerDocRef = (
  userId: string,
  subcol:
    | 'expenses'
    | 'income'
    | 'budgets'
    | 'savingsAccounts'
    | 'savingsTransactions'
    | 'savingsGoals'
    | 'groceryItems',
  docId: string
) => doc(db, 'users', userId, 'finance', 'ledger', subcol, docId);

export interface FinanceBundle {
  settings: FinanceSettings;
  expenses: ExpenseRecord[];
  income: IncomeRecord[];
  budgets: MonthlyBudget[];
  savingsAccounts: SavingsAccount[];
  savingsTransactions: SavingsTransaction[];
  savingsGoals: SavingsGoal[];
  groceryItems: GroceryItem[];
}

export function getCachedFinanceBundle(userId: string): FinanceBundle {
  const now = new Date().toISOString();
  const defaultSettings: FinanceSettings = {
    userId,
    ...DEFAULT_FINANCE_SETTINGS,
    updatedAt: now,
  };
  return {
    settings: readLocalCache<FinanceSettings>(userId, 'settings', defaultSettings),
    expenses: readLocalCache<ExpenseRecord[]>(userId, 'expenses', []),
    income: readLocalCache<IncomeRecord[]>(userId, 'income', []),
    budgets: readLocalCache<MonthlyBudget[]>(userId, 'budgets', []),
    savingsAccounts: readLocalCache<SavingsAccount[]>(userId, 'savingsAccounts', []),
    savingsTransactions: readLocalCache<SavingsTransaction[]>(userId, 'savingsTransactions', []),
    savingsGoals: readLocalCache<SavingsGoal[]>(userId, 'savingsGoals', []),
    groceryItems: readLocalCache<GroceryItem[]>(userId, 'groceryItems', []),
  };
}

export async function fetchAllFinanceData(userId: string): Promise<FinanceBundle> {
  const cached = getCachedFinanceBundle(userId);
  const now = new Date().toISOString();

  try {
    const [
      settingsSnap,
      expensesSnap,
      incomeSnap,
      budgetsSnap,
      savingsAccountsSnap,
      savingsTxSnap,
      goalsSnap,
      grocerySnap,
    ] = await Promise.all([
      getDoc(settingsDocRef(userId)),
      getDocs(query(ledgerColRef(userId, 'expenses'), orderBy('date', 'desc'))),
      getDocs(query(ledgerColRef(userId, 'income'), orderBy('date', 'desc'))),
      getDocs(ledgerColRef(userId, 'budgets')),
      getDocs(ledgerColRef(userId, 'savingsAccounts')),
      getDocs(query(ledgerColRef(userId, 'savingsTransactions'), orderBy('date', 'desc'))),
      getDocs(ledgerColRef(userId, 'savingsGoals')),
      getDocs(ledgerColRef(userId, 'groceryItems')),
    ]);

    const settings: FinanceSettings = settingsSnap.exists()
      ? ({
          userId,
          ...DEFAULT_FINANCE_SETTINGS,
          ...(settingsSnap.data() as Partial<FinanceSettings>),
          updatedAt: String(settingsSnap.data().updatedAt || now),
        } as FinanceSettings)
      : cached.settings;

    const expenses = expensesSnap.docs.map((d) => d.data() as ExpenseRecord);
    const income = incomeSnap.docs.map((d) => d.data() as IncomeRecord);
    const budgets = budgetsSnap.docs.map((d) => d.data() as MonthlyBudget);
    const savingsAccounts = savingsAccountsSnap.docs.map((d) => d.data() as SavingsAccount);
    const savingsTransactions = savingsTxSnap.docs.map((d) => d.data() as SavingsTransaction);
    const savingsGoals = goalsSnap.docs.map((d) => d.data() as SavingsGoal);
    const groceryItems = grocerySnap.docs.map((d) => d.data() as GroceryItem);

    writeLocalCache(userId, 'settings', settings);
    writeLocalCache(userId, 'expenses', expenses);
    writeLocalCache(userId, 'income', income);
    writeLocalCache(userId, 'budgets', budgets);
    writeLocalCache(userId, 'savingsAccounts', savingsAccounts);
    writeLocalCache(userId, 'savingsTransactions', savingsTransactions);
    writeLocalCache(userId, 'savingsGoals', savingsGoals);
    writeLocalCache(userId, 'groceryItems', groceryItems);

    return {
      settings,
      expenses,
      income,
      budgets,
      savingsAccounts,
      savingsTransactions,
      savingsGoals,
      groceryItems,
    };
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      return cached;
    }
    handleFirestoreError(error, OperationType.GET, `users/${userId}/finance`);
  }
}

export async function saveFinanceSettings(
  userId: string,
  updates: Partial<Omit<FinanceSettings, 'userId' | 'updatedAt'>>
): Promise<FinanceSettings> {
  const now = new Date().toISOString();
  const current = getCachedFinanceBundle(userId).settings;
  const next: FinanceSettings = {
    ...current,
    ...updates,
    userId,
    currency: 'INR',
    updatedAt: now,
  };
  writeLocalCache(userId, 'settings', next);

  const path = `users/${userId}/finance/settings`;
  try {
    await setDoc(
      settingsDocRef(userId),
      {
        ...next,
        serverUpdatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    if (!isOfflineOrTransientError(error)) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
  return next;
}

export async function saveExpense(userId: string, expense: ExpenseRecord): Promise<ExpenseRecord> {
  const now = new Date().toISOString();
  const record: ExpenseRecord = {
    ...expense,
    userId,
    title: expense.title.trim().slice(0, 150),
    amount: Math.round(expense.amount * 100) / 100,
    note: expense.note ? expense.note.trim().slice(0, 500) : undefined,
    createdAt: expense.createdAt || now,
    updatedAt: now,
  };

  const existing = readLocalCache<ExpenseRecord[]>(userId, 'expenses', []);
  const nextList = [record, ...existing.filter((e) => e.id !== record.id)].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
  );
  writeLocalCache(userId, 'expenses', nextList);

  const path = `users/${userId}/finance/ledger/expenses/${record.id}`;
  try {
    const payload: Record<string, unknown> = {
      id: record.id,
      userId: record.userId,
      title: record.title,
      amount: record.amount,
      category: record.category,
      date: record.date,
      paymentMethod: record.paymentMethod,
      note: record.note ?? null,
      receiptImage: record.receiptImage ?? null,
      createdAt: record.createdAt,
      updatedAt: record.updatedAt,
      serverUpdatedAt: serverTimestamp(),
    };
    await setDoc(ledgerDocRef(userId, 'expenses', record.id), payload, { merge: true });
  } catch (error) {
    if (!isOfflineOrTransientError(error)) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
  return record;
}

export async function deleteExpense(userId: string, expenseId: string): Promise<void> {
  const existing = readLocalCache<ExpenseRecord[]>(userId, 'expenses', []);
  writeLocalCache(
    userId,
    'expenses',
    existing.filter((e) => e.id !== expenseId)
  );

  const path = `users/${userId}/finance/ledger/expenses/${expenseId}`;
  try {
    await deleteDoc(ledgerDocRef(userId, 'expenses', expenseId));
  } catch (error) {
    if (!isOfflineOrTransientError(error)) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
}

export async function saveIncome(userId: string, income: IncomeRecord): Promise<IncomeRecord> {
  const now = new Date().toISOString();
  const record: IncomeRecord = {
    ...income,
    userId,
    source: income.source.trim().slice(0, 150),
    amount: Math.round(income.amount * 100) / 100,
    note: income.note ? income.note.trim().slice(0, 500) : undefined,
    createdAt: income.createdAt || now,
    updatedAt: now,
  };

  const existing = readLocalCache<IncomeRecord[]>(userId, 'income', []);
  const nextList = [record, ...existing.filter((i) => i.id !== record.id)].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
  );
  writeLocalCache(userId, 'income', nextList);

  const path = `users/${userId}/finance/ledger/income/${record.id}`;
  try {
    await setDoc(
      ledgerDocRef(userId, 'income', record.id),
      {
        id: record.id,
        userId: record.userId,
        source: record.source,
        type: record.type,
        amount: record.amount,
        date: record.date,
        note: record.note ?? null,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt,
        serverUpdatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    if (!isOfflineOrTransientError(error)) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
  return record;
}

export async function deleteIncome(userId: string, incomeId: string): Promise<void> {
  const existing = readLocalCache<IncomeRecord[]>(userId, 'income', []);
  writeLocalCache(
    userId,
    'income',
    existing.filter((i) => i.id !== incomeId)
  );

  const path = `users/${userId}/finance/ledger/income/${incomeId}`;
  try {
    await deleteDoc(ledgerDocRef(userId, 'income', incomeId));
  } catch (error) {
    if (!isOfflineOrTransientError(error)) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
}

export async function saveMonthlyBudget(
  userId: string,
  budget: MonthlyBudget
): Promise<MonthlyBudget> {
  const now = new Date().toISOString();
  const record: MonthlyBudget = {
    ...budget,
    id: budget.id || `budget_${budget.month}`,
    userId,
    totalLimit: Math.max(0, Math.round(budget.totalLimit * 100) / 100),
    updatedAt: now,
  };

  const existing = readLocalCache<MonthlyBudget[]>(userId, 'budgets', []);
  const nextList = [record, ...existing.filter((b) => b.id !== record.id && b.month !== record.month)];
  writeLocalCache(userId, 'budgets', nextList);

  const path = `users/${userId}/finance/ledger/budgets/${record.id}`;
  try {
    await setDoc(
      ledgerDocRef(userId, 'budgets', record.id),
      {
        ...record,
        serverUpdatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    if (!isOfflineOrTransientError(error)) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
  return record;
}

export async function saveSavingsAccount(
  userId: string,
  account: SavingsAccount
): Promise<SavingsAccount> {
  const now = new Date().toISOString();
  const record: SavingsAccount = {
    ...account,
    userId,
    name: account.name.trim().slice(0, 80),
    openingBalance: Math.max(0, Math.round(account.openingBalance * 100) / 100),
    note: account.note ? account.note.trim().slice(0, 300) : undefined,
    createdAt: account.createdAt || now,
    updatedAt: now,
  };

  const existing = readLocalCache<SavingsAccount[]>(userId, 'savingsAccounts', []);
  const nextList = [record, ...existing.filter((a) => a.id !== record.id)];
  writeLocalCache(userId, 'savingsAccounts', nextList);

  const path = `users/${userId}/finance/ledger/savingsAccounts/${record.id}`;
  try {
    await setDoc(
      ledgerDocRef(userId, 'savingsAccounts', record.id),
      {
        id: record.id,
        userId: record.userId,
        name: record.name,
        accountType: record.accountType,
        openingBalance: record.openingBalance,
        note: record.note ?? null,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt,
        serverUpdatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    if (!isOfflineOrTransientError(error)) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
  return record;
}

export async function deleteSavingsAccount(userId: string, accountId: string): Promise<void> {
  const existing = readLocalCache<SavingsAccount[]>(userId, 'savingsAccounts', []);
  writeLocalCache(
    userId,
    'savingsAccounts',
    existing.filter((a) => a.id !== accountId)
  );

  const path = `users/${userId}/finance/ledger/savingsAccounts/${accountId}`;
  try {
    await deleteDoc(ledgerDocRef(userId, 'savingsAccounts', accountId));
  } catch (error) {
    if (!isOfflineOrTransientError(error)) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
}

export async function saveSavingsTransaction(
  userId: string,
  tx: SavingsTransaction
): Promise<SavingsTransaction> {
  const now = new Date().toISOString();
  const record: SavingsTransaction = {
    ...tx,
    userId,
    amount: Math.round(tx.amount * 100) / 100,
    note: tx.note ? tx.note.trim().slice(0, 500) : undefined,
    createdAt: tx.createdAt || now,
  };

  const existing = readLocalCache<SavingsTransaction[]>(userId, 'savingsTransactions', []);
  const nextList = [record, ...existing.filter((t) => t.id !== record.id)].sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
  );
  writeLocalCache(userId, 'savingsTransactions', nextList);

  const path = `users/${userId}/finance/ledger/savingsTransactions/${record.id}`;
  try {
    await setDoc(
      ledgerDocRef(userId, 'savingsTransactions', record.id),
      {
        id: record.id,
        userId: record.userId,
        type: record.type,
        amount: record.amount,
        date: record.date,
        accountId: record.accountId ?? null,
        goalId: record.goalId ?? null,
        note: record.note ?? null,
        createdAt: record.createdAt,
        serverUpdatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    if (!isOfflineOrTransientError(error)) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
  return record;
}

export async function deleteSavingsTransaction(userId: string, txId: string): Promise<void> {
  const existing = readLocalCache<SavingsTransaction[]>(userId, 'savingsTransactions', []);
  writeLocalCache(
    userId,
    'savingsTransactions',
    existing.filter((t) => t.id !== txId)
  );

  const path = `users/${userId}/finance/ledger/savingsTransactions/${txId}`;
  try {
    await deleteDoc(ledgerDocRef(userId, 'savingsTransactions', txId));
  } catch (error) {
    if (!isOfflineOrTransientError(error)) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
}

export async function saveSavingsGoal(userId: string, goal: SavingsGoal): Promise<SavingsGoal> {
  const now = new Date().toISOString();
  const record: SavingsGoal = {
    ...goal,
    userId,
    title: goal.title.trim().slice(0, 120),
    targetAmount: Math.round(goal.targetAmount * 100) / 100,
    currentAmount: Math.max(0, Math.round((goal.currentAmount || 0) * 100) / 100),
    createdAt: goal.createdAt || now,
    updatedAt: now,
  };

  const existing = readLocalCache<SavingsGoal[]>(userId, 'savingsGoals', []);
  const nextList = [record, ...existing.filter((g) => g.id !== record.id)];
  writeLocalCache(userId, 'savingsGoals', nextList);

  const path = `users/${userId}/finance/ledger/savingsGoals/${record.id}`;
  try {
    await setDoc(
      ledgerDocRef(userId, 'savingsGoals', record.id),
      {
        id: record.id,
        userId: record.userId,
        title: record.title,
        targetAmount: record.targetAmount,
        currentAmount: record.currentAmount,
        deadline: record.deadline ?? null,
        category: record.category ?? null,
        completed: Boolean(record.completed),
        createdAt: record.createdAt,
        updatedAt: record.updatedAt,
        serverUpdatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    if (!isOfflineOrTransientError(error)) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
  return record;
}

export async function deleteSavingsGoal(userId: string, goalId: string): Promise<void> {
  const existing = readLocalCache<SavingsGoal[]>(userId, 'savingsGoals', []);
  writeLocalCache(
    userId,
    'savingsGoals',
    existing.filter((g) => g.id !== goalId)
  );

  const path = `users/${userId}/finance/ledger/savingsGoals/${goalId}`;
  try {
    await deleteDoc(ledgerDocRef(userId, 'savingsGoals', goalId));
  } catch (error) {
    if (!isOfflineOrTransientError(error)) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
}

export async function saveGroceryItem(userId: string, item: GroceryItem): Promise<GroceryItem> {
  const now = new Date().toISOString();
  const record: GroceryItem = {
    ...item,
    userId,
    name: item.name.trim().slice(0, 120),
    quantity: item.quantity.trim().slice(0, 60),
    estimatedCost: Math.max(0, Math.round(item.estimatedCost * 100) / 100),
    actualCost:
      typeof item.actualCost === 'number' && !isNaN(item.actualCost)
        ? Math.max(0, Math.round(item.actualCost * 100) / 100)
        : null,
    createdAt: item.createdAt || now,
    updatedAt: now,
  };

  const existing = readLocalCache<GroceryItem[]>(userId, 'groceryItems', []);
  const nextList = [record, ...existing.filter((g) => g.id !== record.id)];
  writeLocalCache(userId, 'groceryItems', nextList);

  const path = `users/${userId}/finance/ledger/groceryItems/${record.id}`;
  try {
    await setDoc(
      ledgerDocRef(userId, 'groceryItems', record.id),
      {
        id: record.id,
        userId: record.userId,
        month: record.month,
        name: record.name,
        quantity: record.quantity,
        estimatedCost: record.estimatedCost,
        actualCost: record.actualCost ?? null,
        weekNumber: record.weekNumber,
        bought: record.bought,
        boughtDate: record.boughtDate ?? null,
        note: record.note ?? null,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt,
        serverUpdatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    if (!isOfflineOrTransientError(error)) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }
  return record;
}

export async function deleteGroceryItem(userId: string, itemId: string): Promise<void> {
  const existing = readLocalCache<GroceryItem[]>(userId, 'groceryItems', []);
  writeLocalCache(
    userId,
    'groceryItems',
    existing.filter((g) => g.id !== itemId)
  );

  const path = `users/${userId}/finance/ledger/groceryItems/${itemId}`;
  try {
    await deleteDoc(ledgerDocRef(userId, 'groceryItems', itemId));
  } catch (error) {
    if (!isOfflineOrTransientError(error)) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
}

/**
 * Explicitly applies the optional, editable Bachelor Life Starter Budget Plan (₹8,000)
 * ONLY when requested by the user. Never called automatically.
 */
export async function applyStarterBudgetTemplate(
  userId: string,
  monthKey: string
): Promise<{ settings: FinanceSettings; budget: MonthlyBudget }> {
  const settings = await saveFinanceSettings(userId, {
    monthlyAllowance: BACHELOR_LIFE_STARTER_TEMPLATE.monthlyAllowance,
    monthlySavingsTarget: BACHELOR_LIFE_STARTER_TEMPLATE.monthlySavingsTarget,
    monthlyGroceryBudget: BACHELOR_LIFE_STARTER_TEMPLATE.monthlyGroceryBudget,
    starterTemplateApplied: true,
  });

  const budget = await saveMonthlyBudget(userId, {
    id: `budget_${monthKey}`,
    userId,
    month: monthKey,
    totalLimit: BACHELOR_LIFE_STARTER_TEMPLATE.totalExpenseBudget,
    categoryLimits: { ...BACHELOR_LIFE_STARTER_TEMPLATE.categoryLimits },
    updatedAt: new Date().toISOString(),
  });

  return { settings, budget };
}

/**
 * Explicitly loads the optional editable starter grocery checklist for the selected month.
 * Estimated costs remain editable planning values — actualCost starts null and bought starts false.
 */
export async function applyStarterGroceryTemplate(
  userId: string,
  monthKey: string
): Promise<GroceryItem[]> {
  const now = new Date().toISOString();
  const baseTs = Date.now();
  const newItems: GroceryItem[] = BACHELOR_LIFE_GROCERY_TEMPLATE.map((tpl, idx) => ({
    id: `groc_${monthKey.replace('-', '')}_${baseTs}_${idx}`,
    userId,
    month: monthKey,
    name: tpl.name,
    quantity: tpl.quantity,
    estimatedCost: tpl.estimatedCost,
    actualCost: null,
    weekNumber: tpl.weekNumber,
    bought: false,
    boughtDate: null,
    createdAt: now,
    updatedAt: now,
  }));

  const existing = readLocalCache<GroceryItem[]>(userId, 'groceryItems', []);
  const combined = [...newItems, ...existing];
  writeLocalCache(userId, 'groceryItems', combined);

  const path = `users/${userId}/finance/ledger/groceryItems`;
  try {
    const batch = writeBatch(db);
    for (const item of newItems) {
      batch.set(ledgerDocRef(userId, 'groceryItems', item.id), {
        ...item,
        serverUpdatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    if (!isOfflineOrTransientError(error)) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  return newItems;
}
