import assert from 'node:assert/strict';
import {
  formatINR,
  calculateDailyExpenseTotal,
  calculateMonthlyExpenseTotal,
  calculateMonthlyIncomeTotal,
  calculateCategoryBreakdown,
  calculateMonthlyBudgetSummary,
  calculateSavingsSummary,
  calculateSavingsGoalProgress,
  calculateGrocerySummary,
  calculateDailyExpenseTrend,
  calculateWeeklySpending,
  calculateMonthlyComparison,
  calculateSavingsGrowthCurve,
} from '../utils/financeCalculations';
import {
  BACHELOR_LIFE_STARTER_TEMPLATE,
  DEFAULT_FINANCE_SETTINGS,
  ExpenseRecord,
  GroceryItem,
  IncomeRecord,
  MonthlyBudget,
  SavingsGoal,
  SavingsTransaction,
} from '../types';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void) {
  try {
    fn();
    console.log(`  ✓ ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ ${name}`);
    console.error(err);
    failed++;
  }
}

console.log('\nRunning Money Management & Accounting Unit Tests...\n');

// 1. INR Formatting
test('formats INR currency using Indian grouping system', () => {
  assert.equal(formatINR(0), '₹0');
  assert.equal(formatINR(8000), '₹8,000');
  assert.equal(formatINR(125450), '₹1,25,450');
  assert.equal(formatINR(1250.5), '₹1,250.5');
  assert.equal(formatINR(-450), '-₹450');
  assert.equal(formatINR(null), '₹0');
});

// 2. Default settings never hardcode ₹8,000
test('DEFAULT_FINANCE_SETTINGS starts cleanly at 0 (never hardcodes ₹8,000)', () => {
  assert.equal(DEFAULT_FINANCE_SETTINGS.monthlyAllowance, 0);
  assert.equal(DEFAULT_FINANCE_SETTINGS.monthlySavingsTarget, 0);
  assert.equal(DEFAULT_FINANCE_SETTINGS.openingSavingsBalance, 0);
  assert.equal(DEFAULT_FINANCE_SETTINGS.monthlyGroceryBudget, 0);
  assert.equal(DEFAULT_FINANCE_SETTINGS.starterTemplateApplied, false);
});

// 3. Optional starter template sums accurately (₹6,000 planned expenses + ₹2,000 savings = ₹8,000)
test('BACHELOR_LIFE_STARTER_TEMPLATE category limits sum to ₹6,000 + ₹2,000 savings target = ₹8,000', () => {
  const sumCategories = Object.values(BACHELOR_LIFE_STARTER_TEMPLATE.categoryLimits).reduce(
    (s, v) => s + (v || 0),
    0
  );
  assert.equal(sumCategories, 6000);
  assert.equal(BACHELOR_LIFE_STARTER_TEMPLATE.totalExpenseBudget, 6000);
  assert.equal(BACHELOR_LIFE_STARTER_TEMPLATE.monthlySavingsTarget, 2000);
  assert.equal(
    BACHELOR_LIFE_STARTER_TEMPLATE.totalExpenseBudget +
      BACHELOR_LIFE_STARTER_TEMPLATE.monthlySavingsTarget,
    BACHELOR_LIFE_STARTER_TEMPLATE.monthlyAllowance
  );
});

const sampleExpenses: ExpenseRecord[] = [
  {
    id: 'e1',
    userId: 'u1',
    title: 'Room Rent',
    amount: 2700,
    category: 'Rent',
    date: '2026-11-02',
    paymentMethod: 'UPI',
    createdAt: '2026-11-02T08:00:00Z',
    updatedAt: '2026-11-02T08:00:00Z',
  },
  {
    id: 'e2',
    userId: 'u1',
    title: 'Rice & Dal',
    amount: 650,
    category: 'Groceries',
    date: '2026-11-05',
    paymentMethod: 'UPI',
    createdAt: '2026-11-05T10:00:00Z',
    updatedAt: '2026-11-05T10:00:00Z',
  },
  {
    id: 'e3',
    userId: 'u1',
    title: 'Lunch',
    amount: 120,
    category: 'Food',
    date: '2026-11-05',
    paymentMethod: 'Cash',
    createdAt: '2026-11-05T13:00:00Z',
    updatedAt: '2026-11-05T13:00:00Z',
  },
  {
    id: 'e4',
    userId: 'u1',
    title: 'Electricity Bill',
    amount: 45,
    category: 'Electricity',
    date: '2026-11-12',
    paymentMethod: 'UPI',
    createdAt: '2026-11-12T09:00:00Z',
    updatedAt: '2026-11-12T09:00:00Z',
  },
  {
    id: 'e5',
    userId: 'u1',
    title: 'Previous Month Food',
    amount: 500,
    category: 'Food',
    date: '2026-10-20',
    paymentMethod: 'UPI',
    createdAt: '2026-10-20T09:00:00Z',
    updatedAt: '2026-10-20T09:00:00Z',
  },
];

