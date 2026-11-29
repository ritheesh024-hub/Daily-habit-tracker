import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Receipt,
  Calendar,
  X,
  Filter,
} from 'lucide-react';
import {
  ExpenseRecord,
  ExpenseCategory,
  EXPENSE_CATEGORIES,
  CATEGORY_COLORS,
} from '../types';
import { formatINR, getMonthKey } from '../utils/financeCalculations';
import { formatHeaderDate } from '../../../lib/dateUtils';

interface ExpensesViewProps {
  expenses: ExpenseRecord[];
  selectedMonth: string;
  todayDate: string;
  todayTotal: number;
  monthTotal: number;
  onAddExpense: () => void;
  onEditExpense: (expense: ExpenseRecord) => void;
  onDeleteExpense: (expenseId: string) => Promise<void>;
}

export const ExpensesView: React.FC<ExpensesViewProps> = ({
  expenses,
  selectedMonth,
  todayDate,
  todayTotal,
  monthTotal,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ExpenseCategory>('ALL');
  const [dateRangeMode, setDateRangeMode] = useState<'month' | 'today' | 'custom'>('month');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [viewingReceipt, setViewingReceipt] = useState<string | null>(null);

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return expenses.filter((exp) => {
      if (dateRangeMode === 'today' && exp.date !== todayDate) return false;
      if (dateRangeMode === 'month' && getMonthKey(exp.date) !== selectedMonth) return false;
      if (dateRangeMode === 'custom') {
        if (startDate && exp.date < startDate) return false;
        if (endDate && exp.date > endDate) return false;
      }
      if (categoryFilter !== 'ALL' && exp.category !== categoryFilter) return false;
      if (q) {
        const hay = `${exp.title} ${exp.category} ${exp.paymentMethod} ${exp.note || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [expenses, selectedMonth, todayDate, dateRangeMode, startDate, endDate, categoryFilter, searchQuery]);

  const filteredTotal = useMemo(
    () => filteredExpenses.reduce((sum, e) => sum + e.amount, 0),
    [filteredExpenses]
  );

  // Group by date descending
  const groupedByDate = useMemo(() => {
    const map = new Map<string, ExpenseRecord[]>();
    for (const exp of filteredExpenses) {
      const list = map.get(exp.date) || [];
      list.push(exp);
      map.set(exp.date, list);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredExpenses]);

  const handleConfirmDelete = async (id: string) => {
    await onDeleteExpense(id);
    setConfirmDeleteId(null);
  };

  return (
    <div id="money-expenses-view" className="space-y-4">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Spent Today</p>
          <p className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-50 mt-1">
            {formatINR(todayTotal)}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Selected Month</p>
          <p className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-50 mt-1">
            {formatINR(monthTotal)}
          </p>
        </div>
        <div className="col-span-2 sm:col-span-1 p-4 rounded-2xl bg-white dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 flex items-center justify-between sm:block">
          <div>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Filtered Total</p>
            <p className="text-xl sm:text-2xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-50 mt-1">
              {formatINR(filteredTotal)}
            </p>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 sm:mt-0.5 tabular-nums">
            {filteredExpenses.length} {filteredExpenses.length === 1 ? 'entry' : 'entries'}
          </p>
        </div>
      </div>

      {/* Search & Filters Toolbar */}
      <div className="p-3.5 rounded-2xl bg-white dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, payment method, or note..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 sm:flex-none">
              <Filter className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | ExpenseCategory)}
                className="w-full sm:w-40 pl-8 pr-3 py-2 text-xs font-medium bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-emerald-500"
              >
                <option value="ALL">All Categories</option>
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center p-0.5 rounded-xl bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800">
              {(['today', 'month', 'custom'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setDateRangeMode(mode)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer whitespace-nowrap ${
                    dateRangeMode === mode
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                  }`}
                >
                  {mode === 'month' ? 'Month' : mode === 'today' ? 'Today' : 'Range'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {dateRangeMode === 'custom' && (
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div>
              <label className="block text-[11px] font-medium text-zinc-500 mb-1">From Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-500 mb-1">To Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-1.5 text-xs font-mono bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg text-zinc-900 dark:text-zinc-100"
              />
            </div>
          </div>
        )}
      </div>

      {/* Grouped Expense Ledger */}
      {groupedByDate.length === 0 ? (
        <div className="p-8 sm:p-10 rounded-2xl bg-white dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 text-center space-y-3">
          <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 text-zinc-500 flex items-center justify-center mx-auto">
            <Calendar className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              No expenses recorded for this view
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-xs mx-auto">
              Log your first daily expense in INR to track spending, category totals, and budget balance.
            </p>
          </div>
          <button
            type="button"
            onClick={onAddExpense}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add First Expense</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {groupedByDate.map(([dateKey, dayItems]) => {
            const daySum = dayItems.reduce((s, e) => s + e.amount, 0);
            const isTodayRow = dateKey === todayDate;
            return (
              <div
                key={dateKey}
                className="rounded-2xl bg-white dark:bg-zinc-900/70 border border-zinc-200 dark:border-zinc-800 overflow-hidden"
              >
                <div className="px-4 py-2.5 bg-zinc-50/90 dark:bg-zinc-900 border-b border-zinc-200/80 dark:border-zinc-800 flex items-center justify-between text-xs">
                  <span className="font-semibold text-zinc-700 dark:text-zinc-300">
                    {isTodayRow ? `Today · ${formatHeaderDate(dateKey)}` : formatHeaderDate(dateKey)}
                  </span>
                  <span className="font-mono font-bold tabular-nums text-zinc-900 dark:text-zinc-100">
                    {formatINR(daySum)}
                  </span>
                </div>

                <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
                  {dayItems.map((exp) => {
                    const isDeleting = confirmDeleteId === exp.id;
                    const color = CATEGORY_COLORS[exp.category] || '#71717a';
                    return (
                      <div
                        key={exp.id}
                        className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-zinc-50/60 dark:hover:bg-zinc-800/30 transition-colors"
                      >
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <span
                            aria-hidden="true"
                            className="w-2.5 h-2.5 rounded-sm shrink-0 mt-1.5"
                            style={{ backgroundColor: color }}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                              {exp.title}
                            </p>
                            <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                              <span>{exp.category}</span>
                              <span aria-hidden="true">·</span>
                              <span>{exp.paymentMethod}</span>
                              {exp.note && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="truncate max-w-[200px]">{exp.note}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-sm font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-50">
                            {formatINR(exp.amount)}
                          </span>

                          {isDeleting ? (
                            <div className="flex items-center gap-1 ml-1">
                              <button
                                type="button"
                                onClick={() => handleConfirmDelete(exp.id)}
                                className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold hover:bg-rose-700 cursor-pointer"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 rounded-lg bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-[11px] font-semibold cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-0.5">
                              {exp.receiptImage && (
                                <button
                                  type="button"
                                  onClick={() => setViewingReceipt(exp.receiptImage || null)}
                                  aria-label="View receipt"
                                  title="View receipt"
                                  className="p-1.5 rounded-lg text-zinc-400 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                                >
                                  <Receipt className="w-3.5 h-3.5" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onEditExpense(exp)}
                                aria-label="Edit expense"
                                title="Edit expense"
                                className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(exp.id)}
                                aria-label="Delete expense"
                                title="Delete expense"
                                className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Receipt Lightbox */}
      {viewingReceipt && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setViewingReceipt(null)}
        >
          <div className="relative max-w-md w-full bg-white dark:bg-zinc-950 rounded-2xl p-3 border border-zinc-800">
            <button
              type="button"
              onClick={() => setViewingReceipt(null)}
              aria-label="Close receipt preview"
              className="absolute top-2 right-2 p-2 rounded-full bg-black/60 text-white hover:bg-black cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={viewingReceipt}
              alt="Expense receipt"
              className="w-full max-h-[75vh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};
