import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  FinanceSettings,
  ExpenseRecord,
  IncomeRecord,
  MonthlyBudget,
  SavingsAccount,
  SavingsTransaction,
  SavingsGoal,
  GroceryItem,
  CustomExpenseCategory,
  DEFAULT_FINANCE_SETTINGS,
  getAllExpenseCategories,
} from '../types';
import {
  getCachedFinanceBundle,
  fetchAllFinanceData,
  saveFinanceSettings,
  saveExpense,
  deleteExpense,
  saveIncome,
  deleteIncome,
  saveMonthlyBudget,
  saveSavingsAccount,
  deleteSavingsAccount,
  saveSavingsTransaction,
  deleteSavingsTransaction,
  saveSavingsGoal,
  deleteSavingsGoal,
  saveGroceryItem,
  deleteGroceryItem,
  applyStarterBudgetTemplate,
  applyStarterGroceryTemplate,
} from '../services/financeFirebaseService';
import {
  getCurrentMonthKey,
  calculateDailyExpenseTotal,
  calculateMonthlyExpenseTotal,
  calculateMonthlyIncomeTotal,
  calculateMonthlyBudgetSummary,
  calculateSavingsSummary,
  calculateSavingsAccountBalances,
  calculateSavingsGoalProgress,
  calculateGrocerySummary,
  buildUnifiedTransactionLedger,
  calculateLedgerCashFlowSummary,
} from '../utils/financeCalculations';
import { getLocalDateKey } from '../../../lib/dateUtils';

