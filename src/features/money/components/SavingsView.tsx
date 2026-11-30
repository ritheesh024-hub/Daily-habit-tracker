import React, { useState, useMemo } from 'react';
import {
  PiggyBank,
  ArrowDownLeft,
  ArrowUpRight,
  Target,
  Plus,
  Trash2,
  Edit2,
  Check,
  Sliders,
  CheckCircle2,
  X,
  Landmark,
} from 'lucide-react';
import {
  FinanceSettings,
  SAVINGS_ACCOUNT_TYPES,
  SavingsAccount,
  SavingsAccountType,
  SavingsGoal,
  SavingsTransaction,
  SavingsTransactionType,
} from '../types';
import {
  SavingsAccountBalance,
  SavingsGoalProgress,
  SavingsSummary,
  formatINR,
  formatMonthLabel,
} from '../utils/financeCalculations';
import { getLocalDateKey, formatHeaderDate } from '../../../lib/dateUtils';

interface SavingsViewProps {
  selectedMonth: string;
  settings: FinanceSettings;
  savingsSummary: SavingsSummary;
  savingsAccountsWithBalances: SavingsAccountBalance[];
  savingsTransactions: SavingsTransaction[];
  savingsGoalsWithProgress: SavingsGoalProgress[];
  onUpdateSettings: (updates: Partial<Omit<FinanceSettings, 'userId' | 'updatedAt'>>) => Promise<void>;
  onUpsertSavingsAccount: (
    account: Omit<SavingsAccount, 'userId' | 'createdAt' | 'updatedAt'> & { createdAt?: string }
  ) => Promise<void>;
  onDeleteSavingsAccount: (accountId: string) => Promise<void>;
  onAddSavingsTransaction: (
    tx: Omit<SavingsTransaction, 'userId' | 'createdAt'> & { createdAt?: string }
  ) => Promise<void>;
  onDeleteSavingsTransaction: (txId: string) => Promise<void>;
  onUpsertSavingsGoal: (
    goal: Omit<SavingsGoal, 'userId' | 'createdAt' | 'updatedAt'> & { createdAt?: string }
  ) => Promise<void>;
  onDeleteSavingsGoal: (goalId: string) => Promise<void>;
}

const GOAL_PRESET_CATEGORIES = [
  'Emergency Fund',
  'Laptop',
  'Education',
  'Personal Savings',
  'Travel',
  'Investment',
];

