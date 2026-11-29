import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Receipt,
  Sliders,
  PiggyBank,
  ShoppingBasket,
  BarChart3,
  AlertCircle,
  X,
} from 'lucide-react';
import { ExpenseRecord } from '../types';
import { useFinanceData } from '../hooks/useFinanceData';
import { formatMonthLabel, formatINR } from '../utils/financeCalculations';
import { ExpensesView } from './ExpensesView';
import { BudgetsIncomeView } from './BudgetsIncomeView';
import { SavingsView } from './SavingsView';
import { GroceryView } from './GroceryView';
import { FinancialAnalyticsView } from './FinancialAnalyticsView';

export type MoneySubTab = 'expenses' | 'budget' | 'savings' | 'groceries' | 'analytics';

interface MoneyPageProps {
  finance: ReturnType<typeof useFinanceData>;
  initialSubTab?: MoneySubTab;
  onOpenQuickExpense: (expense?: ExpenseRecord | null) => void;
}

const SUB_TABS: { id: MoneySubTab; label: string; icon: React.ElementType }[] = [
  { id: 'expenses', label: 'Expenses', icon: Receipt },
  { id: 'budget', label: 'Budget & Income', icon: Sliders },
  { id: 'savings', label: 'Savings', icon: PiggyBank },
  { id: 'groceries', label: 'Groceries', icon: ShoppingBasket },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
];

function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export const MoneyPage: React.FC<MoneyPageProps> = ({
  finance,
  initialSubTab = 'expenses',
  onOpenQuickExpense,
}) => {
  const [subTab, setSubTab] = useState<MoneySubTab>(initialSubTab);

  return (
    <div id="money-page" className="space-y-5 animate-fadeIn pb-8">
      {/* Top Bar: Title, Month Switcher & Primary CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Money
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums mt-0.5">
            Spent {formatINR(finance.selectedMonthExpensesTotal)} · Savings{' '}
            {formatINR(finance.savingsSummary.currentBalance)}
            {finance.budgetSummary.totalPlanned > 0 &&
              ` · Remaining ${formatINR(finance.budgetSummary.totalRemaining)}`}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* Month Switcher */}
          <div className="inline-flex items-center rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-0.5">
            <button
              type="button"
              onClick={() => finance.setSelectedMonth(shiftMonthKey(finance.selectedMonth, -1))}
              aria-label="Previous month"
              className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-2.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100 min-w-[110px] text-center">
              {formatMonthLabel(finance.selectedMonth)}
            </span>
            <button
              type="button"
              onClick={() => finance.setSelectedMonth(shiftMonthKey(finance.selectedMonth, 1))}
              aria-label="Next month"
              className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            id="money-header-add-expense"
            type="button"
            onClick={() => onOpenQuickExpense(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-900 hover:bg-zinc-800 dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-900 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Expense</span>
          </button>
        </div>
      </div>

      {/* Error Notice */}
      {finance.error && (
        <div
          role="alert"
          className="px-4 py-3 rounded-xl border border-rose-500/30 bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{finance.error}</span>
          </div>
          <button
            type="button"
            onClick={() => finance.setError(null)}
            className="p-1 hover:opacity-75 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Sub-Navigation Segmented Bar */}
      <div
        role="tablist"
        aria-label="Money Sections"
        className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-zinc-200 dark:border-zinc-800"
      >
        {SUB_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`money-subtab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                active
                  ? 'border-zinc-900 dark:border-zinc-100 text-zinc-900 dark:text-zinc-50'
                  : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Sub-View */}
      {subTab === 'expenses' && (
        <ExpensesView
          expenses={finance.expenses}
          selectedMonth={finance.selectedMonth}
          todayDate={finance.todayDate}
          todayTotal={finance.todayExpensesTotal}
          monthTotal={finance.selectedMonthExpensesTotal}
          onAddExpense={() => onOpenQuickExpense(null)}
          onEditExpense={(exp) => onOpenQuickExpense(exp)}
          onDeleteExpense={finance.removeExpense}
        />
      )}

      {subTab === 'budget' && (
        <BudgetsIncomeView
          selectedMonth={finance.selectedMonth}
          settings={finance.settings}
          activeBudget={finance.activeBudget}
          budgetSummary={finance.budgetSummary}
          incomeRecords={finance.income}
          selectedMonthIncomeTotal={finance.selectedMonthIncomeTotal}
          onUpdateSettings={finance.updateSettings}
          onSaveBudget={finance.upsertBudget}
          onAddIncome={finance.upsertIncome}
          onDeleteIncome={finance.removeIncome}
          onApplyStarterTemplate={finance.handleApplyStarterBudget}
        />
      )}

      {subTab === 'savings' && (
        <SavingsView
          selectedMonth={finance.selectedMonth}
          settings={finance.settings}
          savingsSummary={finance.savingsSummary}
          savingsTransactions={finance.savingsTransactions}
          savingsGoalsWithProgress={finance.savingsGoalsWithProgress}
          onUpdateSettings={finance.updateSettings}
          onAddSavingsTransaction={finance.addSavingsTransaction}
          onDeleteSavingsTransaction={finance.removeSavingsTransaction}
          onUpsertSavingsGoal={finance.upsertSavingsGoal}
          onDeleteSavingsGoal={finance.removeSavingsGoal}
        />
      )}

      {subTab === 'groceries' && (
        <GroceryView
          selectedMonth={finance.selectedMonth}
          settings={finance.settings}
          groceryItems={finance.groceryItems}
          grocerySummary={finance.grocerySummary}
          onUpdateSettings={finance.updateSettings}
          onUpsertGroceryItem={finance.upsertGroceryItem}
          onDeleteGroceryItem={finance.removeGroceryItem}
          onApplyStarterGroceries={finance.handleApplyStarterGroceries}
        />
      )}

      {subTab === 'analytics' && (
        <FinancialAnalyticsView
          selectedMonth={finance.selectedMonth}
          settings={finance.settings}
          expenses={finance.expenses}
          incomeRecords={finance.income}
          savingsTransactions={finance.savingsTransactions}
          groceryItems={finance.groceryItems}
          budgetSummary={finance.budgetSummary}
        />
      )}
    </div>
  );
};
