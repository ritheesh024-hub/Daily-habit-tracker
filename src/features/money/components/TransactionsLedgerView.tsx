import React, { useState, useMemo } from 'react';
import {
  Plus,
  Search,
  Edit2,
  Trash2,
  Receipt,
  X,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Calendar,
} from 'lucide-react';
import {
  CustomExpenseCategory,
  ExpenseRecord,
  LedgerTransactionType,
  UnifiedLedgerTransaction,
  getCategoryColor,
} from '../types';
import {
  LedgerCashFlowSummary,
  formatINR,
  formatMonthLabel,
  getMonthKey,
} from '../utils/financeCalculations';
import { formatHeaderDate } from '../../../lib/dateUtils';

interface TransactionsLedgerViewProps {
  ledger: UnifiedLedgerTransaction[];
  selectedMonth: string;
  todayDate: string;
  todayExpensesTotal: number;
  cashFlow: LedgerCashFlowSummary;
  allCategories: string[];
  customCategories: CustomExpenseCategory[];
  onAddExpense: () => void;
  onEditExpense: (expense: ExpenseRecord) => void;
  onDeleteExpense: (expenseId: string) => Promise<void>;
  onDeleteIncome: (incomeId: string) => Promise<void>;
  onDeleteSavingsTransaction: (txId: string) => Promise<void>;
  onJumpToIncome: () => void;
  onJumpToSavings: () => void;
}