// 4. Daily & Monthly Expense totals
test('computes accurate daily and monthly expense totals', () => {
  assert.equal(calculateDailyExpenseTotal(sampleExpenses, '2026-11-05'), 770);
  assert.equal(calculateDailyExpenseTotal(sampleExpenses, '2026-11-01'), 0);
  assert.equal(calculateMonthlyExpenseTotal(sampleExpenses, '2026-11'), 3515);
  assert.equal(calculateMonthlyExpenseTotal(sampleExpenses, '2026-10'), 500);
});

// 5. Monthly Income totals
test('computes accurate monthly income totals', () => {
  const incomes: IncomeRecord[] = [
    {
      id: 'i1',
      userId: 'u1',
      source: 'Home Allowance',
      type: 'Monthly Allowance',
      amount: 8000,
      date: '2026-11-01',
      createdAt: '2026-11-01T08:00:00Z',
      updatedAt: '2026-11-01T08:00:00Z',
    },
    {
      id: 'i2',
      userId: 'u1',
      source: 'Freelance Task',
      type: 'Other Income',
      amount: 1500,
      date: '2026-11-10',
      createdAt: '2026-11-10T08:00:00Z',
      updatedAt: '2026-11-10T08:00:00Z',
    },
  ];
  assert.equal(calculateMonthlyIncomeTotal(incomes, '2026-11'), 9500);
  assert.equal(calculateMonthlyIncomeTotal(incomes, '2026-10'), 0);
});

// 6. Category Breakdown
test('computes sorted category breakdown with percentages', () => {
  const novExpenses = sampleExpenses.filter((e) => e.date.startsWith('2026-11'));
  const breakdown = calculateCategoryBreakdown(novExpenses);
  assert.equal(breakdown[0].category, 'Rent');
  assert.equal(breakdown[0].amount, 2700);
  assert.equal(breakdown[1].category, 'Groceries');
  assert.equal(breakdown[1].amount, 650);
  assert.equal(breakdown.length, 4);
});

// 7. Budget vs Actual & Overspending Alert
test('detects overspending strictly from saved transactions and computes remaining budget', () => {
  const budget: MonthlyBudget = {
    id: 'budget_2026-11',
    userId: 'u1',
    month: '2026-11',
    totalLimit: 6000,
    categoryLimits: {
      Rent: 2700,
      Electricity: 20, // Actual is 45 -> overspent!
      Groceries: 1800,
      Food: 900,
    },
    updatedAt: '2026-11-01T00:00:00Z',
  };

  const summary = calculateMonthlyBudgetSummary(budget, sampleExpenses, '2026-11');
  assert.equal(summary.totalPlanned, 6000);
  assert.equal(summary.totalActual, 3515);
  assert.equal(summary.totalRemaining, 2485);
  assert.equal(summary.isOverBudget, false);
  assert.equal(summary.overspentCategories.length, 1);
  assert.equal(summary.overspentCategories[0].category, 'Electricity');
  assert.equal(summary.overspentCategories[0].remaining, -25);
});

// 8. STRICT SAVINGS ACCOUNTING RULE
test('computes savings balance strictly as opening + deposits - withdrawals (independent of budget)', () => {
  const txs: SavingsTransaction[] = [
    {
      id: 's1',
      userId: 'u1',
      type: 'deposit',
      amount: 2000,
      date: '2026-10-05',
      createdAt: '2026-10-05T08:00:00Z',
    },
    {
      id: 's2',
      userId: 'u1',
      type: 'deposit',
      amount: 2000,
      date: '2026-11-02',
      goalId: 'g1',
      createdAt: '2026-11-02T08:00:00Z',
    },
    {
      id: 's3',
      userId: 'u1',
      type: 'withdrawal',
      amount: 500,
      date: '2026-11-15',
      createdAt: '2026-11-15T08:00:00Z',
    },
  ];

  const summary = calculateSavingsSummary(5000, txs, '2026-11', 2000);
  assert.equal(summary.openingBalance, 5000);
  assert.equal(summary.totalDeposits, 4000);
  assert.equal(summary.totalWithdrawals, 500);
  // 5000 + 4000 - 500 = 8500
  assert.equal(summary.currentBalance, 8500);
  // Month net savings: 2000 - 500 = 1500 out of 2000 target = 75%
  assert.equal(summary.monthNetSavings, 1500);
  assert.equal(summary.targetProgressPercent, 75);
});

