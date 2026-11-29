import React from 'react';
import {
  Plus,
  ArrowRight,
  Check,
  AlertTriangle,
  Flame,
  Activity,
  PiggyBank,
  Wallet,
  CheckSquare,
  Scale,
} from 'lucide-react';
import { HabitItem, StreakStats, UserProfile } from '../types';
import { LocalRunRecord } from '../features/daily-run/types';
import {
  MonthlyBudgetSummary,
  SavingsGoalProgress,
  SavingsSummary,
  formatINR,
  formatMonthLabel,
} from '../features/money/utils/financeCalculations';
import { MoneySubTab } from '../features/money/components/MoneyPage';
import { MainNavTab } from './BottomNav';

interface OverviewPageProps {
  user: UserProfile;
  todayDate: string;
  // Habits
  todayHabits: HabitItem[];
  completedHabitsMap: Record<string, boolean>;
  completedCount: number;
  totalCount: number;
  streaks: StreakStats;
  onToggleHabit: (habitId: string) => void;
  // Money
  currentMonthKey: string;
  todayExpensesTotal: number;
  budgetSummary: MonthlyBudgetSummary;
  savingsSummary: SavingsSummary;
  savingsGoalsWithProgress: SavingsGoalProgress[];
  onQuickAddExpense: () => void;
  // Fitness
  recentRuns: LocalRunRecord[];
  onOpenWeightModal: () => void;
  // Navigation
  onNavigateTab: (tab: MainNavTab) => void;
  onNavigateMoneySubTab: (subTab: MoneySubTab) => void;
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  user,
  todayHabits,
  completedHabitsMap,
  completedCount,
  totalCount,
  streaks,
  onToggleHabit,
  currentMonthKey,
  todayExpensesTotal,
  budgetSummary,
  savingsSummary,
  savingsGoalsWithProgress,
  onQuickAddExpense,
  recentRuns,
  onOpenWeightModal,
  onNavigateTab,
  onNavigateMoneySubTab,
}) => {
  const firstName = (user.displayName || 'there').trim().split(' ')[0];
  const habitPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const pendingHabits = todayHabits.filter((h) => !completedHabitsMap[h.id]);
  const previewHabits = pendingHabits.length > 0 ? pendingHabits.slice(0, 5) : todayHabits.slice(0, 4);

  // Compute last 7 days run summary strictly from saved runs
  const nowMs = Date.now();
  const sevenDaysAgoMs = nowMs - 7 * 24 * 60 * 60 * 1000;
  const weeklyRuns = recentRuns.filter((r) => {
    const t = new Date(r.startedAt || r.createdAt).getTime();
    return !isNaN(t) && t >= sevenDaysAgoMs;
  });
  const weeklyDistanceKm =
    Math.round(
      weeklyRuns.reduce((sum, r) => sum + ((r.distanceMeters || 0) / 1000), 0) * 100
    ) / 100;
  const latestRun = recentRuns[0] || null;

  const activeSavingsGoal =
    savingsGoalsWithProgress.find((g) => !g.isCompleted) || savingsGoalsWithProgress[0] || null;

  return (
    <div id="overview-page" className="space-y-6 animate-fadeIn pb-8">
      {/* Executive Greeting + Primary Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Daily Overview · {formatMonthLabel(currentMonthKey)}
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 mt-0.5">
            Good to see you, {firstName}
          </h2>
        </div>

        <button
          id="overview-quick-add-expense"
          type="button"
          onClick={onQuickAddExpense}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-900 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Expense</span>
        </button>
      </div>

      {/* Primary Financial & Daily Pulse KPI Grid (3 crisp cards) */}
      <section aria-label="Financial Summary" className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {/* Q2: How much have I spent today? */}
        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Spent Today
            </span>
            <Wallet className="w-4 h-4 text-zinc-400" />
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums tracking-tight text-zinc-900 dark:text-zinc-50">
              {formatINR(todayExpensesTotal)}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 font-mono tabular-nums">
              {formatINR(budgetSummary.totalActual)} spent this month
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateMoneySubTab('expenses')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
          >
            <span>View expenses</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Q3: How much budget remains? */}
        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Budget Remaining
            </span>
            {budgetSummary.isOverBudget ? (
              <AlertTriangle className="w-4 h-4 text-rose-500" />
            ) : (
              <span className="text-xs font-mono tabular-nums text-zinc-400">
                {budgetSummary.totalPlanned > 0 ? `${budgetSummary.percentUsed}% used` : 'Unset'}
              </span>
            )}
          </div>
          <div>
            <p
              className={`text-2xl sm:text-3xl font-bold font-mono tabular-nums tracking-tight ${
                budgetSummary.totalPlanned === 0
                  ? 'text-zinc-400 dark:text-zinc-500'
                  : budgetSummary.isOverBudget
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-zinc-900 dark:text-zinc-50'
              }`}
            >
              {budgetSummary.totalPlanned > 0
                ? formatINR(budgetSummary.totalRemaining)
                : 'Not set'}
            </p>
            {budgetSummary.totalPlanned > 0 ? (
              <div className="mt-2 space-y-1">
                <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      budgetSummary.isOverBudget ? 'bg-rose-500' : 'bg-zinc-900 dark:bg-zinc-100'
                    }`}
                    style={{ width: `${Math.min(100, budgetSummary.percentUsed)}%` }}
                  />
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
                  Limit {formatINR(budgetSummary.totalPlanned)}
                  {budgetSummary.overspentCategories.length > 0 &&
                    ` · ${budgetSummary.overspentCategories.length} over limit`}
                </p>
              </div>
            ) : (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                Configure monthly limits or apply a starter plan.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigateMoneySubTab('budget')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
          >
            <span>{budgetSummary.totalPlanned > 0 ? 'Manage budget' : 'Set monthly budget'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Q4: How much have I saved? */}
        <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Savings Balance
            </span>
            <PiggyBank className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-bold font-mono tabular-nums tracking-tight text-emerald-600 dark:text-emerald-400">
              {formatINR(savingsSummary.currentBalance)}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 font-mono tabular-nums">
              {savingsSummary.monthlyTarget > 0
                ? `${formatINR(savingsSummary.monthNetSavings)} / ${formatINR(
                    savingsSummary.monthlyTarget
                  )} this month`
                : activeSavingsGoal
                ? `${activeSavingsGoal.goal.title}: ${activeSavingsGoal.percentComplete}%`
                : 'Dedicated savings ledger'}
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

      {/* Secondary Row: Today's Habits (Q1) + Fitness & Momentum (Q5) */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Q1: What do I need to do today? (3 cols) */}
        <section className="lg:col-span-3 p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-zinc-500" />
              <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                Today&apos;s Habits
              </h3>
            </div>
            <div className="flex items-center gap-3">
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
            <div className="py-5 text-center space-y-2">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                No habits scheduled for today.
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('habits')}
                className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 underline cursor-pointer"
              >
                Add or configure habits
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

        {/* Q5: Fitness & Habit Momentum (2 cols) */}
        <section className="lg:col-span-2 p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-zinc-500" />
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Fitness &amp; Consistency
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('fitness')}
                className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
              >
                Daily Run
              </button>
            </div>

            {/* Streak & Weekly Distance */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-100 dark:border-zinc-800/80">
                <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                  <Flame className="w-3.5 h-3.5 text-amber-500" />
                  <span>Habit Streak</span>
                </div>
                <p className="text-xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-1">
                  {streaks.currentStreak}d
                </p>
                <p className="text-[11px] text-zinc-400 font-mono tabular-nums">
                  Best {streaks.bestStreak}d
                </p>
              </div>

              <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-100 dark:border-zinc-800/80">
                <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                  <Activity className="w-3.5 h-3.5 text-emerald-500" />
                  <span>7-Day Runs</span>
                </div>
                <p className="text-xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-1">
                  {weeklyDistanceKm} km
                </p>
                <p className="text-[11px] text-zinc-400 font-mono tabular-nums">
                  {weeklyRuns.length} {weeklyRuns.length === 1 ? 'run' : 'runs'}
                </p>
              </div>
            </div>

            {latestRun ? (
              <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 text-xs text-zinc-500 dark:text-zinc-400">
                <p className="font-medium text-zinc-800 dark:text-zinc-200">
                  Last run: {((latestRun.distanceMeters || 0) / 1000).toFixed(2)} km
                </p>
                <p className="font-mono tabular-nums mt-0.5">
                  {Math.round((latestRun.durationSeconds || 0) / 60)} min ·{' '}
                  {new Date(latestRun.startedAt || latestRun.createdAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                  })}
                </p>
              </div>
            ) : (
              <p className="pt-2 border-t border-zinc-100 dark:border-zinc-800/80 text-xs text-zinc-500 dark:text-zinc-400">
                No runs recorded yet. Open Fitness to track a GPS run or explore running routes.
              </p>
            )}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800/80">
            <button
              type="button"
              onClick={onOpenWeightModal}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
            >
              <Scale className="w-3.5 h-3.5" />
              <span>
                {user.weight ? `Weight: ${user.weight} ${user.weightUnit || 'kg'}` : 'Log weight'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigateTab('fitness')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-900 dark:text-zinc-100 hover:opacity-80 cursor-pointer"
            >
              <span>Start run</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