export const TransactionsLedgerView: React.FC<TransactionsLedgerViewProps> = ({
  ledger,
  selectedMonth,
  todayDate,
  todayExpensesTotal,
  cashFlow,
  allCategories,
  customCategories,
  onAddExpense,
  onEditExpense,
  onDeleteExpense,
  onDeleteIncome,
  onDeleteSavingsTransaction,
  onJumpToIncome,
  onJumpToSavings,
}) => {
  const [typeFilter, setTypeFilter] = useState<'all' | LedgerTransactionType>('all');
  const [dateMode, setDateMode] = useState<'month' | 'today' | 'all' | 'custom'>('month');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [viewingReceipt, setViewingReceipt] = useState<string | null>(null);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ledger.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (dateMode === 'today' && tx.date !== todayDate) return false;
      if (dateMode === 'month' && getMonthKey(tx.date) !== selectedMonth) return false;
      if (dateMode === 'custom') {
        if (startDate && tx.date < startDate) return false;
        if (endDate && tx.date > endDate) return false;
      }
      if (categoryFilter !== 'ALL' && tx.category !== categoryFilter) return false;
      if (q) {
        const hay = `${tx.title} ${tx.subtitle} ${tx.category} ${tx.note || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [ledger, typeFilter, dateMode, startDate, endDate, categoryFilter, searchQuery, selectedMonth, todayDate]);

  // Group chronologically by YYYY-MM-DD local date
  const groupedByDate = useMemo(() => {
    const map = new Map<string, UnifiedLedgerTransaction[]>();
    for (const tx of filteredTransactions) {
      const list = map.get(tx.date) || [];
      list.push(tx);
      map.set(tx.date, list);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredTransactions]);

  const handleConfirmDelete = async (tx: UnifiedLedgerTransaction) => {
    if (tx.type === 'expense') {
      await onDeleteExpense(tx.sourceId);
    } else if (tx.type === 'income') {
      await onDeleteIncome(tx.sourceId);
    } else if (tx.type === 'transfer') {
      await onDeleteSavingsTransaction(tx.sourceId);
    }
    setConfirmDeleteId(null);
  };

  return (
    <div id="transactions-ledger-view" className="space-y-5">
      {/* Monthly Ledger Accounting Strip */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-100 dark:border-zinc-800/80">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Spent Today</p>
            <p className="text-lg font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-0.5">
              {formatINR(todayExpensesTotal)}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-100 dark:border-zinc-800/80">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Month Income</p>
            <p className="text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
              +{formatINR(cashFlow.totalIncome)}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-100 dark:border-zinc-800/80">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Month Expenses</p>
            <p className="text-lg font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-0.5">
              −{formatINR(cashFlow.totalExpenses)}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-100 dark:border-zinc-800/80">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Savings Transfers</p>
            <p className="text-lg font-bold font-mono tabular-nums text-sky-600 dark:text-sky-400 mt-0.5">
              {cashFlow.netSavingsTransfers >= 0 ? '+' : ''}
              {formatINR(cashFlow.netSavingsTransfers)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
          <span>
            Net cash flow ({formatMonthLabel(selectedMonth)}):{' '}
            <strong className="font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
              {cashFlow.netCashFlow >= 0 ? '+' : ''}
              {formatINR(cashFlow.netCashFlow)}
            </strong>{' '}
            · Transfers never count as income or expenses.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onJumpToIncome}
              className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              + Log Income
            </button>
            <span>·</span>
            <button
              type="button"
              onClick={onJumpToSavings}
              className="font-semibold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
            >
              + Savings Transfer
            </button>
          </div>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Type filter */}
          <div className="inline-flex rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-0.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'expense', label: 'Expenses' },
                { id: 'income', label: 'Income' },
                { id: 'transfer', label: 'Transfers' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTypeFilter(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  typeFilter === opt.id
                    ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 shadow-xs'
                    : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Date scope */}
          <div className="inline-flex items-center gap-1">
            {(
              [
                { id: 'month', label: 'Month' },
                { id: 'today', label: 'Today' },
                { id: 'all', label: 'All Time' },
                { id: 'custom', label: 'Range' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDateMode(opt.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  dateMode === opt.id
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search + Category Select */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, category, payment method, or notes..."
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100"
          >
            <option value="ALL">All Categories</option>
            {allCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
            <option value="Savings Transfer">Savings Transfer</option>
          </select>
        </div>

        {dateMode === 'custom' && (
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div>
              <label className="block text-[11px] text-zinc-500 mb-1">From</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-[11px] text-zinc-500 mb-1">To</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-xs text-zinc-900 dark:text-zinc-100"
              />
            </div>
          </div>
        )}
      </div>

      {/* Chronological Transaction Ledger */}
      {groupedByDate.length === 0 ? (
        <div className="p-8 rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 text-center space-y-3">
          <Calendar className="w-6 h-6 mx-auto text-zinc-400" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
              No transactions found for this filter
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
              Record daily expenses, income, or savings transfers to build your financial ledger.
            </p>
          </div>
          <button
            type="button"
            onClick={onAddExpense}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Expense</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByDate.map(([dateKey, items]) => {
            const dayExpenseSum = items
              .filter((t) => t.type === 'expense')
              .reduce((s, t) => s + t.amount, 0);
            const dayIncomeSum = items
              .filter((t) => t.type === 'income')
              .reduce((s, t) => s + t.amount, 0);

            return (
              <section key={dateKey} className="space-y-1.5">
                <div className="flex items-center justify-between px-1 text-xs">
                  <span className="font-semibold text-zinc-600 dark:text-zinc-400">
                    {dateKey === todayDate ? `Today · ${formatHeaderDate(dateKey)}` : formatHeaderDate(dateKey)}
                  </span>
                  <span className="font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                    {dayIncomeSum > 0 && (
                      <span className="text-emerald-600 dark:text-emerald-400 mr-2">
                        +{formatINR(dayIncomeSum)}
                      </span>
                    )}
                    {dayExpenseSum > 0 && <span>−{formatINR(dayExpenseSum)}</span>}
                  </span>
                </div>

                <div className="rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800/80 overflow-hidden">
                  {items.map((tx) => {
                    const isExpense = tx.type === 'expense';
                    const isIncome = tx.type === 'income';
                    const isTransfer = tx.type === 'transfer';
                    const catColor = getCategoryColor(tx.category, customCategories);

                    return (
                      <div
                        key={tx.id}
                        className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {isExpense ? (
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: catColor }}
                            />
                          ) : isIncome ? (
                            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                              <ArrowDownLeft className="w-3.5 h-3.5" />
                            </div>
                          ) : (
                            <div className="w-7 h-7 rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                              {tx.direction === 'deposit' ? (
                                <ArrowLeftRight className="w-3.5 h-3.5" />
                              ) : (
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              )}
                            </div>
                          )}

                          <div className="min-w-0">
                            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                              {tx.title}
                            </p>
                            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                              {tx.subtitle}
                              {tx.note ? ` · ${tx.note}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {tx.receiptImage && (
                            <button
                              type="button"
                              onClick={() => setViewingReceipt(tx.receiptImage!)}
                              aria-label="View receipt"
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
                            >
                              <Receipt className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <span
                            className={`text-sm font-semibold font-mono tabular-nums mr-1 ${
                              isIncome
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : isTransfer
                                ? 'text-sky-600 dark:text-sky-400'
                                : 'text-zinc-900 dark:text-zinc-100'
                            }`}
                          >
                            {isIncome
                              ? `+${formatINR(tx.amount)}`
                              : isExpense
                              ? `−${formatINR(tx.amount)}`
                              : `${tx.direction === 'deposit' ? '→ ' : '← '}${formatINR(tx.amount)}`}
                          </span>

                          {tx.rawExpense && (
                            <button
                              type="button"
                              onClick={() => onEditExpense(tx.rawExpense!)}
                              aria-label={`Edit ${tx.title}`}
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {confirmDeleteId === tx.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleConfirmDelete(tx)}
                                className="px-2 py-1 rounded text-[11px] font-semibold bg-rose-600 text-white cursor-pointer"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-1.5 py-1 text-[11px] text-zinc-500 cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(tx.id)}
                              aria-label={`Delete ${tx.title}`}
                              className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Receipt Lightbox Modal */}
      {viewingReceipt && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setViewingReceipt(null)}
        >
          <div
            className="max-w-lg w-full bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-3 space-y-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-200">
                Receipt Image
              </span>
              <button
                type="button"
                onClick={() => setViewingReceipt(null)}
                className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={viewingReceipt}
              alt="Uploaded expense receipt"
              className="w-full max-h-[75vh] object-contain rounded-xl bg-zinc-100 dark:bg-zinc-950"
            />
          </div>
        </div>
      )}
    </div>
  );
};