// 9. Savings Goal Progress
test('calculates savings goal progress from base amount + linked savings transactions', () => {
  const goal: SavingsGoal = {
    id: 'g1',
    userId: 'u1',
    title: 'Emergency Fund',
    targetAmount: 10000,
    currentAmount: 3000,
    createdAt: '2026-10-01T00:00:00Z',
    updatedAt: '2026-10-01T00:00:00Z',
  };
  const txs: SavingsTransaction[] = [
    {
      id: 's2',
      userId: 'u1',
      type: 'deposit',
      amount: 2000,
      date: '2026-11-02',
      goalId: 'g1',
      createdAt: '2026-11-02T08:00:00Z',
    },
    {
      id: 's_other',
      userId: 'u1',
      type: 'deposit',
      amount: 4000,
      date: '2026-11-03',
      createdAt: '2026-11-03T08:00:00Z',
    },
  ];

  const prog = calculateSavingsGoalProgress(goal, txs);
  assert.equal(prog.savedAmount, 5000);
  assert.equal(prog.remainingAmount, 5000);
  assert.equal(prog.percentComplete, 50);
  assert.equal(prog.isCompleted, false);
});

// 10. Grocery Tracker separation of Estimated vs Actual costs
test('keeps grocery estimated costs strictly separate from actual bought purchase costs', () => {
  const items: GroceryItem[] = [
    {
      id: 'gr1',
      userId: 'u1',
      month: '2026-11',
      name: 'Rice',
      quantity: '5 kg',
      estimatedCost: 300,
      actualCost: 320,
      weekNumber: 1,
      bought: true,
      boughtDate: '2026-11-02',
      createdAt: '2026-11-01T00:00:00Z',
      updatedAt: '2026-11-02T00:00:00Z',
    },
    {
      id: 'gr2',
      userId: 'u1',
      month: '2026-11',
      name: 'Cooking Oil',
      quantity: '1 L',
      estimatedCost: 140,
      actualCost: null,
      weekNumber: 2,
      bought: false,
      createdAt: '2026-11-01T00:00:00Z',
      updatedAt: '2026-11-01T00:00:00Z',
    },
  ];

  const summary = calculateGrocerySummary(items, '2026-11', 1800);
  assert.equal(summary.totalEstimatedCost, 440);
  // Only bought items count toward actual spent!
  assert.equal(summary.totalActualSpent, 320);
  assert.equal(summary.remainingBudget, 1480);
  assert.equal(summary.boughtItems, 1);
  assert.equal(summary.pendingItems, 1);
  assert.equal(summary.varianceFromEstimate, 20);
});

// 11. Analytics Calculations (Daily, Weekly, Monthly Comparison, Savings Growth)
test('computes daily trend, weekly spending, monthly comparison, and savings growth accurately', () => {
  const daily = calculateDailyExpenseTrend(sampleExpenses, '2026-11');
  assert.equal(daily.length, 30); // November has 30 days
  assert.equal(daily[1].amount, 2700); // Nov 2
  assert.equal(daily[4].amount, 770); // Nov 5

  const weekly = calculateWeeklySpending(sampleExpenses, '2026-11');
  assert.equal(weekly[0].amount, 3470); // Week 1: 2700 + 650 + 120
  assert.equal(weekly[0].groceryAmount, 650);
  assert.equal(weekly[1].amount, 45); // Week 2: 45

  const comparison = calculateMonthlyComparison(sampleExpenses, [], [], [], '2026-11', 2);
  assert.equal(comparison.length, 2);
  assert.equal(comparison[0].month, '2026-10');
  assert.equal(comparison[0].expenses, 500);
  assert.equal(comparison[1].month, '2026-11');
  assert.equal(comparison[1].expenses, 3515);

  const curve = calculateSavingsGrowthCurve(1000, [
    {
      id: 't1',
      userId: 'u1',
      type: 'deposit',
      amount: 2000,
      date: '2026-11-01',
      createdAt: '2026-11-01T09:00:00Z',
    },
    {
      id: 't2',
      userId: 'u1',
      type: 'withdrawal',
      amount: 400,
      date: '2026-11-10',
      createdAt: '2026-11-10T09:00:00Z',
    },
  ]);
  assert.equal(curve.length, 2);
  assert.equal(curve[0].balance, 3000);
  assert.equal(curve[1].balance, 2600);
});

console.log(`\nMoney Management Tests: ${passed} passed, ${failed} failed.\n`);
if (failed > 0) {
  process.exit(1);
}
