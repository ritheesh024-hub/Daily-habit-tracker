import {
  ExpenseCategory,
  ExpenseRecord,
  IncomeRecord,
  MonthlyBudget,
  SavingsAccount,
  SavingsGoal,
  SavingsTransaction,
  GroceryItem,
  EXPENSE_CATEGORIES,
  UnifiedLedgerTransaction,
} from '../types';

/**
 * Formats an amount in Indian Rupees (INR) using the en-IN grouping system (e.g., ₹8,000 or ₹1,25,450.50).
 */
export function formatINR(amount: number | null | undefined, showDecimals = false): string {
  const safe = typeof amount === 'number' && isFinite(amount) ? amount : 0;
  const isNegative = safe < 0;
  const absVal = Math.abs(safe);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : absVal % 1 === 0 ? 0 : 2,
  }).format(absVal);
  return `${isNegative ? '-' : ''}₹${formatted}`;
}

/**
 * Extracts YYYY-MM month key from a YYYY-MM-DD date string without timezone shifts.
 */
export function getMonthKey(dateStr: string): string {
  if (!dateStr || dateStr.length < 7) return '';
  return dateStr.slice(0, 7);
}

/**
 * Returns YYYY-MM for a Date object in local time.
 */
export function getCurrentMonthKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/**
 * Returns readable month label like "November 2026" from "2026-11".
 */
export function formatMonthLabel(monthKey: string): string {
  if (!/^\d{4}-\d{2}$/.test(monthKey)) return monthKey;
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

/**
 * Computes total expenses for a specific date (YYYY-MM-DD).
 */
export function calculateDailyExpenseTotal(expenses: ExpenseRecord[], dateStr: string): number {
  return roundCurrency(
    expenses
      .filter((e) => e.date === dateStr && typeof e.amount === 'number' && e.amount > 0)
      .reduce((sum, e) => sum + e.amount, 0)
  );
}

/**
 * Computes total expenses for a specific month (YYYY-MM).
 */
export function calculateMonthlyExpenseTotal(expenses: ExpenseRecord[], monthKey: string): number {
  return roundCurrency(
    expenses
      .filter((e) => getMonthKey(e.date) === monthKey && typeof e.amount === 'number' && e.amount > 0)
      .reduce((sum, e) => sum + e.amount, 0)
  );
}

/**
 * Computes total income for a specific month (YYYY-MM).
 */
export function calculateMonthlyIncomeTotal(incomeRecords: IncomeRecord[], monthKey: string): number {
  return roundCurrency(
    incomeRecords
      .filter((i) => getMonthKey(i.date) === monthKey && typeof i.amount === 'number' && i.amount > 0)
      .reduce((sum, i) => sum + i.amount, 0)
  );
}

/**
 * UNIFIED FINANCIAL TRANSACTION LEDGER (income, expense, transfer)
 * Projects all saved expenses, income, and savings transfers into one chronological ledger.
 */
export function buildUnifiedTransactionLedger(
  expenses: ExpenseRecord[],
  incomeRecords: IncomeRecord[],
  savingsTransactions: SavingsTransaction[],
  savingsAccounts: SavingsAccount[] = [],
  savingsGoals: SavingsGoal[] = []
): UnifiedLedgerTransaction[] {
  const accountMap = new Map<string, string>();
  for (const acc of savingsAccounts) {
    accountMap.set(acc.id, acc.name);
  }
  const goalMap = new Map<string, string>();
  for (const g of savingsGoals) {
    goalMap.set(g.id, g.title);
  }

  const ledger: UnifiedLedgerTransaction[] = [];

  for (const exp of expenses) {
    if (!(exp.amount > 0)) continue;
    ledger.push({
      id: `ledger_exp_${exp.id}`,
      sourceId: exp.id,
      type: 'expense',
      title: exp.title,
      subtitle: `${exp.category} · ${exp.paymentMethod || 'UPI'}`,
      category: exp.category,
      amount: roundCurrency(exp.amount),
      date: exp.date,
      paymentMethod: exp.paymentMethod,
      note: exp.note,
      receiptImage: exp.receiptImage,
      createdAt: exp.createdAt,
      rawExpense: exp,
    });
  }

  for (const inc of incomeRecords) {
    if (!(inc.amount > 0)) continue;
    ledger.push({
      id: `ledger_inc_${inc.id}`,
      sourceId: inc.id,
      type: 'income',
      title: inc.source,
      subtitle: inc.type,
      category: inc.type,
      amount: roundCurrency(inc.amount),
      date: inc.date,
      note: inc.note,
      createdAt: inc.createdAt,
      rawIncome: inc,
    });
  }

  for (const tx of savingsTransactions) {
    if (!(tx.amount > 0)) continue;
    const accountName = tx.accountId ? accountMap.get(tx.accountId) || 'Main Savings' : 'Main Savings';
    const goalName = tx.goalId ? goalMap.get(tx.goalId) : undefined;
    ledger.push({
      id: `ledger_tx_${tx.id}`,
      sourceId: tx.id,
      type: 'transfer',
      direction: tx.type,
      title: tx.type === 'deposit' ? 'Savings Deposit' : 'Savings Withdrawal',
      subtitle: [accountName, goalName].filter(Boolean).join(' · '),
      category: 'Savings Transfer',
      amount: roundCurrency(tx.amount),
      date: tx.date,
      accountName,
      goalName,
      note: tx.note,
      createdAt: tx.createdAt,
      rawSavingsTransaction: tx,
    });
  }

  return ledger.sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
  );
}