export function useFinanceData(userId: string | undefined) {
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getCurrentMonthKey());
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [settings, setSettings] = useState<FinanceSettings>(() => ({
    userId: userId || '',
    ...DEFAULT_FINANCE_SETTINGS,
    updatedAt: new Date().toISOString(),
  }));
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [income, setIncome] = useState<IncomeRecord[]>([]);
  const [budgets, setBudgets] = useState<MonthlyBudget[]>([]);
  const [savingsAccounts, setSavingsAccounts] = useState<SavingsAccount[]>([]);
  const [savingsTransactions, setSavingsTransactions] = useState<SavingsTransaction[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [groceryItems, setGroceryItems] = useState<GroceryItem[]>([]);

  // Duplicate submission guard ref
  const inFlightKeysRef = useRef<Set<string>>(new Set());

  const runGuarded = useCallback(async <T,>(key: string, fn: () => Promise<T>): Promise<T | null> => {
    if (inFlightKeysRef.current.has(key)) return null;
    inFlightKeysRef.current.add(key);
    setError(null);
    try {
      return await fn();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to save financial record. Please try again.';
      setError(message);
      throw err;
    } finally {
      inFlightKeysRef.current.delete(key);
    }
  }, []);

  // Load cached data immediately, then hydrate from Firestore
  useEffect(() => {
    if (!userId) {
      setExpenses([]);
      setIncome([]);
      setBudgets([]);
      setSavingsAccounts([]);
      setSavingsTransactions([]);
      setSavingsGoals([]);
      setGroceryItems([]);
      return;
    }

    let cancelled = false;
    const cached = getCachedFinanceBundle(userId);
    setSettings(cached.settings);
    setExpenses(cached.expenses);
    setIncome(cached.income);
    setBudgets(cached.budgets);
    setSavingsAccounts(cached.savingsAccounts);
    setSavingsTransactions(cached.savingsTransactions);
    setSavingsGoals(cached.savingsGoals);
    setGroceryItems(cached.groceryItems);

    setIsLoading(true);
    fetchAllFinanceData(userId)
      .then((bundle) => {
        if (cancelled) return;
        setSettings(bundle.settings);
        setExpenses(bundle.expenses);
        setIncome(bundle.income);
        setBudgets(bundle.budgets);
        setSavingsAccounts(bundle.savingsAccounts);
        setSavingsTransactions(bundle.savingsTransactions);
        setSavingsGoals(bundle.savingsGoals);
        setGroceryItems(bundle.groceryItems);
      })
      .catch((err) => {
        if (cancelled) return;
        console.warn('Finance data fetch notice:', err);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const todayDate = getLocalDateKey();
  const currentMonthKey = getCurrentMonthKey();

  const customCategories = useMemo(
    () => (Array.isArray(settings.customCategories) ? settings.customCategories : []),
    [settings.customCategories]
  );

  const allExpenseCategories = useMemo(
    () => getAllExpenseCategories(customCategories),
    [customCategories]
  );

  // Active budget for selectedMonth
  const activeBudget = useMemo(() => {
    return budgets.find((b) => b.month === selectedMonth) || null;
  }, [budgets, selectedMonth]);

  // Current month budget for Overview
  const currentMonthBudget = useMemo(() => {
    return budgets.find((b) => b.month === currentMonthKey) || null;
  }, [budgets, currentMonthKey]);

  const todayExpensesTotal = useMemo(
    () => calculateDailyExpenseTotal(expenses, todayDate),
    [expenses, todayDate]
  );

  const selectedMonthExpensesTotal = useMemo(
    () => calculateMonthlyExpenseTotal(expenses, selectedMonth),
    [expenses, selectedMonth]
  );

  const selectedMonthIncomeTotal = useMemo(
    () => calculateMonthlyIncomeTotal(income, selectedMonth),
    [income, selectedMonth]
  );

  const budgetSummary = useMemo(
    () => calculateMonthlyBudgetSummary(activeBudget, expenses, selectedMonth, allExpenseCategories),
    [activeBudget, expenses, selectedMonth, allExpenseCategories]
  );

  const currentMonthBudgetSummary = useMemo(
    () =>
      calculateMonthlyBudgetSummary(
        currentMonthBudget,
        expenses,
        currentMonthKey,
        allExpenseCategories
      ),
    [currentMonthBudget, expenses, currentMonthKey, allExpenseCategories]
  );

  const savingsSummary = useMemo(
    () =>
      calculateSavingsSummary(
        settings.openingSavingsBalance || 0,
        savingsTransactions,
        selectedMonth,
        settings.monthlySavingsTarget || 0,
        savingsAccounts
      ),
    [
      settings.openingSavingsBalance,
      settings.monthlySavingsTarget,
      savingsTransactions,
      selectedMonth,
      savingsAccounts,
    ]
  );

  const currentMonthSavingsSummary = useMemo(
    () =>
      calculateSavingsSummary(
        settings.openingSavingsBalance || 0,
        savingsTransactions,
        currentMonthKey,
        settings.monthlySavingsTarget || 0,
        savingsAccounts
      ),
    [
      settings.openingSavingsBalance,
      settings.monthlySavingsTarget,
      savingsTransactions,
      currentMonthKey,
      savingsAccounts,
    ]
  );

  const savingsAccountsWithBalances = useMemo(
    () =>
      calculateSavingsAccountBalances(
        settings.openingSavingsBalance || 0,
        savingsAccounts,
        savingsTransactions
      ),
    [settings.openingSavingsBalance, savingsAccounts, savingsTransactions]
  );

  const savingsGoalsWithProgress = useMemo(
    () => savingsGoals.map((g) => calculateSavingsGoalProgress(g, savingsTransactions)),
    [savingsGoals, savingsTransactions]
  );

  const grocerySummary = useMemo(
    () =>
      calculateGrocerySummary(
        groceryItems,
        selectedMonth,
        activeBudget?.categoryLimits?.Groceries || settings.monthlyGroceryBudget || 0
      ),
    [groceryItems, selectedMonth, activeBudget, settings.monthlyGroceryBudget]
  );

  const currentMonthGrocerySummary = useMemo(
    () =>
      calculateGrocerySummary(
        groceryItems,
        currentMonthKey,
        currentMonthBudget?.categoryLimits?.Groceries || settings.monthlyGroceryBudget || 0
      ),
    [groceryItems, currentMonthKey, currentMonthBudget, settings.monthlyGroceryBudget]
  );

  const unifiedLedger = useMemo(
    () =>
      buildUnifiedTransactionLedger(
        expenses,
        income,
        savingsTransactions,
        savingsAccounts,
        savingsGoals
      ),
    [expenses, income, savingsTransactions, savingsAccounts, savingsGoals]
  );

  const selectedMonthCashFlow = useMemo(
    () => calculateLedgerCashFlowSummary(unifiedLedger, selectedMonth),
    [unifiedLedger, selectedMonth]
  );

  const currentMonthCashFlow = useMemo(
    () => calculateLedgerCashFlowSummary(unifiedLedger, currentMonthKey),
    [unifiedLedger, currentMonthKey]
  );

  // Mutations
  const updateSettings = useCallback(
    async (updates: Partial<Omit<FinanceSettings, 'userId' | 'updatedAt'>>) => {
      if (!userId) return;
      await runGuarded('save_settings', async () => {
        const saved = await saveFinanceSettings(userId, updates);
        setSettings(saved);
      });
    },
    [userId, runGuarded]
  );

  const addCustomCategory = useCallback(
    async (name: string, color: string) => {
      if (!userId) return;
      const trimmed = name.trim().slice(0, 40);
      if (!trimmed) return;
      const current = Array.isArray(settings.customCategories) ? settings.customCategories : [];
      if (current.length >= 30) {
        setError('Maximum of 30 custom categories reached.');
        return;
      }
      if (allExpenseCategories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
        setError(`Category "${trimmed}" already exists.`);
        return;
      }
      const next: CustomExpenseCategory[] = [
        ...current,
        { id: `cat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, name: trimmed, color },
      ];
      await updateSettings({ customCategories: next });
    },
    [userId, settings.customCategories, allExpenseCategories, updateSettings]
  );

  const removeCustomCategory = useCallback(
    async (categoryId: string) => {
      if (!userId) return;
      const current = Array.isArray(settings.customCategories) ? settings.customCategories : [];
      const next = current.filter((c) => c.id !== categoryId);
      await updateSettings({ customCategories: next });
    },
    [userId, settings.customCategories, updateSettings]
  );

  const upsertExpense = useCallback(
    async (expense: Omit<ExpenseRecord, 'userId' | 'createdAt' | 'updatedAt'> & { createdAt?: string }) => {
      if (!userId) return;
      await runGuarded(`expense_${expense.id}`, async () => {
        const now = new Date().toISOString();
        const saved = await saveExpense(userId, {
          ...expense,
          userId,
          createdAt: expense.createdAt || now,
          updatedAt: now,
        });
        setExpenses((prev) =>
          [saved, ...prev.filter((e) => e.id !== saved.id)].sort(
            (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
          )
        );
      });
    },
    [userId, runGuarded]
  );

  const removeExpense = useCallback(
    async (expenseId: string) => {
      if (!userId) return;
      await runGuarded(`del_expense_${expenseId}`, async () => {
        await deleteExpense(userId, expenseId);
        setExpenses((prev) => prev.filter((e) => e.id !== expenseId));
      });
    },
    [userId, runGuarded]
  );

  const upsertIncome = useCallback(
    async (inc: Omit<IncomeRecord, 'userId' | 'createdAt' | 'updatedAt'> & { createdAt?: string }) => {
      if (!userId) return;
      await runGuarded(`income_${inc.id}`, async () => {
        const now = new Date().toISOString();
        const saved = await saveIncome(userId, {
          ...inc,
          userId,
          createdAt: inc.createdAt || now,
          updatedAt: now,
        });
        setIncome((prev) =>
          [saved, ...prev.filter((i) => i.id !== saved.id)].sort(
            (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
          )
        );
      });
    },
    [userId, runGuarded]
  );

  const removeIncome = useCallback(
    async (incomeId: string) => {
      if (!userId) return;
      await runGuarded(`del_income_${incomeId}`, async () => {
        await deleteIncome(userId, incomeId);
        setIncome((prev) => prev.filter((i) => i.id !== incomeId));
      });
    },
    [userId, runGuarded]
  );

  const upsertBudget = useCallback(
    async (budget: Omit<MonthlyBudget, 'userId' | 'updatedAt'>) => {
      if (!userId) return;
      await runGuarded(`budget_${budget.month}`, async () => {
        const saved = await saveMonthlyBudget(userId, {
          ...budget,
          userId,
          updatedAt: new Date().toISOString(),
        });
        setBudgets((prev) => [saved, ...prev.filter((b) => b.id !== saved.id && b.month !== saved.month)]);
      });
    },
    [userId, runGuarded]
  );

  const upsertSavingsAccount = useCallback(
    async (
      account: Omit<SavingsAccount, 'userId' | 'createdAt' | 'updatedAt'> & { createdAt?: string }
    ) => {
      if (!userId) return;
      await runGuarded(`savacc_${account.id}`, async () => {
        const now = new Date().toISOString();
        const saved = await saveSavingsAccount(userId, {
          ...account,
          userId,
          createdAt: account.createdAt || now,
          updatedAt: now,
        });
        setSavingsAccounts((prev) => [saved, ...prev.filter((a) => a.id !== saved.id)]);
      });
    },
    [userId, runGuarded]
  );

  const removeSavingsAccount = useCallback(
    async (accountId: string) => {
      if (!userId) return;
      await runGuarded(`del_savacc_${accountId}`, async () => {
        await deleteSavingsAccount(userId, accountId);
        setSavingsAccounts((prev) => prev.filter((a) => a.id !== accountId));
      });
    },
    [userId, runGuarded]
  );

  const addSavingsTransaction = useCallback(
    async (tx: Omit<SavingsTransaction, 'userId' | 'createdAt'> & { createdAt?: string }) => {
      if (!userId) return;
      await runGuarded(`savtx_${tx.id}`, async () => {
        const saved = await saveSavingsTransaction(userId, {
          ...tx,
          userId,
          createdAt: tx.createdAt || new Date().toISOString(),
        });
        setSavingsTransactions((prev) =>
          [saved, ...prev.filter((t) => t.id !== saved.id)].sort(
            (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
          )
        );
      });
    },
    [userId, runGuarded]
  );

  const removeSavingsTransaction = useCallback(
    async (txId: string) => {
      if (!userId) return;
      await runGuarded(`del_savtx_${txId}`, async () => {
        await deleteSavingsTransaction(userId, txId);
        setSavingsTransactions((prev) => prev.filter((t) => t.id !== txId));
      });
    },
    [userId, runGuarded]
  );

  const upsertSavingsGoal = useCallback(
    async (goal: Omit<SavingsGoal, 'userId' | 'createdAt' | 'updatedAt'> & { createdAt?: string }) => {
      if (!userId) return;
      await runGuarded(`savgoal_${goal.id}`, async () => {
        const now = new Date().toISOString();
        const saved = await saveSavingsGoal(userId, {
          ...goal,
          userId,
          createdAt: goal.createdAt || now,
          updatedAt: now,
        });
        setSavingsGoals((prev) => [saved, ...prev.filter((g) => g.id !== saved.id)]);
      });
    },
    [userId, runGuarded]
  );

  const removeSavingsGoal = useCallback(
    async (goalId: string) => {
      if (!userId) return;
      await runGuarded(`del_savgoal_${goalId}`, async () => {
        await deleteSavingsGoal(userId, goalId);
        setSavingsGoals((prev) => prev.filter((g) => g.id !== goalId));
      });
    },
    [userId, runGuarded]
  );

  const upsertGroceryItem = useCallback(
    async (item: Omit<GroceryItem, 'userId' | 'createdAt' | 'updatedAt'> & { createdAt?: string }) => {
      if (!userId) return;
      await runGuarded(`groc_${item.id}`, async () => {
        const now = new Date().toISOString();
        const saved = await saveGroceryItem(userId, {
          ...item,
          userId,
          createdAt: item.createdAt || now,
          updatedAt: now,
        });
        setGroceryItems((prev) => [saved, ...prev.filter((g) => g.id !== saved.id)]);
      });
    },
    [userId, runGuarded]
  );

  const removeGroceryItem = useCallback(
    async (itemId: string) => {
      if (!userId) return;
      await runGuarded(`del_groc_${itemId}`, async () => {
        await deleteGroceryItem(userId, itemId);
        setGroceryItems((prev) => prev.filter((g) => g.id !== itemId));
      });
    },
    [userId, runGuarded]
  );

  const handleApplyStarterBudget = useCallback(async () => {
    if (!userId) return;
    await runGuarded(`starter_budget_${selectedMonth}`, async () => {
      const { settings: s, budget: b } = await applyStarterBudgetTemplate(userId, selectedMonth);
      setSettings(s);
      setBudgets((prev) => [b, ...prev.filter((item) => item.id !== b.id && item.month !== b.month)]);
    });
  }, [userId, selectedMonth, runGuarded]);

  const handleApplyStarterGroceries = useCallback(async () => {
    if (!userId) return;
    await runGuarded(`starter_groc_${selectedMonth}`, async () => {
      const created = await applyStarterGroceryTemplate(userId, selectedMonth);
      setGroceryItems((prev) => [...created, ...prev]);
    });
  }, [userId, selectedMonth, runGuarded]);

  return {
    selectedMonth,
    setSelectedMonth,
    isLoading,
    error,
    setError,
    settings,
    customCategories,
    allExpenseCategories,
    expenses,
    income,
    budgets,
    activeBudget,
    savingsAccounts,
    savingsAccountsWithBalances,
    savingsTransactions,
    savingsGoals,
    savingsGoalsWithProgress,
    groceryItems,
    unifiedLedger,
    // Computed summaries
    todayDate,
    todayExpensesTotal,
    selectedMonthExpensesTotal,
    selectedMonthIncomeTotal,
    selectedMonthCashFlow,
    currentMonthCashFlow,
    budgetSummary,
    currentMonthBudgetSummary,
    savingsSummary,
    currentMonthSavingsSummary,
    grocerySummary,
    currentMonthGrocerySummary,
    // Mutations
    updateSettings,
    addCustomCategory,
    removeCustomCategory,
    upsertExpense,
    removeExpense,
    upsertIncome,
    removeIncome,
    upsertBudget,
    upsertSavingsAccount,
    removeSavingsAccount,
    addSavingsTransaction,
    removeSavingsTransaction,
    upsertSavingsGoal,
    removeSavingsGoal,
    upsertGroceryItem,
    removeGroceryItem,
    handleApplyStarterBudget,
    handleApplyStarterGroceries,
  };
}
