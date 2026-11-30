import React, { useState, useEffect } from 'react';
import {
  Plus,
  Trash2,
  AlertTriangle,
  Check,
  Sliders,
  Sparkles,
  Wallet,
  Tag,
} from 'lucide-react';
import {
  ExpenseCategory,
  EXPENSE_CATEGORIES,
  FinanceSettings,
  IncomeRecord,
  IncomeType,
  INCOME_TYPES,
  MonthlyBudget,
  BACHELOR_LIFE_STARTER_TEMPLATE,
} from '../types';
import {
  MonthlyBudgetSummary,
  formatINR,
  formatMonthLabel,
  getMonthKey,
} from '../utils/financeCalculations';
import { getLocalDateKey, formatHeaderDate } from '../../../lib/dateUtils';

interface BudgetsIncomeViewProps {
  selectedMonth: string;
  settings: FinanceSettings;
  activeBudget: MonthlyBudget | null;
  budgetSummary: MonthlyBudgetSummary;
  incomeRecords: IncomeRecord[];
  selectedMonthIncomeTotal: number;
  onUpdateSettings: (updates: Partial<Omit<FinanceSettings, 'userId' | 'updatedAt'>>) => Promise<void>;
  onSaveBudget: (budget: Omit<MonthlyBudget, 'userId' | 'updatedAt'>) => Promise<void>;
  onAddIncome: (inc: Omit<IncomeRecord, 'userId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteIncome: (incomeId: string) => Promise<void>;
  onApplyStarterTemplate: () => Promise<void>;
  allCategories?: string[];
  onOpenCategoryManager?: () => void;
}

export const BudgetsIncomeView: React.FC<BudgetsIncomeViewProps> = ({
  selectedMonth,
  settings,
  activeBudget,
  budgetSummary,
  incomeRecords,
  selectedMonthIncomeTotal,
  onUpdateSettings,
  onSaveBudget,
  onAddIncome,
  onDeleteIncome,
  onApplyStarterTemplate,
  allCategories = EXPENSE_CATEGORIES,
  onOpenCategoryManager,
}) => {
  // Income form state
  const [showIncomeForm, setShowIncomeForm] = useState(false);
  const [incAmount, setIncAmount] = useState('');
  const [incSource, setIncSource] = useState('');
  const [incType, setIncType] = useState<IncomeType>('Monthly Allowance');
  const [incDate, setIncDate] = useState(getLocalDateKey());
  const [incNote, setIncNote] = useState('');
  const [isSavingIncome, setIsSavingIncome] = useState(false);

  // Budget editor state
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [categoryInputs, setCategoryInputs] = useState<Record<string, string>>({});
  const [allowanceInput, setAllowanceInput] = useState('');
  const [savingsTargetInput, setSavingsTargetInput] = useState('');
  const [isSavingBudget, setIsSavingBudget] = useState(false);
  const [isApplyingTemplate, setIsApplyingTemplate] = useState(false);

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const cat of allCategories) {
      const val = activeBudget?.categoryLimits?.[cat];
      next[cat] = val && val > 0 ? String(val) : '';
    }
    setCategoryInputs(next);
    setAllowanceInput(settings.monthlyAllowance ? String(settings.monthlyAllowance) : '');
    setSavingsTargetInput(settings.monthlySavingsTarget ? String(settings.monthlySavingsTarget) : '');
  }, [activeBudget, settings.monthlyAllowance, settings.monthlySavingsTarget, selectedMonth, allCategories]);

  const monthIncomeList = incomeRecords.filter((i) => getMonthKey(i.date) === selectedMonth);

  const handleSaveIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingIncome) return;
    const amt = parseFloat(incAmount);
    if (!amt || isNaN(amt) || amt <= 0) return;

    setIsSavingIncome(true);
    try {
      await onAddIncome({
        id: `inc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        source: incSource.trim() || incType,
        type: incType,
        amount: Math.round(amt * 100) / 100,
        date: incDate || getLocalDateKey(),
        note: incNote.trim() || undefined,
      });
      setIncAmount('');
      setIncSource('');
      setIncNote('');
      setShowIncomeForm(false);
    } finally {
      setIsSavingIncome(false);
    }
  };

  const handleSaveBudgetPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingBudget) return;
    setIsSavingBudget(true);
    try {
      const categoryLimits: Record<string, number> = {};
      let sum = 0;
      for (const cat of allCategories) {
        const val = parseFloat(categoryInputs[cat] || '');
        if (!isNaN(val) && val > 0) {
          categoryLimits[cat] = Math.round(val * 100) / 100;
          sum += categoryLimits[cat];
        }
      }

      await onSaveBudget({
        id: `budget_${selectedMonth}`,
        month: selectedMonth,
        totalLimit: Math.round(sum * 100) / 100,
        categoryLimits,
      });

      const parsedAllowance = parseFloat(allowanceInput);
      const parsedSavingsTarget = parseFloat(savingsTargetInput);
      await onUpdateSettings({
        monthlyAllowance: !isNaN(parsedAllowance) && parsedAllowance >= 0 ? parsedAllowance : 0,
        monthlySavingsTarget:
          !isNaN(parsedSavingsTarget) && parsedSavingsTarget >= 0 ? parsedSavingsTarget : 0,
        monthlyGroceryBudget: categoryLimits.Groceries || settings.monthlyGroceryBudget || 0,
      });

      setIsEditingBudget(false);
    } finally {
      setIsSavingBudget(false);
    }
  };

  const handleApplyTemplateClick = async () => {
    if (isApplyingTemplate) return;
    setIsApplyingTemplate(true);
    try {
      await onApplyStarterTemplate();
    } finally {
      setIsApplyingTemplate(false);
    }
  };

  return (
    <div id="money-budgets-income-view" className="space-y-5">
      {/* Optional Editable Starter Template Card (shown when no budget exists yet for this month) */}
      {!activeBudget && (
        <div className="p-4 sm:p-5 rounded-2xl bg-emerald-500/[0.06] dark:bg-emerald-500/[0.08] border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Optional Starter Template</span>
            </div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
              {BACHELOR_LIFE_STARTER_TEMPLATE.name}
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-lg">
              Pre-fill editable monthly limits: Rent ₹2,700 · Electricity ₹20 · Food &amp; Groceries ₹2,700 · Travel, Mobile &amp; Personal Care ₹450 · Emergency Buffer ₹130 · Savings Target ₹2,000. You can edit any amount immediately.
            </p>
          </div>
          <button
            id="btn-apply-starter-budget"
            type="button"
            disabled={isApplyingTemplate}
            onClick={handleApplyTemplateClick}
            className="shrink-0 min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {isApplyingTemplate ? 'Applying...' : 'Load Starter Plan'}
          </button>
        </div>
      )}

      {/* Overspending Alert Banner */}
      {(budgetSummary.isOverBudget || budgetSummary.overspentCategories.length > 0) && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-800 dark:text-rose-200 flex items-start gap-2.5 text-xs"
        >
          <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-bold">Budget Limit Exceeded</p>
            <p>
              {budgetSummary.isOverBudget
                ? `Total spending (${formatINR(budgetSummary.totalActual)}) exceeded your planned budget (${formatINR(budgetSummary.totalPlanned)}) by ${formatINR(Math.abs(budgetSummary.totalRemaining))}. `
                : ''}
              {budgetSummary.overspentCategories.length > 0 &&
                `Over limit in: ${budgetSummary.overspentCategories.map((c) => c.category).join(', ')}.`}
            </p>
          </div>
        </div>
      )}

      {/* Monthly Budget Summary Card */}
      <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
              Monthly Budget · {formatMonthLabel(selectedMonth)}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Actual spending calculated strictly from recorded expense transactions.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onOpenCategoryManager && (
              <button
                id="btn-manage-categories"
                type="button"
                onClick={onOpenCategoryManager}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Tag className="w-3.5 h-3.5" />
                <span>Categories</span>
              </button>
            )}
            <button
              id="btn-edit-budget"
              type="button"
              onClick={() => setIsEditingBudget((v) => !v)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>{isEditingBudget ? 'Close Editor' : activeBudget ? 'Edit Budget' : 'Set Budget'}</span>
            </button>
          </div>
        </div>

        {/* Planned vs Actual vs Remaining */}
        <div className="grid grid-cols-3 gap-3 pt-1">
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/70 dark:border-zinc-800/80">
            <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Planned Limit</p>
            <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-50 mt-0.5">
              {formatINR(budgetSummary.totalPlanned)}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/70 dark:border-zinc-800/80">
            <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Actual Spent</p>
            <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-50 mt-0.5">
              {formatINR(budgetSummary.totalActual)}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200/70 dark:border-zinc-800/80">
            <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">Remaining</p>
            <p
              className={`text-base sm:text-lg font-bold font-mono tabular-nums mt-0.5 ${
                budgetSummary.totalRemaining < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {formatINR(budgetSummary.totalRemaining)}
            </p>
          </div>
        </div>

        {/* Overall Progress Bar */}
        {budgetSummary.totalPlanned > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono tabular-nums">
              <span className="text-zinc-500 dark:text-zinc-400">
                {budgetSummary.percentUsed}% of expense budget used
              </span>
              <span className="text-zinc-500 dark:text-zinc-400">
                Savings Target: {formatINR(settings.monthlySavingsTarget)}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-300 ${
                  budgetSummary.isOverBudget
                    ? 'bg-rose-500'
                    : budgetSummary.percentUsed >= 85
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, budgetSummary.percentUsed)}%` }}
              />
            </div>
          </div>
        )}

        {/* Inline Budget Editor */}
        {isEditingBudget && (
          <form
            onSubmit={handleSaveBudgetPlan}
            className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                  Expected Monthly Allowance / Income (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={allowanceInput}
                  onChange={(e) => setAllowanceInput(e.target.value)}
                  placeholder="e.g. 8000"
                  className="w-full px-3 py-2 text-sm font-mono bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                  Monthly Savings Target (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={savingsTargetInput}
                  onChange={(e) => setSavingsTargetInput(e.target.value)}
                  placeholder="e.g. 2000"
                  className="w-full px-3 py-2 text-sm font-mono bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-2">
                Category-wise Monthly Limits (₹)
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {allCategories.map((cat) => (
                  <div key={cat}>
                    <label className="block text-[11px] text-zinc-500 dark:text-zinc-400 mb-1 truncate">
                      {cat}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={categoryInputs[cat] || ''}
                      onChange={(e) =>
                        setCategoryInputs((prev) => ({ ...prev, [cat]: e.target.value }))
                      }
                      placeholder="0"
                      className="w-full px-2.5 py-1.5 text-xs font-mono bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditingBudget(false)}
                className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-600 dark:text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                id="btn-save-budget-plan"
                type="submit"
                disabled={isSavingBudget}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isSavingBudget ? 'Saving...' : 'Save Budget Plan'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Category-wise Actual vs Planned Bars */}
        {budgetSummary.categories.length > 0 && !isEditingBudget && (
          <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
            {budgetSummary.categories.map((item) => (
              <div key={item.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="font-semibold text-zinc-800 dark:text-zinc-200 truncate">
                    {item.category}
                  </span>
                  <div className="flex items-center gap-2 font-mono tabular-nums shrink-0">
                    <span
                      className={
                        item.isOverBudget
                          ? 'text-rose-600 dark:text-rose-400 font-bold'
                          : 'text-zinc-900 dark:text-zinc-100 font-semibold'
                      }
                    >
                      {formatINR(item.actual)}
                    </span>
                    <span className="text-zinc-400">/</span>
                    <span className="text-zinc-500 dark:text-zinc-400">
                      {item.planned > 0 ? formatINR(item.planned) : 'No limit'}
                    </span>
                  </div>
                </div>
                <div className="w-full h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      item.isOverBudget
                        ? 'bg-rose-500'
                        : item.isNearLimit
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.min(100, item.planned > 0 ? item.percentUsed : 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Income & Allowance Section */}
      <section className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
              Income &amp; Allowance
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Recorded this month:{' '}
              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {formatINR(selectedMonthIncomeTotal)}
              </span>
              {settings.monthlyAllowance > 0 && (
                <span> · Planned allowance: {formatINR(settings.monthlyAllowance)}</span>
              )}
            </p>
          </div>
          <button
            id="btn-toggle-income-form"
            type="button"
            onClick={() => setShowIncomeForm((v) => !v)}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Record Income</span>
          </button>
        </div>

        {showIncomeForm && (
          <form
            onSubmit={handleSaveIncome}
            className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                  Amount (₹)
                </label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  required
                  value={incAmount}
                  onChange={(e) => setIncAmount(e.target.value)}
                  placeholder="e.g. 8000"
                  className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                  Income Type
                </label>
                <select
                  value={incType}
                  onChange={(e) => setIncType(e.target.value as IncomeType)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-zinc-100"
                >
                  {INCOME_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                  Source
                </label>
                <input
                  type="text"
                  maxLength={150}
                  value={incSource}
                  onChange={(e) => setIncSource(e.target.value)}
                  placeholder="e.g. Parents allowance, Freelance project"
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                  Date Received
                </label>
                <input
                  type="date"
                  required
                  value={incDate}
                  onChange={(e) => setIncDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowIncomeForm(false)}
                className="px-3.5 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-600 dark:text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingIncome}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {isSavingIncome ? 'Saving...' : 'Save Income'}
              </button>
            </div>
          </form>
        )}

        {monthIncomeList.length === 0 ? (
          <div className="py-6 text-center text-xs text-zinc-500 dark:text-zinc-400 flex flex-col items-center gap-2">
            <Wallet className="w-5 h-5 text-zinc-400" />
            <span>No income recorded for {formatMonthLabel(selectedMonth)} yet.</span>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80 border-t border-zinc-100 dark:border-zinc-800/80">
            {monthIncomeList.map((inc) => (
              <div
                key={inc.id}
                className="py-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {inc.source}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {inc.type} · {formatHeaderDate(inc.date)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                    +{formatINR(inc.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteIncome(inc.id)}
                    aria-label="Delete income entry"
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