/**
 * STRICT LEDGER ACCOUNTING SUMMARY:
 * - Transfers NEVER count as income or expenses.
 * - Savings deposits NEVER count as ordinary expenses.
 * - Net cash flow = totalIncome - totalExpenses.
 */
export interface LedgerCashFlowSummary {
  month: string;
  totalIncome: number;
  totalExpenses: number;
  netCashFlow: number;
  savingsDeposits: number;
  savingsWithdrawals: number;
  netSavingsTransfers: number;
  unallocatedCash: number;
}

export function calculateLedgerCashFlowSummary(
  ledger: UnifiedLedgerTransaction[],
  monthKey: string
): LedgerCashFlowSummary {
  let totalIncome = 0;
  let totalExpenses = 0;
  let savingsDeposits = 0;
  let savingsWithdrawals = 0;

  for (const entry of ledger) {
    if (getMonthKey(entry.date) !== monthKey || !(entry.amount > 0)) continue;
    if (entry.type === 'income') {
      totalIncome += entry.amount;
    } else if (entry.type === 'expense') {
      totalExpenses += entry.amount;
    } else if (entry.type === 'transfer') {
      if (entry.direction === 'deposit') {
        savingsDeposits += entry.amount;
      } else if (entry.direction === 'withdrawal') {
        savingsWithdrawals += entry.amount;
      }
    }
  }

  totalIncome = roundCurrency(totalIncome);
  totalExpenses = roundCurrency(totalExpenses);
  savingsDeposits = roundCurrency(savingsDeposits);
  savingsWithdrawals = roundCurrency(savingsWithdrawals);

  const netCashFlow = roundCurrency(totalIncome - totalExpenses);
  const netSavingsTransfers = roundCurrency(savingsDeposits - savingsWithdrawals);
  const unallocatedCash = roundCurrency(netCashFlow - netSavingsTransfers);

  return {
    month: monthKey,
    totalIncome,
    totalExpenses,
    netCashFlow,
    savingsDeposits,
    savingsWithdrawals,
    netSavingsTransfers,
    unallocatedCash,
  };
}

/**
 * Computes category-wise expense breakdown for a given list of expenses.
 */
export interface CategorySpendingItem {
  category: ExpenseCategory;
  amount: number;
  count: number;
  percentage: number;
}

