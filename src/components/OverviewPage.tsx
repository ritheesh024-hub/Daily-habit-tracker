import React from 'react';
import {
  Plus,
  ArrowRight,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeftRight,
  Check,
  AlertTriangle,
  Flame,
  PiggyBank,
  Wallet,
  TrendingUp,
  Receipt,
  CheckSquare,
  Bell,
  Clock,
} from 'lucide-react';
import { HabitItem, StreakStats, UserProfile } from '../types';
import {
  CustomExpenseCategory,
  UnifiedLedgerTransaction,
  getCategoryColor,
} from '../features/money/types';
import {
  LedgerCashFlowSummary,
  MonthlyBudgetSummary,
  SavingsGoalProgress,
  SavingsSummary,
  formatINR,
  formatMonthLabel,
} from '../features/money/utils/financeCalculations';
import { MoneySubTab } from '../features/money/components/MoneyPage';
import { MainNavTab } from './BottomNav';
import { UpcomingHabitReminder } from '../lib/reminderService';

interface OverviewPageProps {
  user: UserProfile;
  todayDate: string;
  // Daily Habits
  todayHabits: HabitItem[];
  completedHabitsMap: Record<string, boolean>;
  completedCount: number;
  totalCount: number;
  streaks: StreakStats;
  upcomingReminders: UpcomingHabitReminder[];
  smartRemindersEnabled: boolean;
  onToggleHabit: (habitId: string) => void;
  onAddNewHabit: () => void;
  // Money
  currentMonthKey: string;
  todayExpensesTotal: number;
  cashFlow: LedgerCashFlowSummary;
  budgetSummary: MonthlyBudgetSummary;
  savingsSummary: SavingsSummary;
  savingsAccountCount: number;
  savingsGoalsWithProgress: SavingsGoalProgress[];
  recentTransactions: UnifiedLedgerTransaction[];
  customCategories: CustomExpenseCategory[];
  onQuickAddExpense: () => void;
  // Navigation
  onNavigateTab: (tab: MainNavTab) => void;
  onNavigateMoneySubTab: (subTab: MoneySubTab) => void;
}

