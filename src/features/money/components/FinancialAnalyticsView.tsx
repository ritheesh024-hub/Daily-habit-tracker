import React, { useState, useMemo } from 'react';
import { BarChart3, TrendingUp, PieChart } from 'lucide-react';
import {
  CustomExpenseCategory,
  ExpenseRecord,
  FinanceSettings,
  GroceryItem,
  IncomeRecord,
  SavingsAccount,
  SavingsTransaction,
  getCategoryColor,
} from '../types';
import {
  MonthlyBudgetSummary,
  calculateCategoryBreakdown,
  calculateDailyExpenseTrend,
  calculateMonthlyComparison,
  calculateSavingsGrowthCurve,
  calculateWeeklySpending,
  formatINR,
  formatMonthLabel,
  getMonthKey,
} from '../utils/financeCalculations';

interface FinancialAnalyticsViewProps {
  selectedMonth: string;
  settings: FinanceSettings;
  expenses: ExpenseRecord[];
  incomeRecords: IncomeRecord[];
  savingsAccounts?: SavingsAccount[];
  savingsTransactions: SavingsTransaction[];
  groceryItems: GroceryItem[];
  budgetSummary: MonthlyBudgetSummary;
  customCategories?: CustomExpenseCategory[];
}

export const FinancialAnalyticsView: React.FC<FinancialAnalyticsViewProps> = ({
  selectedMonth,
  settings,
  expenses,
  incomeRecords,
  savingsAccounts = [],
  savingsTransactions,
  groceryItems,
  budgetSummary,
  customCategories = [],
}) => {
  const [rangeMonths, setRangeMonths] = useState<3 | 6>(6);

  const monthExpenses = useMemo(
    () => expenses.filter((e) => getMonthKey(e.date) === selectedMonth && e.amount > 0),
    [expenses, selectedMonth]
  );

  const dailyTrend = useMemo(
    () => calculateDailyExpenseTrend(expenses, selectedMonth),
    [expenses, selectedMonth]
  );

  const weeklySpending = useMemo(
    () => calculateWeeklySpending(expenses, selectedMonth),
    [expenses, selectedMonth]
  );

  const categoryBreakdown = useMemo(
    () => calculateCategoryBreakdown(monthExpenses),
    [monthExpenses]
  );

  const monthlyComparison = useMemo(
    () =>
      calculateMonthlyComparison(
        expenses,
        incomeRecords,
        savingsTransactions,
        groceryItems,
        selectedMonth,
        rangeMonths
      ),
    [expenses, incomeRecords, savingsTransactions, groceryItems, selectedMonth, rangeMonths]
  );

  const totalOpeningSavings = useMemo(() => {
    const base = settings.openingSavingsBalance > 0 ? settings.openingSavingsBalance : 0;
    const accOpening = savingsAccounts.reduce(
      (sum, a) => sum + (a.openingBalance > 0 ? a.openingBalance : 0),
      0
    );
    return Math.round((base + accOpening) * 100) / 100;
  }, [settings.openingSavingsBalance, savingsAccounts]);

  const savingsCurve = useMemo(
    () => calculateSavingsGrowthCurve(totalOpeningSavings, savingsTransactions),
    [totalOpeningSavings, savingsTransactions]
  );

  const maxDailyAmount = useMemo(
    () => Math.max(1, ...dailyTrend.map((d) => d.amount)),
    [dailyTrend]
  );
  const hasDailySpend = useMemo(() => dailyTrend.some((d) => d.amount > 0), [dailyTrend]);

  const maxWeeklyAmount = useMemo(
    () => Math.max(1, ...weeklySpending.map((w) => w.amount)),
    [weeklySpending]
  );

  const maxMonthlyBar = useMemo(
    () => Math.max(1, ...monthlyComparison.flatMap((m) => [m.income, m.expenses])),
    [monthlyComparison]
  );
  const hasMonthlyData = useMemo(
    () => monthlyComparison.some((m) => m.income > 0 || m.expenses > 0 || m.groceries > 0),
    [monthlyComparison]
  );

  const maxGroceryTrend = useMemo(
    () => Math.max(1, ...monthlyComparison.map((m) => m.groceries)),
    [monthlyComparison]
  );

  // SVG polyline points for savings growth curve
  const savingsSvgData = useMemo(() => {
    if (savingsCurve.length === 0) return null;
    const width = 560;
    const height = 160;
    const padX = 16;
    const padY = 18;
    const values = savingsCurve.map((p) => p.balance);
    const minVal = Math.min(0, ...values);
    const maxVal = Math.max(1, ...values);
    const span = Math.max(1, maxVal - minVal);

    const coords = savingsCurve.map((pt, idx) => {
      const x =
        savingsCurve.length === 1
          ? width / 2
          : padX + (idx / (savingsCurve.length - 1)) * (width - padX * 2);
      const y = height - padY - ((pt.balance - minVal) / span) * (height - padY * 2);
      return { ...pt, x, y };
    });

    const polyline = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const areaPath =
      coords.length > 1
        ? `M ${coords[0].x.toFixed(1)} ${height - padY} ` +
          coords.map((c) => `L ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ') +
          ` L ${coords[coords.length - 1].x.toFixed(1)} ${height - padY} Z`
        : '';

    return { width, height, coords, polyline, areaPath };
  }, [savingsCurve]);

  return (
    <div id="financial-analytics-view" className="space-y-6">
      {/* Analytics Header & Multi-Month Range Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Financial Analytics · {formatMonthLabel(selectedMonth)}
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            All charts are computed exclusively from your saved expenses, income, grocery, and savings records.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-0.5 self-start">
          {([3, 6] as const).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRangeMonths(n)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                rangeMonths === n
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              Last {n} Months
            </button>
          ))}
        </div>
      </div>

      {/* 1. Daily Expense Trend (Selected Month) */}
      <section className="p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Daily Expense Trend
            </h4>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Day-by-day spending in {formatMonthLabel(selectedMonth)}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums font-semibold text-zinc-900 dark:text-zinc-100">
            {formatINR(budgetSummary.totalActual)} total
          </span>
        </div>

        {!hasDailySpend ? (
          <div className="py-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
            No expenses recorded in {formatMonthLabel(selectedMonth)} yet.
          </div>
        ) : (
          <div className="space-y-2">
            <div className="h-36 flex items-end gap-1 pt-2">
              {dailyTrend.map((pt) => {
                const heightPct = pt.amount > 0 ? Math.max(6, (pt.amount / maxDailyAmount) * 100) : 0;
                return (
                  <div
                    key={pt.date}
                    title={`${pt.date}: ${formatINR(pt.amount)}`}
                    className="flex-1 h-full flex flex-col justify-end group relative"
                  >
                    <div
                      className={`w-full rounded-t-sm transition-all ${
                        pt.amount > 0
                          ? 'bg-zinc-900 dark:bg-zinc-100 group-hover:bg-emerald-500'
                          : 'bg-zinc-100 dark:bg-zinc-800/50 h-[2px]'
                      }`}
                      style={pt.amount > 0 ? { height: `${heightPct}%` } : undefined}
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-zinc-400">
              <span>Day 1</span>
              <span>Day 10</span>
              <span>Day 20</span>
              <span>Day {dailyTrend.length}</span>
            </div>
          </div>
        )}
      </section>

      {/* 2. Weekly Spending & Category Breakdown (2-column desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Weekly Spending */}
        <section className="p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 space-y-4">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-zinc-500" />
            <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Weekly Spending Breakdown
            </h4>
          </div>

          {!hasDailySpend ? (
            <p className="py-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
              Weekly totals will appear once expenses are added.
            </p>
          ) : (
            <div className="space-y-3">
              {weeklySpending.map((w) => {
                const pct = (w.amount / maxWeeklyAmount) * 100;
                return (
                  <div key={w.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-zinc-700 dark:text-zinc-300">{w.label}</span>
                      <span className="font-mono tabular-nums font-semibold text-zinc-900 dark:text-zinc-100">
                        {formatINR(w.amount)}
                        {w.groceryAmount > 0 && (
                          <span className="text-zinc-400 font-normal">
                            {' '}
                            · Groceries {formatINR(w.groceryAmount)}
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-zinc-900 dark:bg-zinc-100 transition-all"
                        style={{ width: `${w.amount > 0 ? Math.max(4, pct) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Category Breakdown */}
        <section className="p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 space-y-4">
          <div className="flex items-center gap-2">
            <PieChart className="w-4 h-4 text-zinc-500" />
            <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Category Breakdown
            </h4>
          </div>

          {categoryBreakdown.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
              No categorized expenses recorded for {formatMonthLabel(selectedMonth)}.
            </p>
          ) : (
            <div className="space-y-3">
              {categoryBreakdown.map((item) => (
                <div key={item.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: getCategoryColor(item.category, customCategories) }}
                      />
                      <span className="font-medium text-zinc-800 dark:text-zinc-200 truncate">
                        {item.category}
                      </span>
                      <span className="text-zinc-400 font-mono tabular-nums">
                        · {item.count}
                      </span>
                    </div>
                    <span className="font-mono tabular-nums font-semibold text-zinc-900 dark:text-zinc-100 shrink-0">
                      {formatINR(item.amount)}{' '}
                      <span className="text-zinc-400 font-normal">({item.percentage}%)</span>
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.max(3, item.percentage)}%`,
                        backgroundColor: getCategoryColor(item.category, customCategories),
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 3. Budget vs Actual Comparison */}
      <section className="p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Budget vs Actual Comparison
          </h4>
          {budgetSummary.totalPlanned > 0 && (
            <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
              Actual {formatINR(budgetSummary.totalActual)} / Budget {formatINR(budgetSummary.totalPlanned)}
            </span>
          )}
        </div>

        {budgetSummary.categories.length === 0 ? (
          <p className="py-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
            Set category budgets in Budget &amp; Income or log expenses to compare planned vs actual spending.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 dark:text-zinc-400">
                  <th className="py-2 pr-3 font-medium">Category</th>
                  <th className="py-2 px-3 font-medium text-right">Planned</th>
                  <th className="py-2 px-3 font-medium text-right">Actual</th>
                  <th className="py-2 pl-3 font-medium text-right">Difference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70 font-mono tabular-nums">
                {budgetSummary.categories.map((row) => (
                  <tr key={row.category}>
                    <td className="py-2.5 pr-3 font-sans font-medium text-zinc-800 dark:text-zinc-200">
                      {row.category}
                    </td>
                    <td className="py-2.5 px-3 text-right text-zinc-500 dark:text-zinc-400">
                      {row.planned > 0 ? formatINR(row.planned) : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-zinc-900 dark:text-zinc-100">
                      {formatINR(row.actual)}
                    </td>
                    <td
                      className={`py-2.5 pl-3 text-right font-semibold ${
                        row.isOverBudget
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {row.planned > 0
                        ? row.remaining >= 0
                          ? `+${formatINR(row.remaining)} left`
                          : `${formatINR(row.remaining)} over`
                        : 'Unbudgeted'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 4. Income vs Expenses & Grocery Trends (Multi-Month) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Income vs Expenses */}
        <section className="p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Income vs Expenses ({rangeMonths}M)
            </h4>
            <div className="flex items-center gap-3 text-[11px] text-zinc-500">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-emerald-500" />
                Income
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-xs bg-zinc-900 dark:bg-zinc-200" />
                Expenses
              </span>
            </div>
          </div>

          {!hasMonthlyData ? (
            <p className="py-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
              Log income and expenses to view multi-month cash flow comparisons.
            </p>
          ) : (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 items-end h-40 pt-3">
              {monthlyComparison.map((m) => {
                const incH = m.income > 0 ? Math.max(6, (m.income / maxMonthlyBar) * 100) : 0;
                const expH = m.expenses > 0 ? Math.max(6, (m.expenses / maxMonthlyBar) * 100) : 0;
                return (
                  <div
                    key={m.month}
                    className="flex flex-col items-center h-full justify-end gap-1.5"
                    title={`${m.month}: Income ${formatINR(m.income)} · Expenses ${formatINR(m.expenses)}`}
                  >
                    <div className="w-full flex-1 flex items-end justify-center gap-1">
                      <div
                        className="w-3 rounded-t-sm bg-emerald-500 transition-all"
                        style={{ height: `${incH}%`, minHeight: m.income > 0 ? '4px' : '0px' }}
                      />
                      <div
                        className="w-3 rounded-t-sm bg-zinc-900 dark:bg-zinc-200 transition-all"
                        style={{ height: `${expH}%`, minHeight: m.expenses > 0 ? '4px' : '0px' }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                      {m.shortLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Grocery Spending Trend */}
        <section className="p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Grocery Spending Trend ({rangeMonths}M)
            </h4>
          </div>

          {!monthlyComparison.some((m) => m.groceries > 0) ? (
            <p className="py-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
              Record grocery expenses or mark grocery checklist items bought to view trends.
            </p>
          ) : (
            <div className="space-y-2.5">
              {monthlyComparison.map((m) => {
                const pct = (m.groceries / maxGroceryTrend) * 100;
                return (
                  <div key={m.month} className="flex items-center gap-3 text-xs">
                    <span className="w-10 text-zinc-500 dark:text-zinc-400 font-medium">
                      {m.shortLabel}
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all"
                        style={{ width: `${m.groceries > 0 ? Math.max(4, pct) : 0}%` }}
                      />
                    </div>
                    <span className="w-20 text-right font-mono tabular-nums font-semibold text-zinc-900 dark:text-zinc-100">
                      {formatINR(m.groceries)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* 5. Savings Growth Curve */}
      <section className="p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Savings Balance Growth
            </h4>
          </div>
          {savingsCurve.length > 0 && (
            <span className="text-xs font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
              Latest: {formatINR(savingsCurve[savingsCurve.length - 1].balance)}
            </span>
          )}
        </div>

        {!savingsSvgData ? (
          <p className="py-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
            Record savings deposits or withdrawals to visualize your savings balance trajectory.
          </p>
        ) : (
          <div className="space-y-2">
            <svg
              viewBox={`0 0 ${savingsSvgData.width} ${savingsSvgData.height}`}
              className="w-full h-40 overflow-visible"
              role="img"
              aria-label="Savings Balance Growth Chart"
            >
              {savingsSvgData.areaPath && (
                <path
                  d={savingsSvgData.areaPath}
                  fill="currentColor"
                  className="text-emerald-500/10"
                />
              )}
              {savingsSvgData.coords.length > 1 && (
                <polyline
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-emerald-500"
                  points={savingsSvgData.polyline}
                />
              )}
              {savingsSvgData.coords.map((pt) => (
                <g key={pt.date}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="4"
                    className="fill-emerald-600 dark:fill-emerald-400"
                  >
                    <title>
                      {pt.date}: {formatINR(pt.balance)}
                    </title>
                  </circle>
                </g>
              ))}
            </svg>
            <div className="flex items-center justify-between text-[10px] font-mono tabular-nums text-zinc-400">
              <span>{savingsCurve[0].date}</span>
              {savingsCurve.length > 1 && <span>{savingsCurve[savingsCurve.length - 1].date}</span>}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