export const SavingsView: React.FC<SavingsViewProps> = ({
  selectedMonth,
  settings,
  savingsSummary,
  savingsAccountsWithBalances,
  savingsTransactions,
  savingsGoalsWithProgress,
  onUpdateSettings,
  onUpsertSavingsAccount,
  onDeleteSavingsAccount,
  onAddSavingsTransaction,
  onDeleteSavingsTransaction,
  onUpsertSavingsGoal,
  onDeleteSavingsGoal,
}) => {
  // Ledger settings editor (main opening balance & monthly target)
  const [editingSettings, setEditingSettings] = useState(false);
  const [openingInput, setOpeningInput] = useState(String(settings.openingSavingsBalance || 0));
  const [targetInput, setTargetInput] = useState(String(settings.monthlySavingsTarget || 0));
  const [savingSettings, setSavingSettings] = useState(false);

  // Savings account creation/editing
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [accName, setAccName] = useState('');
  const [accType, setAccType] = useState<SavingsAccountType>('Bank Savings');
  const [accOpening, setAccOpening] = useState('');
  const [accNote, setAccNote] = useState('');
  const [savingAccount, setSavingAccount] = useState(false);
  const [confirmDeleteAccountId, setConfirmDeleteAccountId] = useState<string | null>(null);

  // Deposit / Withdraw transfer form
  const [showTxForm, setShowTxForm] = useState(false);
  const [txType, setTxType] = useState<SavingsTransactionType>('deposit');
  const [txAmount, setTxAmount] = useState('');
  const [txDate, setTxDate] = useState(() => getLocalDateKey());
  const [txAccountId, setTxAccountId] = useState(''); // empty => Main Savings
  const [txGoalId, setTxGoalId] = useState('');
  const [txNote, setTxNote] = useState('');
  const [txError, setTxError] = useState<string | null>(null);
  const [savingTx, setSavingTx] = useState(false);

  // Goal form
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [goalInitialAmount, setGoalInitialAmount] = useState('');
  const [goalDeadline, setGoalDeadline] = useState('');
  const [goalCategory, setGoalCategory] = useState('Emergency Fund');
  const [goalError, setGoalError] = useState<string | null>(null);
  const [savingGoal, setSavingGoal] = useState(false);

  // Confirm delete states
  const [confirmDeleteTxId, setConfirmDeleteTxId] = useState<string | null>(null);
  const [confirmDeleteGoalId, setConfirmDeleteGoalId] = useState<string | null>(null);

  const accountNameMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const acc of savingsAccountsWithBalances) {
      m.set(acc.id, acc.name);
    }
    return m;
  }, [savingsAccountsWithBalances]);

  const goalTitleMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const g of savingsGoalsWithProgress) {
      m.set(g.goal.id, g.goal.title);
    }
    return m;
  }, [savingsGoalsWithProgress]);

  const handleOpenSettingsEditor = () => {
    setOpeningInput(String(settings.openingSavingsBalance || 0));
    setTargetInput(String(settings.monthlySavingsTarget || 0));
    setEditingSettings(true);
  };

  const handleSaveLedgerSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const openingVal = parseFloat(openingInput);
    const targetVal = parseFloat(targetInput);
    if (isNaN(openingVal) || openingVal < 0 || isNaN(targetVal) || targetVal < 0) return;

    setSavingSettings(true);
    try {
      await onUpdateSettings({
        openingSavingsBalance: Math.round(openingVal * 100) / 100,
        monthlySavingsTarget: Math.round(targetVal * 100) / 100,
      });
      setEditingSettings(false);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleOpenNewAccount = () => {
    setEditingAccountId(null);
    setAccName('');
    setAccType('Bank Savings');
    setAccOpening('0');
    setAccNote('');
    setShowAccountForm(true);
  };

  const handleEditAccount = (acc: SavingsAccount) => {
    setEditingAccountId(acc.id);
    setAccName(acc.name);
    setAccType(acc.accountType || 'Bank Savings');
    setAccOpening(String(acc.openingBalance || 0));
    setAccNote(acc.note || '');
    setShowAccountForm(true);
  };

  const handleSubmitAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accName.trim()) return;
    const openVal = parseFloat(accOpening || '0');
    if (isNaN(openVal) || openVal < 0) return;

    setSavingAccount(true);
    try {
      const existing = editingAccountId
        ? savingsAccountsWithBalances.find((a) => a.id === editingAccountId)?.rawAccount
        : null;
      const id =
        editingAccountId || `savacc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      await onUpsertSavingsAccount({
        id,
        name: accName.trim(),
        accountType: accType,
        openingBalance: Math.round(openVal * 100) / 100,
        ...(accNote.trim() ? { note: accNote.trim() } : {}),
        ...(existing?.createdAt ? { createdAt: existing.createdAt } : {}),
      });
      setShowAccountForm(false);
    } finally {
      setSavingAccount(false);
    }
  };

  const handleOpenTxForm = (type: SavingsTransactionType, presetAccountId = '') => {
    setTxType(type);
    setTxAmount('');
    setTxDate(getLocalDateKey());
    setTxAccountId(presetAccountId === 'main_savings' ? '' : presetAccountId);
    setTxGoalId('');
    setTxNote('');
    setTxError(null);
    setShowTxForm(true);
  };

  const handleSubmitTx = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(txAmount);
    if (isNaN(num) || num <= 0) {
      setTxError('Enter a valid amount greater than ₹0.');
      return;
    }

    if (txType === 'withdrawal') {
      const selectedAccBalance = savingsAccountsWithBalances.find((a) =>
        txAccountId ? a.id === txAccountId : a.isDefaultMain
      );
      const maxAllowed = selectedAccBalance ? selectedAccBalance.currentBalance : savingsSummary.currentBalance;
      if (num > maxAllowed) {
        setTxError(
          `Withdrawal exceeds ${selectedAccBalance?.name || 'savings'} balance (${formatINR(maxAllowed)}).`
        );
        return;
      }
    }

    setSavingTx(true);
    setTxError(null);
    try {
      const id = `savtx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      await onAddSavingsTransaction({
        id,
        type: txType,
        amount: Math.round(num * 100) / 100,
        date: txDate || getLocalDateKey(),
        ...(txAccountId ? { accountId: txAccountId } : {}),
        ...(txGoalId ? { goalId: txGoalId } : {}),
        ...(txNote.trim() ? { note: txNote.trim() } : {}),
      });
      setShowTxForm(false);
      setTxAmount('');
      setTxNote('');
      setTxGoalId('');
    } catch {
      setTxError('Unable to save transfer. Please try again.');
    } finally {
      setSavingTx(false);
    }
  };

  const handleOpenNewGoal = () => {
    setEditingGoalId(null);
    setGoalTitle('');
    setGoalTarget('');
    setGoalInitialAmount('0');
    setGoalDeadline('');
    setGoalCategory('Emergency Fund');
    setGoalError(null);
    setShowGoalForm(true);
  };

  const handleEditGoal = (goal: SavingsGoal) => {
    setEditingGoalId(goal.id);
    setGoalTitle(goal.title);
    setGoalTarget(String(goal.targetAmount));
    setGoalInitialAmount(String(goal.currentAmount || 0));
    setGoalDeadline(goal.deadline || '');
    setGoalCategory(goal.category || 'Personal Savings');
    setGoalError(null);
    setShowGoalForm(true);
  };

  const handleSubmitGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = parseFloat(goalTarget);
    const initialNum = parseFloat(goalInitialAmount || '0');
    if (!goalTitle.trim()) {
      setGoalError('Enter a goal title (e.g., Emergency Fund, Laptop).');
      return;
    }
    if (isNaN(targetNum) || targetNum <= 0) {
      setGoalError('Target amount must be greater than ₹0.');
      return;
    }
    if (isNaN(initialNum) || initialNum < 0) {
      setGoalError('Starting saved amount cannot be negative.');
      return;
    }

    setSavingGoal(true);
    setGoalError(null);
    try {
      const existing = editingGoalId
        ? savingsGoalsWithProgress.find((g) => g.goal.id === editingGoalId)?.goal
        : null;
      const id =
        editingGoalId || `savgoal_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      await onUpsertSavingsGoal({
        id,
        title: goalTitle.trim(),
        targetAmount: Math.round(targetNum * 100) / 100,
        currentAmount: Math.round(initialNum * 100) / 100,
        ...(goalDeadline ? { deadline: goalDeadline } : {}),
        category: goalCategory,
        completed: existing?.completed || false,
        ...(existing?.createdAt ? { createdAt: existing.createdAt } : {}),
      });
      setShowGoalForm(false);
    } catch {
      setGoalError('Unable to save goal. Please try again.');
    } finally {
      setSavingGoal(false);
    }
  };

  return (
    <div id="savings-view" className="space-y-6">
      {/* Primary Savings Ledger Summary Card */}
      <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">
              <PiggyBank className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>Total Savings Balance ({savingsAccountsWithBalances.length} {savingsAccountsWithBalances.length === 1 ? 'account' : 'accounts'})</span>
            </div>
            <p className="text-3xl sm:text-4xl font-bold font-mono tabular-nums tracking-tight text-zinc-900 dark:text-zinc-50 mt-2">
              {formatINR(savingsSummary.currentBalance)}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1.5 font-mono tabular-nums">
              Opening {formatINR(savingsSummary.openingBalance)} · +{formatINR(savingsSummary.totalDeposits)} deposited · −{formatINR(savingsSummary.totalWithdrawals)} withdrawn
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              id="btn-add-savings-deposit"
              type="button"
              onClick={() => handleOpenTxForm('deposit')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer"
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              <span>Deposit</span>
            </button>
            <button
              id="btn-add-savings-withdrawal"
              type="button"
              onClick={() => handleOpenTxForm('withdrawal')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-100 transition-colors cursor-pointer"
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>Withdraw</span>
            </button>
            <button
              type="button"
              onClick={handleOpenSettingsEditor}
              aria-label="Configure Opening Balance and Monthly Savings Target"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/70 transition-colors cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Target</span>
            </button>
          </div>
        </div>

        {/* Monthly Target Progress */}
        <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800/80 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-zinc-600 dark:text-zinc-300">
              {formatMonthLabel(selectedMonth)} Net Savings Transfer
            </span>
            <span className="font-mono tabular-nums font-semibold text-zinc-900 dark:text-zinc-100">
              {formatINR(savingsSummary.monthNetSavings)}
              {savingsSummary.monthlyTarget > 0 && (
                <span className="text-zinc-400 font-normal">
                  {' '}
                  / {formatINR(savingsSummary.monthlyTarget)} target ({savingsSummary.targetProgressPercent}%)
                </span>
              )}
            </span>
          </div>
          {savingsSummary.monthlyTarget > 0 ? (
            <div className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${Math.min(100, savingsSummary.targetProgressPercent)}%` }}
              />
            </div>
          ) : (
            <p className="text-[11px] text-zinc-400">
              No monthly savings target set yet. Click Target to set your Main Savings opening balance and monthly goal.
            </p>
          )}
          <p className="text-[11px] text-zinc-400">
            Savings transfers never count as ordinary expenses or income. Withdrawals reduce the selected savings account balance.
          </p>
        </div>

        {/* Inline Settings Editor */}
        {editingSettings && (
          <form
            onSubmit={handleSaveLedgerSettings}
            className="pt-4 border-t border-zinc-200 dark:border-zinc-800 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
          >
            <div>
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Main Savings Opening Balance (₹)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={openingInput}
                onChange={(e) => setOpeningInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Monthly Savings Target (₹)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={savingSettings}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 cursor-pointer disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
              <button
                type="button"
                onClick={() => setEditingSettings(false)}
                className="px-3 py-2 rounded-xl text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Add Deposit / Withdrawal Form */}
      {showTxForm && (
        <form
          onSubmit={handleSubmitTx}
          className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {txType === 'deposit' ? 'Record Savings Deposit' : 'Record Savings Withdrawal'}
            </h3>
            <button
              type="button"
              onClick={() => setShowTxForm(false)}
              className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTxType('deposit')}
              className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                txType === 'deposit'
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                  : 'border-zinc-200 dark:border-zinc-800 text-zinc-500'
              }`}
            >
              Deposit (+ Savings)
            </button>
            <button
              type="button"
              onClick={() => setTxType('withdrawal')}
              className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                txType === 'withdrawal'
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-500/40 text-rose-700 dark:text-rose-300'
                  : 'border-zinc-200 dark:border-zinc-800 text-zinc-500'
              }`}
            >
              Withdrawal (− Savings)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Amount (₹) *
              </label>
              <input
                type="number"
                min="1"
                step="0.01"
                required
                placeholder="2000"
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Date *
              </label>
              <input
                type="date"
                required
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Savings Account
              </label>
              <select
                value={txAccountId}
                onChange={(e) => setTxAccountId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100"
              >
                <option value="">Main Savings</option>
                {savingsAccountsWithBalances
                  .filter((a) => !a.isDefaultMain)
                  .map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({formatINR(acc.currentBalance)})
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Link to Goal (Optional)
              </label>
              <select
                value={txGoalId}
                onChange={(e) => setTxGoalId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100"
              >
                <option value="">General Savings</option>
                {savingsGoalsWithProgress.map(({ goal }) => (
                  <option key={goal.id} value={goal.id}>
                    {goal.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
              Note (Optional)
            </label>
            <input
              type="text"
              maxLength={200}
              placeholder="e.g., Monthly transfer to bank savings account"
              value={txNote}
              onChange={(e) => setTxNote(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100"
            />
          </div>

          {txError && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{txError}</p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowTxForm(false)}
              className="px-3.5 py-2 rounded-xl text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingTx}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 cursor-pointer disabled:opacity-50"
            >
              {savingTx
                ? 'Saving...'
                : txType === 'deposit'
                ? 'Save Deposit'
                : 'Save Withdrawal'}
            </button>
          </div>
        </form>
      )}

      {/* Savings Accounts Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Savings Accounts
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Organize reserves across bank savings, emergency funds, cash, or fixed deposits.
            </p>
          </div>
          <button
            id="btn-new-savings-account"
            type="button"
            onClick={handleOpenNewAccount}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Account</span>
          </button>
        </div>

        {showAccountForm && (
          <form
            onSubmit={handleSubmitAccount}
            className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {editingAccountId ? 'Edit Savings Account' : 'Add Savings Account'}
              </h4>
              <button
                type="button"
                onClick={() => setShowAccountForm(false)}
                className="p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Account Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  placeholder="e.g., SBI Emergency Fund"
                  value={accName}
                  onChange={(e) => setAccName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Account Type
                </label>
                <select
                  value={accType}
                  onChange={(e) => setAccType(e.target.value as SavingsAccountType)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100"
                >
                  {SAVINGS_ACCOUNT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Opening Balance (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={accOpening}
                  onChange={(e) => setAccOpening(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                Note (Optional)
              </label>
              <input
                type="text"
                maxLength={200}
                placeholder="Bank branch, interest rate, or purpose"
                value={accNote}
                onChange={(e) => setAccNote(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAccountForm(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-medium text-zinc-500 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingAccount}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 cursor-pointer disabled:opacity-50"
              >
                {savingAccount ? 'Saving...' : editingAccountId ? 'Update Account' : 'Create Account'}
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {savingsAccountsWithBalances.map((acc) => (
            <div
              key={acc.id}
              className="p-4 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Landmark className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                      {acc.name}
                    </h4>
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
                    {acc.accountType}
                    {acc.note ? ` · ${acc.note}` : ''}
                  </p>
                </div>

                {!acc.isDefaultMain && acc.rawAccount && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEditAccount(acc.rawAccount!)}
                      aria-label={`Edit ${acc.name}`}
                      className="p-1 text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteAccountId === acc.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteSavingsAccount(acc.id);
                          setConfirmDeleteAccountId(null);
                        }}
                        className="px-2 py-0.5 rounded text-[10px] font-semibold bg-rose-600 text-white cursor-pointer"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteAccountId(acc.id)}
                        aria-label={`Delete ${acc.name}`}
                        className="p-1 text-zinc-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div>
                <p className="text-xl font-bold font-mono tabular-nums text-zinc-900 dark:text-zinc-50">
                  {formatINR(acc.currentBalance)}
                </p>
                <p className="text-[11px] text-zinc-400 font-mono tabular-nums mt-0.5">
                  +{formatINR(acc.deposits)} in · −{formatINR(acc.withdrawals)} out
                </p>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                <button
                  type="button"
                  onClick={() => handleOpenTxForm('deposit', acc.id)}
                  className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  + Deposit
                </button>
                <span className="text-zinc-300 dark:text-zinc-700">·</span>
                <button
                  type="button"
                  onClick={() => handleOpenTxForm('withdrawal', acc.id)}
                  className="text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                >
                  Withdraw
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Savings Goals Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              Savings Goals
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Track dedicated milestones like Emergency Fund, Laptop, or Education.
            </p>
          </div>
          <button
            id="btn-new-savings-goal"
            type="button"
            onClick={handleOpenNewGoal}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Goal</span>
          </button>
        </div>

        {showGoalForm && (
          <form
            onSubmit={handleSubmitGoal}
            className="p-5 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {editingGoalId ? 'Edit Savings Goal' : 'Create Savings Goal'}
              </h4>
              <button
                type="button"
                onClick={() => setShowGoalForm(false)}
                className="p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Goal Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  placeholder="e.g., Emergency Fund"
                  value={goalTitle}
                  onChange={(e) => setGoalTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Category
                </label>
                <select
                  value={goalCategory}
                  onChange={(e) => setGoalCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100"
                >
                  {GOAL_PRESET_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Target Amount (₹) *
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  placeholder="25000"
                  value={goalTarget}
                  onChange={(e) => setGoalTarget(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Starting Saved Amount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0"
                  value={goalInitialAmount}
                  onChange={(e) => setGoalInitialAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1">
                  Target Deadline (Optional)
                </label>
                <input
                  type="date"
                  value={goalDeadline}
                  onChange={(e) => setGoalDeadline(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 text-sm text-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>

            {goalError && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{goalError}</p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowGoalForm(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingGoal}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 cursor-pointer disabled:opacity-50"
              >
                {savingGoal ? 'Saving...' : editingGoalId ? 'Update Goal' : 'Create Goal'}
              </button>
            </div>
          </form>
        )}

        {savingsGoalsWithProgress.length === 0 ? (
          <div className="p-6 rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 text-center space-y-2">
            <Target className="w-5 h-5 mx-auto text-zinc-400" />
            <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
              No savings goals yet
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
              Create goals for an Emergency Fund, Laptop, Education, or Personal Savings and link deposits directly to them.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {savingsGoalsWithProgress.map(({ goal, savedAmount, remainingAmount, percentComplete, isCompleted }) => (
              <div
                key={goal.id}
                className="p-4 rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {goal.title}
                      </h4>
                      {isCompleted && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      )}
                    </div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {goal.category || 'Savings'}
                      {goal.deadline ? ` · Target ${formatHeaderDate(goal.deadline)}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEditGoal(goal)}
                      aria-label={`Edit ${goal.title}`}
                      className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteGoalId === goal.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteSavingsGoal(goal.id);
                            setConfirmDeleteGoalId(null);
                          }}
                          className="px-2 py-1 rounded text-[11px] font-semibold bg-rose-600 text-white cursor-pointer"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteGoalId(null)}
                          className="px-1.5 py-1 text-[11px] text-zinc-500 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteGoalId(goal.id)}
                        aria-label={`Delete ${goal.title}`}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between text-xs font-mono tabular-nums">
                    <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {formatINR(savedAmount)}
                    </span>
                    <span className="text-zinc-500 dark:text-zinc-400">
                      {formatINR(goal.targetAmount)} ({percentComplete}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isCompleted ? 'bg-emerald-500' : 'bg-zinc-900 dark:bg-zinc-100'
                      }`}
                      style={{ width: `${Math.min(100, percentComplete)}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
                    {isCompleted
                      ? 'Goal reached'
                      : `${formatINR(remainingAmount)} remaining to target`}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Savings Transfer History */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            Savings Transfer History
          </h3>
          <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
            {savingsTransactions.length} {savingsTransactions.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        {savingsTransactions.length === 0 ? (
          <div className="p-6 rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 text-center">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              No savings deposits or withdrawals recorded yet.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl bg-white dark:bg-zinc-900/90 border border-zinc-200 dark:border-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-800/80 overflow-hidden">
            {savingsTransactions.map((tx) => {
              const isDeposit = tx.type === 'deposit';
              const accountLabel = tx.accountId
                ? accountNameMap.get(tx.accountId) || 'Main Savings'
                : 'Main Savings';
              const linkedGoalTitle = tx.goalId ? goalTitleMap.get(tx.goalId) : null;
              return (
                <div
                  key={tx.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        isDeposit
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {isDeposit ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {isDeposit ? 'Savings Deposit' : 'Savings Withdrawal'} · {accountLabel}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                        {formatHeaderDate(tx.date)}
                        {linkedGoalTitle ? ` · ${linkedGoalTitle}` : ''}
                        {tx.note ? ` · ${tx.note}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-sm font-semibold font-mono tabular-nums ${
                        isDeposit
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {isDeposit ? '+' : '−'}
                      {formatINR(tx.amount)}
                    </span>

                    {confirmDeleteTxId === tx.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteSavingsTransaction(tx.id);
                            setConfirmDeleteTxId(null);
                          }}
                          className="px-2 py-1 rounded text-[11px] font-semibold bg-rose-600 text-white cursor-pointer"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteTxId(null)}
                          className="px-1.5 py-1 text-[11px] text-zinc-500 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteTxId(tx.id)}
                        aria-label="Delete savings record"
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
      </section>
    </div>
  );
};