export function calculateCategoryBreakdown(expenses: ExpenseRecord[]): CategorySpendingItem[] {
  const total = expenses.reduce((sum, e) => sum + (e.amount > 0 ? e.amount : 0), 0);
  const map = new Map<ExpenseCategory, { amount: number; count: number }>();

  for (const exp of expenses) {
    if (!(exp.amount > 0)) continue;
    const prev = map.get(exp.category) || { amount: 0, count: 0 };
    map.set(exp.category, {
      amount: roundCurrency(prev.amount + exp.amount),
      count: prev.count + 1,
    });
  }

  return Array.from(map.entries())
    .map(([category, data]) => ({
      category,
      amount: data.amount,
      count: data.count,
      percentage: total > 0 ? Math.round((data.amount / total) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

/**
 * Budget vs Actual calculation strictly from actual saved expense transactions.
 * Planned amounts are NEVER mixed into actual totals. Historical transactions are preserved
 * even when custom categories or monthly budgets change.
 */
export interface CategoryBudgetStatus {
  category: ExpenseCategory;
  planned: number;
  actual: number;
  remaining: number;
  percentUsed: number;
  isOverBudget: boolean;
  isNearLimit: boolean;
}

export interface MonthlyBudgetSummary {
  month: string;
  totalPlanned: number;
  totalActual: number;
  totalRemaining: number;
  percentUsed: number;
  isOverBudget: boolean;
  overspentCategories: CategoryBudgetStatus[];
  categories: CategoryBudgetStatus[];
}

export function calculateMonthlyBudgetSummary(
  budget: MonthlyBudget | null | undefined,
  expenses: ExpenseRecord[],
  monthKey: string,
  extraCategories: string[] = []
): MonthlyBudgetSummary {
  const monthExpenses = expenses.filter((e) => getMonthKey(e.date) === monthKey && e.amount > 0);
  const actualByCategory = new Map<string, number>();
  for (const exp of monthExpenses) {
    actualByCategory.set(
      exp.category,
      roundCurrency((actualByCategory.get(exp.category) || 0) + exp.amount)
    );
  }

  const categoryLimits = budget?.categoryLimits || {};
  const categorySum = Object.values(categoryLimits).reduce(
    (sum, val) => sum + (typeof val === 'number' && val > 0 ? val : 0),
    0
  );
  const totalPlanned =
    budget && typeof budget.totalLimit === 'number' && budget.totalLimit > 0
      ? roundCurrency(budget.totalLimit)
      : roundCurrency(categorySum);

  const totalActual = roundCurrency(monthExpenses.reduce((sum, e) => sum + e.amount, 0));
  const totalRemaining = roundCurrency(totalPlanned - totalActual);
  const percentUsed =
    totalPlanned > 0 ? Math.round((totalActual / totalPlanned) * 1000) / 10 : 0;

  // Union of default categories + custom categories + any categories present in budget or historical expenses
  const allCategoryNames: string[] = [...EXPENSE_CATEGORIES];
  const seen = new Set(allCategoryNames);
  for (const cat of [
    ...extraCategories,
    ...Object.keys(categoryLimits),
    ...Array.from(actualByCategory.keys()),
  ]) {
    if (cat && !seen.has(cat)) {
      seen.add(cat);
      allCategoryNames.push(cat);
    }
  }

  const categories: CategoryBudgetStatus[] = allCategoryNames
    .map((category) => {
      const planned = roundCurrency(categoryLimits[category] || 0);
      const actual = roundCurrency(actualByCategory.get(category) || 0);
      const remaining = roundCurrency(planned - actual);
      const pct = planned > 0 ? Math.round((actual / planned) * 1000) / 10 : actual > 0 ? 100 : 0;
      return {
        category,
        planned,
        actual,
        remaining,
        percentUsed: pct,
        isOverBudget: planned > 0 ? actual > planned : false,
        isNearLimit: planned > 0 ? actual <= planned && pct >= 85 : false,
      };
    })
    .filter((c) => c.planned > 0 || c.actual > 0);

  return {
    month: monthKey,
    totalPlanned,
    totalActual,
    totalRemaining,
    percentUsed,
    isOverBudget: totalPlanned > 0 && totalActual > totalPlanned,
    overspentCategories: categories.filter((c) => c.isOverBudget),
    categories,
  };
}

/**
 * STRICT SAVINGS ACCOUNTING RULE:
 * Savings balance = openingSavingsBalance + totalDeposits - totalWithdrawals.
 * Savings deposits are transfers, NEVER ordinary expenses, and savings balance is NEVER
 * calculated merely as remaining monthly budget.
 */
export interface SavingsSummary {
  openingBalance: number;
  totalDeposits: number;
  totalWithdrawals: number;
  currentBalance: number;
  monthDeposits: number;
  monthWithdrawals: number;
  monthNetSavings: number;
  monthlyTarget: number;
  targetProgressPercent: number;
}

export interface SavingsAccountBalance {
  id: string;
  name: string;
  accountType: string;
  isDefaultMain: boolean;
  openingBalance: number;
  deposits: number;
  withdrawals: number;
  currentBalance: number;
  note?: string;
  rawAccount?: SavingsAccount;
}

export function calculateSavingsSummary(
  openingBalance: number,
  transactions: SavingsTransaction[],
  monthKey: string,
  monthlyTarget: number,
  savingsAccounts: SavingsAccount[] = []
): SavingsSummary {
  const safeBaseOpening = openingBalance > 0 && isFinite(openingBalance) ? openingBalance : 0;
  const accountsOpening = savingsAccounts.reduce(
    (sum, acc) => sum + (acc.openingBalance > 0 && isFinite(acc.openingBalance) ? acc.openingBalance : 0),
    0
  );
  const safeOpening = roundCurrency(safeBaseOpening + accountsOpening);

  let totalDeposits = 0;
  let totalWithdrawals = 0;
  let monthDeposits = 0;
  let monthWithdrawals = 0;

  for (const tx of transactions) {
    if (!(tx.amount > 0)) continue;
    const isThisMonth = getMonthKey(tx.date) === monthKey;
    if (tx.type === 'deposit') {
      totalDeposits += tx.amount;
      if (isThisMonth) monthDeposits += tx.amount;
    } else if (tx.type === 'withdrawal') {
      totalWithdrawals += tx.amount;
      if (isThisMonth) monthWithdrawals += tx.amount;
    }
  }

  totalDeposits = roundCurrency(totalDeposits);
  totalWithdrawals = roundCurrency(totalWithdrawals);
  monthDeposits = roundCurrency(monthDeposits);
  monthWithdrawals = roundCurrency(monthWithdrawals);

  const currentBalance = roundCurrency(safeOpening + totalDeposits - totalWithdrawals);
  const monthNetSavings = roundCurrency(monthDeposits - monthWithdrawals);
  const safeTarget = monthlyTarget > 0 && isFinite(monthlyTarget) ? monthlyTarget : 0;
  const targetProgressPercent =
    safeTarget > 0
      ? Math.min(100, Math.max(0, Math.round((monthNetSavings / safeTarget) * 1000) / 10))
      : 0;

  return {
    openingBalance: safeOpening,
    totalDeposits,
    totalWithdrawals,
    currentBalance,
    monthDeposits,
    monthWithdrawals,
    monthNetSavings,
    monthlyTarget: roundCurrency(safeTarget),
    targetProgressPercent,
  };
}

/**
 * Computes individual balances for Main Savings (from settings.openingSavingsBalance + unlinked transfers)
 * and every user-created SavingsAccount.
 */
export function calculateSavingsAccountBalances(
  mainOpeningBalance: number,
  accounts: SavingsAccount[],
  transactions: SavingsTransaction[]
): SavingsAccountBalance[] {
  const knownIds = new Set(accounts.map((a) => a.id));

  let mainDep = 0;
  let mainWith = 0;
  const perAcc = new Map<string, { dep: number; withd: number }>();

  for (const tx of transactions) {
    if (!(tx.amount > 0)) continue;
    const targetId = tx.accountId && knownIds.has(tx.accountId) ? tx.accountId : null;
    if (!targetId) {
      if (tx.type === 'deposit') mainDep += tx.amount;
      else if (tx.type === 'withdrawal') mainWith += tx.amount;
    } else {
      const cur = perAcc.get(targetId) || { dep: 0, withd: 0 };
      if (tx.type === 'deposit') cur.dep += tx.amount;
      else if (tx.type === 'withdrawal') cur.withd += tx.amount;
      perAcc.set(targetId, cur);
    }
  }

  const safeMainOpening = mainOpeningBalance > 0 && isFinite(mainOpeningBalance) ? mainOpeningBalance : 0;
  const mainEntry: SavingsAccountBalance = {
    id: 'main_savings',
    name: 'Main Savings',
    accountType: 'Primary Ledger',
    isDefaultMain: true,
    openingBalance: roundCurrency(safeMainOpening),
    deposits: roundCurrency(mainDep),
    withdrawals: roundCurrency(mainWith),
    currentBalance: roundCurrency(safeMainOpening + mainDep - mainWith),
  };

  const customEntries: SavingsAccountBalance[] = accounts.map((acc) => {
    const flow = perAcc.get(acc.id) || { dep: 0, withd: 0 };
    const open = acc.openingBalance > 0 && isFinite(acc.openingBalance) ? acc.openingBalance : 0;
    return {
      id: acc.id,
      name: acc.name,
      accountType: acc.accountType || 'Bank Savings',
      isDefaultMain: false,
      openingBalance: roundCurrency(open),
      deposits: roundCurrency(flow.dep),
      withdrawals: roundCurrency(flow.withd),
      currentBalance: roundCurrency(open + flow.dep - flow.withd),
      note: acc.note,
      rawAccount: acc,
    };
  });

  return [mainEntry, ...customEntries];
}

/**
 * Computes progress for a Savings Goal combining its base currentAmount + linked savings transactions.
 */
export interface SavingsGoalProgress {
  goal: SavingsGoal;
  savedAmount: number;
  remainingAmount: number;
  percentComplete: number;
  isCompleted: boolean;
}

export function calculateSavingsGoalProgress(
  goal: SavingsGoal,
  transactions: SavingsTransaction[]
): SavingsGoalProgress {
  const linkedNet = transactions
    .filter((t) => t.goalId === goal.id && t.amount > 0)
    .reduce((sum, t) => sum + (t.type === 'deposit' ? t.amount : -t.amount), 0);

  const savedAmount = roundCurrency(Math.max(0, (goal.currentAmount || 0) + linkedNet));
  const remainingAmount = roundCurrency(Math.max(0, goal.targetAmount - savedAmount));
  const percentComplete =
    goal.targetAmount > 0
      ? Math.min(100, Math.round((savedAmount / goal.targetAmount) * 1000) / 10)
      : 0;
  const isCompleted = goal.completed || (goal.targetAmount > 0 && savedAmount >= goal.targetAmount);

  return {
    goal,
    savedAmount,
    remainingAmount,
    percentComplete,
    isCompleted,
  };
}

/**
 * Computes Grocery Tracker totals keeping estimated costs strictly separate from actual costs.
 */
export interface GrocerySummary {
  month: string;
  budget: number;
  totalItems: number;
  boughtItems: number;
  pendingItems: number;
  totalEstimatedCost: number;
  totalActualSpent: number;
  remainingBudget: number;
  varianceFromEstimate: number; // actual - estimated for bought items
}

export function calculateGrocerySummary(
  items: GroceryItem[],
  monthKey: string,
  monthlyGroceryBudget: number
): GrocerySummary {
  const monthItems = items.filter((i) => i.month === monthKey);
  const boughtItemsList = monthItems.filter((i) => i.bought);

  const totalEstimatedCost = roundCurrency(
    monthItems.reduce((sum, i) => sum + (i.estimatedCost > 0 ? i.estimatedCost : 0), 0)
  );
  const totalActualSpent = roundCurrency(
    boughtItemsList.reduce(
      (sum, i) => sum + (typeof i.actualCost === 'number' && i.actualCost >= 0 ? i.actualCost : 0),
      0
    )
  );
  const estimatedForBought = roundCurrency(
    boughtItemsList.reduce((sum, i) => sum + (i.estimatedCost > 0 ? i.estimatedCost : 0), 0)
  );
  const safeBudget = monthlyGroceryBudget > 0 ? roundCurrency(monthlyGroceryBudget) : 0;

  return {
    month: monthKey,
    budget: safeBudget,
    totalItems: monthItems.length,
    boughtItems: boughtItemsList.length,
    pendingItems: monthItems.length - boughtItemsList.length,
    totalEstimatedCost,
    totalActualSpent,
    remainingBudget: roundCurrency(safeBudget - totalActualSpent),
    varianceFromEstimate: roundCurrency(totalActualSpent - estimatedForBought),
  };
}

/**
 * Analytics: Daily expense trend for a selected month (all days with spending or full month window).
 */
export interface DailyTrendPoint {
  date: string;
  dayLabel: string;
  amount: number;
}

export function calculateDailyExpenseTrend(
  expenses: ExpenseRecord[],
  monthKey: string
): DailyTrendPoint[] {
  if (!/^\d{4}-\d{2}$/.test(monthKey)) return [];
  const [year, month] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();

  const byDate = new Map<string, number>();
  for (const exp of expenses) {
    if (getMonthKey(exp.date) !== monthKey || !(exp.amount > 0)) continue;
    byDate.set(exp.date, roundCurrency((byDate.get(exp.date) || 0) + exp.amount));
  }

  const points: DailyTrendPoint[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const dayStr = String(d).padStart(2, '0');
    const fullDate = `${monthKey}-${dayStr}`;
    points.push({
      date: fullDate,
      dayLabel: String(d),
      amount: byDate.get(fullDate) || 0,
    });
  }
  return points;
}

/**
 * Analytics: Weekly spending breakdown within a month (W1: 1-7, W2: 8-14, W3: 15-21, W4: 22-end).
 */
export interface WeeklySpendingPoint {
  label: string;
  amount: number;
  groceryAmount: number;
}

export function calculateWeeklySpending(
  expenses: ExpenseRecord[],
  monthKey: string
): WeeklySpendingPoint[] {
  const buckets: WeeklySpendingPoint[] = [
    { label: 'Week 1', amount: 0, groceryAmount: 0 },
    { label: 'Week 2', amount: 0, groceryAmount: 0 },
    { label: 'Week 3', amount: 0, groceryAmount: 0 },
    { label: 'Week 4', amount: 0, groceryAmount: 0 },
  ];

  for (const exp of expenses) {
    if (getMonthKey(exp.date) !== monthKey || !(exp.amount > 0)) continue;
    const day = parseInt(exp.date.slice(8, 10), 10);
    const idx = day <= 7 ? 0 : day <= 14 ? 1 : day <= 21 ? 2 : 3;
    buckets[idx].amount = roundCurrency(buckets[idx].amount + exp.amount);
    if (exp.category === 'Groceries') {
      buckets[idx].groceryAmount = roundCurrency(buckets[idx].groceryAmount + exp.amount);
    }
  }

  return buckets;
}

/**
 * Analytics: Multi-month comparison (Income vs Expenses vs Grocery vs Net Savings).
 */
export interface MonthlyComparisonPoint {
  month: string;
  shortLabel: string;
  income: number;
  expenses: number;
  groceries: number;
  netSavingsTransfer: number;
}

export function calculateMonthlyComparison(
  expenses: ExpenseRecord[],
  incomeRecords: IncomeRecord[],
  savingsTransactions: SavingsTransaction[],
  groceryItems: GroceryItem[],
  endMonthKey: string,
  monthCount = 6
): MonthlyComparisonPoint[] {
  if (!/^\d{4}-\d{2}$/.test(endMonthKey)) return [];
  const [endY, endM] = endMonthKey.split('-').map(Number);

  const months: string[] = [];
  for (let i = monthCount - 1; i >= 0; i--) {
    const d = new Date(endY, endM - 1 - i, 1);
    months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }

  return months.map((m) => {
    const [y, mon] = m.split('-').map(Number);
    const shortLabel = new Date(y, mon - 1, 1).toLocaleDateString('en-IN', { month: 'short' });
    const income = calculateMonthlyIncomeTotal(incomeRecords, m);
    const monthExps = expenses.filter((e) => getMonthKey(e.date) === m && e.amount > 0);
    const expTotal = roundCurrency(monthExps.reduce((s, e) => s + e.amount, 0));
    const expGrocery = roundCurrency(
      monthExps.filter((e) => e.category === 'Groceries').reduce((s, e) => s + e.amount, 0)
    );
    const checklistGrocery = roundCurrency(
      groceryItems
        .filter((g) => g.month === m && g.bought && typeof g.actualCost === 'number' && g.actualCost > 0)
        .reduce((s, g) => s + (g.actualCost || 0), 0)
    );
    // Use grocery expense transactions if recorded, otherwise actual bought grocery checklist items
    const groceries = expGrocery > 0 ? expGrocery : checklistGrocery;
    const netSavingsTransfer = roundCurrency(
      savingsTransactions
        .filter((t) => getMonthKey(t.date) === m && t.amount > 0)
        .reduce((s, t) => s + (t.type === 'deposit' ? t.amount : -t.amount), 0)
    );

    return {
      month: m,
      shortLabel,
      income,
      expenses: expTotal,
      groceries,
      netSavingsTransfer,
    };
  });
}

/**
 * Analytics: Cumulative savings growth curve across chronological savings transactions.
 */
export interface SavingsGrowthPoint {
  date: string;
  label: string;
  balance: number;
}

export function calculateSavingsGrowthCurve(
  openingBalance: number,
  transactions: SavingsTransaction[]
): SavingsGrowthPoint[] {
  const sorted = [...transactions]
    .filter((t) => t.amount > 0)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));

  let running = roundCurrency(openingBalance > 0 ? openingBalance : 0);
  const byDate = new Map<string, number>();

  for (const tx of sorted) {
    running = roundCurrency(running + (tx.type === 'deposit' ? tx.amount : -tx.amount));
    byDate.set(tx.date, running);
  }

  return Array.from(byDate.entries()).map(([date, balance]) => ({
    date,
    label: date.slice(5), // MM-DD
    balance,
  }));
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
