import React, { useState, useMemo } from 'react';
import {
  ShoppingBasket,
  Plus,
  Check,
  Trash2,
  Edit2,
  Sparkles,
  X,
  Sliders,
  Receipt,
} from 'lucide-react';
import { FinanceSettings, GroceryItem } from '../types';
import {
  GrocerySummary,
  formatINR,
  formatMonthLabel,
} from '../utils/financeCalculations';
import { getLocalDateKey } from '../../../lib/dateUtils';

interface GroceryViewProps {
  selectedMonth: string;
  settings: FinanceSettings;
  groceryItems: GroceryItem[];
  grocerySummary: GrocerySummary;
  onUpdateSettings: (updates: Partial<Omit<FinanceSettings, 'userId' | 'updatedAt'>>) => Promise<void>;
  onUpsertGroceryItem: (
    item: Omit<GroceryItem, 'userId' | 'createdAt' | 'updatedAt'> & { createdAt?: string }
  ) => Promise<void>;
  onDeleteGroceryItem: (itemId: string) => Promise<void>;
  onApplyStarterGroceries: () => Promise<void>;
  onLogAsExpense?: (payload: { title: string; amount: number; note?: string }) => Promise<void>;
}

export const GroceryView: React.FC<GroceryViewProps> = ({
  selectedMonth,
  settings,
  groceryItems,
  grocerySummary,
  onUpdateSettings,
  onUpsertGroceryItem,
  onDeleteGroceryItem,
  onApplyStarterGroceries,
  onLogAsExpense,
}) => {
  const [weekFilter, setWeekFilter] = useState<'all' | 1 | 2 | 3 | 4>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingItem, setEditingItem] = useState<GroceryItem | null>(null);

  // Item form fields
  const [itemName, setItemName] = useState('');
  const [itemQty, setItemQty] = useState('');
  const [itemEstCost, setItemEstCost] = useState('');
  const [itemActualCost, setItemActualCost] = useState('');
  const [itemWeek, setItemWeek] = useState<1 | 2 | 3 | 4>(1);
  const [itemNote, setItemNote] = useState('');
  const [savingItem, setSavingItem] = useState(false);

  // Budget inline editor
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState(String(grocerySummary.budget || 0));

  // Inline actual cost editor when marking bought
  const [actualCostDrafts, setActualCostDrafts] = useState<Record<string, string>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [applyingTemplate, setApplyingTemplate] = useState(false);
  const [loggingExpense, setLoggingExpense] = useState(false);
  const [loggedExpenseToast, setLoggedExpenseToast] = useState<string | null>(null);

  const monthItems = useMemo(
    () =>
      groceryItems
        .filter((i) => i.month === selectedMonth)
        .sort((a, b) => a.weekNumber - b.weekNumber || Number(a.bought) - Number(b.bought)),
    [groceryItems, selectedMonth]
  );

  const visibleItems = useMemo(() => {
    if (weekFilter === 'all') return monthItems;
    return monthItems.filter((i) => i.weekNumber === weekFilter);
  }, [monthItems, weekFilter]);

  const budgetPct =
    grocerySummary.budget > 0
      ? Math.min(100, Math.round((grocerySummary.totalActualSpent / grocerySummary.budget) * 1000) / 10)
      : 0;
  const isOverGroceryBudget =
    grocerySummary.budget > 0 && grocerySummary.totalActualSpent > grocerySummary.budget;

  const openAddForm = () => {
    setEditingItem(null);
    setItemName('');
    setItemQty('');
    setItemEstCost('');
    setItemActualCost('');
    setItemWeek(weekFilter === 'all' ? 1 : weekFilter);
    setItemNote('');
    setShowAddForm(true);
  };

  const openEditForm = (item: GroceryItem) => {
    setEditingItem(item);
    setItemName(item.name);
    setItemQty(item.quantity);
    setItemEstCost(String(item.estimatedCost));
    setItemActualCost(typeof item.actualCost === 'number' ? String(item.actualCost) : '');
    setItemWeek(item.weekNumber);
    setItemNote(item.note || '');
    setShowAddForm(true);
  };

  const handleSubmitItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;
    const est = parseFloat(itemEstCost || '0');
    const act = itemActualCost.trim() !== '' ? parseFloat(itemActualCost) : null;
    if (isNaN(est) || est < 0) return;
    if (act !== null && (isNaN(act) || act < 0)) return;

    setSavingItem(true);
    try {
      const id =
        editingItem?.id || `groc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const isBought = editingItem ? editingItem.bought : act !== null && act > 0;
      await onUpsertGroceryItem({
        id,
        month: selectedMonth,
        name: itemName.trim(),
        quantity: itemQty.trim() || '1 unit',
        estimatedCost: Math.round(est * 100) / 100,
        actualCost: act !== null ? Math.round(act * 100) / 100 : null,
        weekNumber: itemWeek,
        bought: isBought,
        boughtDate: isBought ? editingItem?.boughtDate || getLocalDateKey() : null,
        ...(itemNote.trim() ? { note: itemNote.trim() } : {}),
        ...(editingItem?.createdAt ? { createdAt: editingItem.createdAt } : {}),
      });
      setShowAddForm(false);
      setEditingItem(null);
    } finally {
      setSavingItem(false);
    }
  };

  const handleToggleBought = async (item: GroceryItem) => {
    const nextBought = !item.bought;
    const draftStr = actualCostDrafts[item.id];
    const parsedDraft = draftStr !== undefined && draftStr !== '' ? parseFloat(draftStr) : null;
    const nextActual = nextBought
      ? parsedDraft !== null && !isNaN(parsedDraft) && parsedDraft >= 0
        ? Math.round(parsedDraft * 100) / 100
        : typeof item.actualCost === 'number'
        ? item.actualCost
        : item.estimatedCost
      : item.actualCost ?? null;

    await onUpsertGroceryItem({
      id: item.id,
      month: item.month,
      name: item.name,
      quantity: item.quantity,
      estimatedCost: item.estimatedCost,
      actualCost: nextActual,
      weekNumber: item.weekNumber,
      bought: nextBought,
      boughtDate: nextBought ? getLocalDateKey() : null,
      ...(item.note ? { note: item.note } : {}),
      createdAt: item.createdAt,
    });
  };

  const handleCommitActualCost = async (item: GroceryItem) => {
    const raw = actualCostDrafts[item.id];
    if (raw === undefined) return;
    const num = raw.trim() === '' ? null : parseFloat(raw);
    if (num !== null && (isNaN(num) || num < 0)) return;
    await onUpsertGroceryItem({
      id: item.id,
      month: item.month,
      name: item.name,
      quantity: item.quantity,
      estimatedCost: item.estimatedCost,
      actualCost: num !== null ? Math.round(num * 100) / 100 : null,
      weekNumber: item.weekNumber,
      bought: num !== null && num > 0 ? true : item.bought,
      boughtDate: num !== null && num > 0 ? item.boughtDate || getLocalDateKey() : item.boughtDate || null,
      ...(item.note ? { note: item.note } : {}),
      createdAt: item.createdAt,
    });
    setActualCostDrafts((prev) => {
      const next = { ...prev };
      delete next[item.id];
      return next;
    });
  };

  const handleSaveGroceryBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(budgetInput);
    if (isNaN(val) || val < 0) return;
    await onUpdateSettings({ monthlyGroceryBudget: Math.round(val * 100) / 100 });
    setEditingBudget(false);
  };

  const handleApplyStarter = async () => {
    setApplyingTemplate(true);
    try {
      await onApplyStarterGroceries();
    } finally {
      setApplyingTemplate(false);
    }
  };

  const visibleBoughtTotal = useMemo(
    () =>
      Math.round(
        visibleItems
          .filter((i) => i.bought && typeof i.actualCost === 'number' && i.actualCost > 0)
          .reduce((sum, i) => sum + (i.actualCost || 0), 0) * 100
      ) / 100,
    [visibleItems]
  );

  const handleLogVisibleBoughtToExpenses = async () => {
    if (!onLogAsExpense || loggingExpense || visibleBoughtTotal <= 0) return;
    setLoggingExpense(true);
    setLoggedExpenseToast(null);
    try {
      const boughtNames = visibleItems
        .filter((i) => i.bought && typeof i.actualCost === 'number' && i.actualCost > 0)
        .map((i) => i.name);
      const label =
        weekFilter === 'all'
          ? `Groceries (${formatMonthLabel(selectedMonth)})`
          : `Groceries · Week ${weekFilter}`;
      await onLogAsExpense({
        title: label,
        amount: visibleBoughtTotal,
        note: boughtNames.slice(0, 8).join(', '),
      });
      setLoggedExpenseToast(`Logged ${formatINR(visibleBoughtTotal)} to Expenses Ledger.`);
    } finally {
      setLoggingExpense(false);
    }
  };

  return (
    <div id="grocery-view" className="space-y-6">
      {/* Grocery Budget & Estimated vs Actual KPI Strip */}
      <div className="p-5 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <ShoppingBasket className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Monthly Grocery Tracker · {formatMonthLabel(selectedMonth)}</span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              Estimated plan costs stay strictly separate from actual bought purchase totals.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setBudgetInput(String(grocerySummary.budget || settings.monthlyGroceryBudget || 0));
                setEditingBudget((v) => !v);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Grocery Budget</span>
            </button>
            <button
              id="btn-add-grocery-item"
              type="button"
              onClick={openAddForm}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Item</span>
            </button>
          </div>
        </div>

        {editingBudget && (
          <form
            onSubmit={handleSaveGroceryBudget}
            className="flex flex-wrap items-end gap-2 pt-3 border-t border-zinc-100 dark:border-zinc-800"
          >
            <div className="flex-1 min-w-[180px]">
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Monthly Grocery Budget (₹)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white cursor-pointer"
            >
              Save
            </button>
            <button
              type="button"
              onClick={() => setEditingBudget(false)}
              className="px-3 py-2 rounded-xl text-xs text-zinc-500 cursor-pointer"
            >
              Cancel
            </button>
          </form>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-100 dark:border-zinc-800/80">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Actual Spent</p>
            <p
              className={`text-lg font-bold font-mono tabular-nums mt-0.5 ${
                isOverGroceryBudget
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-zinc-900 dark:text-zinc-100'
              }`}
            >
              {formatINR(grocerySummary.totalActualSpent)}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-100 dark:border-zinc-800/80">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Planned Estimate</p>
            <p className="text-lg font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-0.5">
              {formatINR(grocerySummary.totalEstimatedCost)}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-100 dark:border-zinc-800/80">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {grocerySummary.budget > 0 ? 'Budget Remaining' : 'Grocery Budget'}
            </p>
            <p
              className={`text-lg font-bold font-mono tabular-nums mt-0.5 ${
                grocerySummary.budget > 0 && grocerySummary.remainingBudget < 0
                  ? 'text-rose-600 dark:text-rose-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {grocerySummary.budget > 0 ? formatINR(grocerySummary.remainingBudget) : 'Not set'}
            </p>
          </div>
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-100 dark:border-zinc-800/80">
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Checklist</p>
            <p className="text-lg font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-100 mt-0.5">
              {grocerySummary.boughtItems}/{grocerySummary.totalItems}
            </p>
          </div>
        </div>

        {grocerySummary.budget > 0 && (
          <div className="space-y-1">
            <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isOverGroceryBudget ? 'bg-rose-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${Math.min(100, budgetPct)}%` }}
              />
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
              {budgetPct}% of {formatINR(grocerySummary.budget)} monthly grocery budget used
            </p>
          </div>
        )}
      </div>

      {/* Add / Edit Grocery Item Form */}
      {showAddForm && (
        <form
          onSubmit={handleSubmitItem}
          className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {editingItem ? 'Edit Grocery Item' : 'Add Grocery Item'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setEditingItem(null);
              }}
              className="p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Item Name *
              </label>
              <input
                type="text"
                required
                maxLength={100}
                placeholder="e.g., Rice, Milk, Eggs, Vegetables"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Quantity
              </label>
              <input
                type="text"
                maxLength={60}
                placeholder="e.g., 5 kg / 2 L"
                value={itemQty}
                onChange={(e) => setItemQty(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Shopping Week
              </label>
              <select
                value={itemWeek}
                onChange={(e) => setItemWeek(Number(e.target.value) as 1 | 2 | 3 | 4)}
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100"
              >
                <option value={1}>Week 1</option>
                <option value={2}>Week 2</option>
                <option value={3}>Week 3</option>
                <option value={4}>Week 4</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Estimated Cost (₹)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="300"
                value={itemEstCost}
                onChange={(e) => setItemEstCost(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Actual Paid (₹, optional)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Enter when bought"
                value={itemActualCost}
                onChange={(e) => setItemActualCost(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Note (Optional)
              </label>
              <input
                type="text"
                maxLength={150}
                placeholder="Brand, store, or detail"
                value={itemNote}
                onChange={(e) => setItemNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowAddForm(false);
                setEditingItem(null);
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-medium text-zinc-500 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingItem}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 cursor-pointer disabled:opacity-50"
            >
              {savingItem ? 'Saving...' : editingItem ? 'Update Item' : 'Add to List'}
            </button>
          </div>
        </form>
      )}

      {/* Week Filter Bar */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(['all', 1, 2, 3, 4] as const).map((w) => (
            <button
              key={String(w)}
              type="button"
              onClick={() => setWeekFilter(w)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                weekFilter === w
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              {w === 'all' ? 'All Weeks' : `Week ${w}`}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {onLogAsExpense && visibleBoughtTotal > 0 && (
            <button
              type="button"
              disabled={loggingExpense}
              onClick={handleLogVisibleBoughtToExpenses}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Receipt className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>
                {loggingExpense
                  ? 'Logging...'
                  : `Log Bought (${formatINR(visibleBoughtTotal)}) to Ledger`}
              </span>
            </button>
          )}

          {monthItems.length === 0 && (
            <button
              id="btn-load-starter-groceries"
              type="button"
              disabled={applyingTemplate}
              onClick={handleApplyStarter}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border border-emerald-500/30 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/10 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{applyingTemplate ? 'Loading...' : 'Load Editable Starter Grocery List'}</span>
            </button>
          )}
        </div>
      </div>

      {loggedExpenseToast && (
        <div className="px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60 text-xs text-emerald-700 dark:text-emerald-300 flex items-center justify-between">
          <span>{loggedExpenseToast}</span>
          <button
            type="button"
            onClick={() => setLoggedExpenseToast(null)}
            className="p-0.5 hover:opacity-75 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Grocery Checklist */}
      {visibleItems.length === 0 ? (
        <div className="p-8 rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 text-center space-y-3">
          <ShoppingBasket className="w-6 h-6 mx-auto text-zinc-400" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
              {monthItems.length === 0
                ? `No grocery items planned for ${formatMonthLabel(selectedMonth)}`
                : `No items scheduled for Week ${weekFilter}`}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-md mx-auto">
              Add items with estimated prices and mark them bought with actual paid amounts as you shop.
            </p>
          </div>
          {monthItems.length === 0 && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={openAddForm}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 cursor-pointer"
              >
                Add First Item
              </button>
              <button
                type="button"
                disabled={applyingTemplate}
                onClick={handleApplyStarter}
                className="px-4 py-2 rounded-xl text-xs font-medium border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer disabled:opacity-50"
              >
                Use Starter Grocery Template (Editable)
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800/80 overflow-hidden">
          {visibleItems.map((item) => {
            const draftVal =
              actualCostDrafts[item.id] !== undefined
                ? actualCostDrafts[item.id]
                : typeof item.actualCost === 'number'
                ? String(item.actualCost)
                : '';

            return (
              <div
                key={item.id}
                className={`px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                  item.bought ? 'bg-zinc-50/60 dark:bg-zinc-950/30' : ''
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => handleToggleBought(item)}
                    aria-label={item.bought ? `Mark ${item.name} not bought` : `Mark ${item.name} bought`}
                    className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      item.bought
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-zinc-300 dark:border-zinc-700 hover:border-emerald-500'
                    }`}
                  >
                    {item.bought && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                  </button>

                  <div className="min-w-0">
                    <p
                      className={`text-sm font-medium truncate ${
                        item.bought
                          ? 'line-through text-zinc-400 dark:text-zinc-500'
                          : 'text-zinc-900 dark:text-zinc-100'
                      }`}
                    >
                      {item.name}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
                      {item.quantity} · Week {item.weekNumber} · Est. {formatINR(item.estimatedCost)}
                      {item.bought ? ' · Bought' : ' · Not bought'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pl-8 sm:pl-0 shrink-0">
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] text-zinc-400">Actual ₹</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder={String(item.estimatedCost)}
                      value={draftVal}
                      onChange={(e) =>
                        setActualCostDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                      onBlur={() => handleCommitActualCost(item)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleCommitActualCost(item);
                        }
                      }}
                      className="w-20 px-2 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-xs font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => openEditForm(item)}
                    aria-label={`Edit ${item.name}`}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>

                  {confirmDeleteId === item.id ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteGroceryItem(item.id);
                          setConfirmDeleteId(null);
                        }}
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
                      onClick={() => setConfirmDeleteId(item.id)}
                      aria-label={`Delete ${item.name}`}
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
      )}
    </div>
  );
};
