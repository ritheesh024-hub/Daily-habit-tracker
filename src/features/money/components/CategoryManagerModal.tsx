import React, { useState } from 'react';
import { X, Plus, Trash2, Tag } from 'lucide-react';
import {
  CATEGORY_COLORS,
  CUSTOM_CATEGORY_COLOR_PALETTE,
  CustomExpenseCategory,
  EXPENSE_CATEGORIES,
} from '../types';

interface CategoryManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  customCategories: CustomExpenseCategory[];
  onAddCategory: (name: string, color: string) => Promise<void>;
  onRemoveCategory: (categoryId: string) => Promise<void>;
}

export const CategoryManagerModal: React.FC<CategoryManagerModalProps> = ({
  isOpen,
  onClose,
  customCategories,
  onAddCategory,
  onRemoveCategory,
}) => {
  const [name, setName] = useState('');
  const [color, setColor] = useState(CUSTOM_CATEGORY_COLOR_PALETTE[0]);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      await onAddCategory(name.trim(), color);
      setName('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-5 space-y-5 max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-zinc-500" />
            <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50">
              Manage Categories
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close category manager"
            className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Add Custom Category Form */}
        <form onSubmit={handleSubmit} className="space-y-3 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200/80 dark:border-zinc-800">
          <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
            Add Custom Category
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              maxLength={40}
              required
              placeholder="e.g., Gym, Subscriptions, Books, Laundry"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm text-zinc-900 dark:text-zinc-100"
            />
            <button
              type="submit"
              disabled={submitting || !name.trim()}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] text-zinc-500">Accent:</span>
            {CUSTOM_CATEGORY_COLOR_PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                aria-label={`Select color ${c}`}
                className={`w-5 h-5 rounded-full cursor-pointer transition-transform ${
                  color === c ? 'ring-2 ring-offset-2 ring-zinc-900 dark:ring-zinc-100 dark:ring-offset-zinc-950 scale-110' : ''
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </form>

        {/* Custom Categories List */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
            Your Custom Categories ({customCategories.length})
          </p>
          {customCategories.length === 0 ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400 py-2">
              No custom categories created yet. Removing a custom category later preserves all past transactions.
            </p>
          ) : (
            <div className="divide-y divide-zinc-100 dark:divide-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
              {customCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="px-3.5 py-2.5 flex items-center justify-between bg-white dark:bg-zinc-900/80"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {cat.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveCategory(cat.id)}
                    aria-label={`Remove ${cat.name}`}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Built-in Categories */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-zinc-600 dark:text-zinc-400">
            Built-In Categories ({EXPENSE_CATEGORIES.length})
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {EXPENSE_CATEGORIES.map((cat) => (
              <div
                key={cat}
                className="px-3 py-2 rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/40 flex items-center gap-2"
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: CATEGORY_COLORS[cat] }}
                />
                <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300 truncate">
                  {cat}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