function formatShortDate(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  user,
  todayHabits,
  completedHabitsMap,
  completedCount,
  totalCount,
  streaks,
  upcomingReminders,
  smartRemindersEnabled,
  onToggleHabit,
  onAddNewHabit,
  currentMonthKey,
  todayExpensesTotal,
  cashFlow,
  budgetSummary,
  savingsSummary,
  savingsAccountCount,
  savingsGoalsWithProgress,
  recentTransactions,
  customCategories,
  onQuickAddExpense,
  onNavigateTab,
  onNavigateMoneySubTab,
}) => {
  const firstName = (user.displayName || 'there').trim().split(' ')[0];
  const habitPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const pendingHabits = todayHabits.filter((h) => !completedHabitsMap[h.id]);
  const previewHabits =
    pendingHabits.length > 0 ? pendingHabits.slice(0, 5) : todayHabits.slice(0, 4);

  const activeSavingsGoal =
    savingsGoalsWithProgress.find((g) => !g.isCompleted) || savingsGoalsWithProgress[0] || null;

  const savingsProgressPct =
    savingsSummary.monthlyTarget > 0
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round((savingsSummary.monthNetSavings / savingsSummary.monthlyTarget) * 100)
          )
        )
      : activeSavingsGoal
      ? activeSavingsGoal.percentComplete
      : null;

  const hasBudget = budgetSummary.totalPlanned > 0;
  const availableAmount = hasBudget ? budgetSummary.totalRemaining : cashFlow.netCashFlow;

  return (
    <div id="overview-page" className="space-y-6 animate-fadeIn pb-8">
      {/* Greeting & Two Primary Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Overview · {formatMonthLabel(currentMonthKey)}
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 mt-0.5">
            Good to see you, {firstName}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            id="overview-quick-add-habit"
            type="button"
            onClick={onAddNewHabit}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>New Habit</span>
          </button>

          <button
            id="overview-quick-add-expense"
            type="button"
            onClick={onQuickAddExpense}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-900 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* 4 KEY FINANCIAL METRICS: Today's Expenses, Monthly Spending, Available Balance, Savings Progress */}
      <section
        aria-label="Financial Summary"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
      >
        {/* 1. Today's Expenses */}
        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Today&apos;s Expenses
            </span>
            <Receipt className="w-4 h-4 text-zinc-400" />
          </div>
          <div>
            <p className="text-2xl font-bold font-mono tabular-nums tracking-tight text-zinc-900 dark:text-zinc-50">
              {formatINR(todayExpensesTotal)}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              {todayExpensesTotal > 0 ? 'Recorded today' : 'No spending logged today'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateMoneySubTab('expenses')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
          >
            <span>Open expenses</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 2. Monthly Spending */}
        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Monthly Spending
            </span>
            <Wallet className="w-4 h-4 text-zinc-400" />
          </div>
          <div>
            <p className="text-2xl font-bold font-mono tabular-nums tracking-tight text-zinc-900 dark:text-zinc-50">
              {formatINR(cashFlow.totalExpenses)}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 font-mono tabular-nums">
              {hasBudget
                ? `${budgetSummary.percentUsed}% of ${formatINR(budgetSummary.totalPlanned)}`
                : `Income ${formatINR(cashFlow.totalIncome)}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateMoneySubTab('analytics')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
          >
            <span>Spending analytics</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 3. Available Balance (Budget Remaining & Net Cash Flow) */}
        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Available Balance
            </span>
            {hasBudget && budgetSummary.isOverBudget ? (
              <AlertTriangle className="w-4 h-4 text-rose-500" />
            ) : (
              <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            )}
          </div>
          <div>
            <p
              className={`text-2xl font-bold font-mono tabular-nums tracking-tight ${
                availableAmount < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-zinc-900 dark:text-zinc-50'
              }`}
            >
              {formatINR(availableAmount)}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 font-mono tabular-nums">
              {hasBudget
                ? `Budget left · Net flow ${formatINR(cashFlow.netCashFlow)}`
                : `Net cash flow (${formatMonthLabel(currentMonthKey)})`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateMoneySubTab('budget')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
          >
            <span>{hasBudget ? 'Manage budgets' : 'Set monthly budget'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 4. Savings Progress */}
        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Savings Progress
            </span>
            <PiggyBank className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <p className="text-2xl font-bold font-mono tabular-nums tracking-tight text-emerald-600 dark:text-emerald-400">
              {formatINR(savingsSummary.currentBalance)}
            </p>
            {savingsProgressPct !== null && (
              <div className="mt-2 h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${savingsProgressPct}%` }}
                />
              </div>
            )}
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 font-mono tabular-nums">
              {savingsAccountCount} {savingsAccountCount === 1 ? 'account' : 'accounts'} ·{' '}
              {savingsSummary.monthlyTarget > 0
                ? `${formatINR(savingsSummary.monthNetSavings)}/${formatINR(savingsSummary.monthlyTarget)}`
                : activeSavingsGoal
                ? `${activeSavingsGoal.goal.title} ${activeSavingsGoal.percentComplete}%`
                : `${formatINR(savingsSummary.monthNetSavings)} net mo.`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateMoneySubTab('savings')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
          >
            <span>Open savings</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* TODAY'S HABIT PROGRESS + UPCOMING REMINDERS */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* 5. Today's Habit Progress (3 cols) */}
        <section className="lg:col-span-3 p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-zinc-500" />
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Today&apos;s Habit Progress
              </h3>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                <Flame className="w-3.5 h-3.5 text-amber-500" />
                {streaks.currentStreak}d
              </span>
              <span className="text-xs font-mono tabular-nums font-semibold text-zinc-900 dark:text-zinc-100">
                {completedCount}/{totalCount} ({habitPct}%)
              </span>
              <button
                type="button"
                onClick={() => onNavigateTab('habits')}
                className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
              >
                All habits
              </button>
            </div>
          </div>

          <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${habitPct}%` }}
            />
          </div>

          {todayHabits.length === 0 ? (
            <div className="py-5 text-center space-y-2 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                No habits scheduled for today.
              </p>
              <button
                type="button"
                onClick={onAddNewHabit}
                className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 underline cursor-pointer"
              >
                Create your first habit
              </button>
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
              {previewHabits.map((habit) => {
                const done = !!completedHabitsMap[habit.id];
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => onToggleHabit(habit.id)}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:opacity-85 transition-opacity cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          done
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-zinc-300 dark:border-zinc-700'
                        }`}
                      >
                        {done && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium truncate ${
                            done
                              ? 'line-through text-zinc-400 dark:text-zinc-500'
                              : 'text-zinc-900 dark:text-zinc-100'
                          }`}
                        >
                          {habit.name}
                        </p>
                        {(habit.target || habit.time) && (
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                            {[habit.target, habit.time].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
              {pendingHabits.length > 5 && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('habits')}
                  className="w-full pt-3 text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 text-left cursor-pointer"
                >
                  +{pendingHabits.length - 5} more remaining today →
                </button>
              )}
            </div>
          )}
        </section>

        {/* 6. Upcoming Reminders (2 cols) */}
        <section className="lg:col-span-2 p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between gap-4">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-zinc-500" />
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Upcoming Reminders
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('profile')}
                className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
              >
                Preferences
              </button>
            </div>

            {!smartRemindersEnabled ? (
              <div className="py-5 text-center space-y-2 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl px-3">
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Smart habit reminders are paused.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateTab('profile')}
                  className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 underline cursor-pointer"
                >
                  Enable in Settings
                </button>
              </div>
            ) : upcomingReminders.length === 0 ? (
              <div className="py-5 text-center space-y-1.5 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl px-3">
                <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  {totalCount > 0 && completedCount === totalCount
                    ? 'All scheduled habits completed today.'
                    : 'No upcoming timed reminders left today.'}
                </p>
                <p className="text-[11px] text-zinc-400">
                  Add a reminder time to any habit to see it here.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                {upcomingReminders.slice(0, 4).map((rem) => (
                  <div
                    key={rem.habit.id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {rem.habit.name}
                      </p>
                      <p className="text-[11px] font-mono tabular-nums text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5 mt-0.5">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span>{rem.timeLabel}</span>
                        <span>·</span>
                        <span
                          className={
                            rem.status === 'due_soon'
                              ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                              : rem.status === 'overdue'
                              ? 'text-amber-600 dark:text-amber-400 font-medium'
                              : ''
                          }
                        >
                          {rem.status === 'due_soon'
                            ? 'Due soon'
                            : rem.status === 'overdue'
                            ? 'Earlier today'
                            : 'Scheduled'}
                        </span>
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleHabit(rem.habit.id)}
                      aria-label={`Mark ${rem.habit.name} complete`}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
                    >
                      Done
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
            <span className="text-[11px] font-mono tabular-nums text-zinc-400">
              Best streak {streaks.bestStreak}d
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('habits')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:opacity-80 cursor-pointer"
            >
              <span>Manage reminders</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      </div>

      {/* 7. RECENT TRANSACTIONS */}
      <section className="p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-zinc-500" />
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Recent Transactions
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigateMoneySubTab('expenses')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
          >
            <span>Full history</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="py-6 text-center space-y-2 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              No transactions recorded yet. Log an expense, income, or savings transfer to begin.
            </p>
            <button
              type="button"
              onClick={onQuickAddExpense}
              className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 underline cursor-pointer"
            >
              Record your first expense
            </button>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
            {recentTransactions.map((tx) => {
              const isIncome = tx.type === 'income';
              const isTransfer = tx.type === 'transfer';
              const dotColor =
                tx.type === 'expense' && tx.category
                  ? getCategoryColor(tx.category, customCategories)
                  : isIncome
                  ? '#10b981'
                  : '#3b82f6';
              return (
                <div
                  key={tx.id}
                  className="py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border border-zinc-200/70 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950"
                      style={{ color: dotColor }}
                    >
                      {isIncome ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : isTransfer ? (
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {tx.title}
                      </p>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                        {tx.subtitle} · {formatShortDate(tx.date)}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`text-xs sm:text-sm font-mono tabular-nums font-semibold shrink-0 ${
                      isIncome
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : isTransfer
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-zinc-900 dark:text-zinc-100'
                    }`}
                  >
                    {isIncome
                      ? `+${formatINR(tx.amount)}`
                      : isTransfer
                      ? `${tx.direction === 'deposit' ? '→ ' : '← '}${formatINR(tx.amount)}`
                      : `-${formatINR(tx.amount)}`}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
