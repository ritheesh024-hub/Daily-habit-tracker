import React, { useState, useEffect, useRef } from 'react';
import { X, Upload, Trash2, AlertCircle, Check } from 'lucide-react';
import {
  ExpenseCategory,
  ExpenseRecord,
  EXPENSE_CATEGORIES,
  PaymentMethod,
  PAYMENT_METHODS,
} from '../types';
import { getLocalDateKey } from '../../../lib/dateUtils';

interface QuickExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (expense: {
    id: string;
    title: string;
    amount: number;
    category: ExpenseCategory;
    date: string;
    paymentMethod: PaymentMethod;
    note?: string;
    receiptImage?: string;
    createdAt?: string;
  }) => Promise<void>;
  initialExpense?: ExpenseRecord | null;
  defaultDate?: string;
  categories?: string[];
}

async function compressReceiptImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 900;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not process receipt image.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.68);
        if (dataUrl.length > 320000) {
          resolve(canvas.toDataURL('image/jpeg', 0.45));
        } else {
          resolve(dataUrl);
        }
      };
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

export const QuickExpenseModal: React.FC<QuickExpenseModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialExpense = null,
  defaultDate,
  categories = EXPENSE_CATEGORIES,
}) => {
  const [amountInput, setAmountInput] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Food');
  const [date, setDate] = useState(defaultDate || getLocalDateKey());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [note, setNote] = useState('');
  const [receiptImage, setReceiptImage] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const amountInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (initialExpense) {
      setAmountInput(String(initialExpense.amount));
      setTitle(initialExpense.title);
      setCategory(initialExpense.category);
      setDate(initialExpense.date);
      setPaymentMethod(initialExpense.paymentMethod || 'UPI');
      setNote(initialExpense.note || '');
      setReceiptImage(initialExpense.receiptImage || undefined);
    } else {
      setAmountInput('');
      setTitle('');
      setCategory('Food');
      setDate(defaultDate || getLocalDateKey());
      setPaymentMethod('UPI');
      setNote('');
      setReceiptImage(undefined);
    }
    setError(null);
    setIsSubmitting(false);
    setTimeout(() => amountInputRef.current?.focus(), 60);
  }, [isOpen, initialExpense, defaultDate]);

  if (!isOpen) return null;

  const handleReceiptChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file for the receipt.');
      return;
    }
    try {
      const compressed = await compressReceiptImage(file);
      setReceiptImage(compressed);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to attach receipt image.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const amount = parseFloat(amountInput);
    if (!amount || isNaN(amount) || amount <= 0) {
      setError('Enter a valid expense amount greater than ₹0.');
      return;
    }
    if (amount > 100000000) {
      setError('Amount exceeds maximum transaction limit.');
      return;
    }

    const cleanTitle = title.trim() || category;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError('Select a valid date.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await onSave({
        id: initialExpense?.id || `exp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        title: cleanTitle,
        amount: Math.round(amount * 100) / 100,
        category,
        date,
        paymentMethod,
        note: note.trim() || undefined,
        receiptImage,
        createdAt: initialExpense?.createdAt,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save expense. Please retry.');
      setIsSubmitting(false);
    }
  };

  return (
    <div
      id="quick-expense-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-expense-modal-title"
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg bg-white dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 py-4 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md border-b border-zinc-200 dark:border-zinc-800">
          <h2
            id="quick-expense-modal-title"
            className="text-base font-bold text-zinc-900 dark:text-zinc-50 tracking-tight"
          >
            {initialExpense ? 'Edit Expense' : 'Record Expense'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {/* Amount Input — Hero Entry */}
          <div>
            <label
              htmlFor="expense-amount-input"
              className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5"
            >
              Amount (INR)
            </label>
            <div className="relative flex items-center">
              <span className="absolute left-4 text-2xl font-bold font-mono text-zinc-400 dark:text-zinc-500 select-none">
                ₹
              </span>
              <input
                ref={amountInputRef}
                id="expense-amount-input"
                type="number"
                inputMode="decimal"
                step="any"
                min="0.01"
                required
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="0"
                className="w-full pl-10 pr-4 py-3.5 text-3xl font-bold font-mono tabular-nums bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-zinc-50 focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>
          </div>

          {/* Expense Title */}
          <div>
            <label
              htmlFor="expense-title-input"
              className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5"
            >
              Title
            </label>
            <input
              id="expense-title-input"
              type="text"
              maxLength={150}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Lunch, Auto fare, Milk & vegetables"
              className="w-full px-3.5 py-2.5 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>

          {/* Category Quick Selector */}
          <div>
            <span className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-2">
              Category
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {categories.map((cat) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer text-center truncate border ${
                      active
                        ? 'bg-zinc-900 text-white border-zinc-900 dark:bg-zinc-100 dark:text-zinc-900 dark:border-zinc-100 font-semibold'
                        : 'bg-white dark:bg-zinc-900/60 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date & Payment Method Row */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="expense-date-input"
                className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5"
              >
                Date
              </label>
              <input
                id="expense-date-input"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 text-sm font-mono bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label
                htmlFor="expense-payment-select"
                className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5"
              >
                Payment Method
              </label>
              <select
                id="expense-payment-select"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className="w-full px-3 py-2.5 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Optional Note */}
          <div>
            <label
              htmlFor="expense-note-input"
              className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5"
            >
              Note <span className="font-normal text-zinc-400">(optional)</span>
            </label>
            <input
              id="expense-note-input"
              type="text"
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add extra detail..."
              className="w-full px-3.5 py-2.5 text-sm bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Optional Receipt Image */}
          <div>
            <span className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 mb-1.5">
              Receipt Image <span className="font-normal text-zinc-400">(optional)</span>
            </span>
            {receiptImage ? (
              <div className="flex items-center gap-3 p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900">
                <img
                  src={receiptImage}
                  alt="Attached receipt preview"
                  className="w-12 h-12 rounded-lg object-cover border border-zinc-200 dark:border-zinc-700"
                />
                <span className="text-xs text-zinc-600 dark:text-zinc-300 flex-1">
                  Receipt attached
                </span>
                <button
                  type="button"
                  onClick={() => setReceiptImage(undefined)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              </div>
            ) : (
              <label className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:border-zinc-400 dark:hover:border-zinc-500 cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>Attach receipt photo</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleReceiptChange}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Submit */}
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 min-h-[46px] px-4 rounded-xl border border-zinc-200 dark:border-zinc-800 text-sm font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              id="btn-save-expense"
              type="submit"
              disabled={isSubmitting}
              className="flex-[2] min-h-[46px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSubmitting ? (
                <span>Saving...</span>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>{initialExpense ? 'Update Expense' : 'Save Expense'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
