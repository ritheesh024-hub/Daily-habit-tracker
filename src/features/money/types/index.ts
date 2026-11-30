export type DefaultExpenseCategory =
  | 'Rent'
  | 'Food'
  | 'Groceries'
  | 'Electricity'
  | 'Transportation'
  | 'Mobile recharge'
  | 'Personal care'
  | 'Education'
  | 'Shopping'
  | 'Entertainment'
  | 'Health'
  | 'Other';

// Supports all 12 built-in categories plus user-created custom categories
export type ExpenseCategory = DefaultExpenseCategory | (string & {});

export const EXPENSE_CATEGORIES: DefaultExpenseCategory[] = [
  'Rent',
  'Food',
  'Groceries',
  'Electricity',
  'Transportation',
  'Mobile recharge',
  'Personal care',
  'Education',
  'Shopping',
  'Entertainment',
  'Health',
  'Other',
];

export interface CustomExpenseCategory {
  id: string;
  name: string;
  color: string;
}

export const CUSTOM_CATEGORY_COLOR_PALETTE = [
  '#10b981',
  '#0ea5e9',
  '#6366f1',
  '#8b5cf6',
  '#f97316',
  '#ec4899',
  '#14b8a6',
  '#eab308',
  '#f43f5e',
  '#64748b',
];

export type PaymentMethod = 'UPI' | 'Cash' | 'Debit Card' | 'Credit Card' | 'Bank Transfer' | 'Other';

export const PAYMENT_METHODS: PaymentMethod[] = [
  'UPI',
  'Cash',
  'Debit Card',
  'Credit Card',
  'Bank Transfer',
  'Other',
];

export type IncomeType = 'Monthly Allowance' | 'Salary' | 'Other Income' | 'Additional Money';

export const INCOME_TYPES: IncomeType[] = [
  'Monthly Allowance',
  'Salary',
  'Other Income',
  'Additional Money',
];

export type SavingsTransactionType = 'deposit' | 'withdrawal';

export type SavingsAccountType =
  | 'Bank Savings'
  | 'Emergency Fund'
  | 'Cash Reserve'
  | 'Fixed Deposit'
  | 'Other';

export const SAVINGS_ACCOUNT_TYPES: SavingsAccountType[] = [
  'Bank Savings',
  'Emergency Fund',
  'Cash Reserve',
  'Fixed Deposit',
  'Other',
];

export type LedgerTransactionType = 'income' | 'expense' | 'transfer';

export interface UnifiedLedgerTransaction {
  id: string;
  sourceId: string;
  type: LedgerTransactionType;
  direction?: SavingsTransactionType; // Only for type === 'transfer'
  title: string;
  subtitle: string;
  category: string;
  amount: number; // Always positive INR amount
  date: string; // YYYY-MM-DD local date
  paymentMethod?: string;
  accountName?: string;
  goalName?: string;
  note?: string;
  receiptImage?: string;
  createdAt: string;
  rawExpense?: ExpenseRecord;
  rawIncome?: IncomeRecord;
  rawSavingsTransaction?: SavingsTransaction;
}

export interface FinanceSettings {
  userId: string;
  currency: 'INR';
  monthlyAllowance: number;
  monthlySavingsTarget: number;
  openingSavingsBalance: number;
  monthlyGroceryBudget: number;
  customCategories?: CustomExpenseCategory[];
  starterTemplateApplied?: boolean;
  updatedAt: string;
}

export interface ExpenseRecord {
  id: string;
  userId: string;
  title: string;
  amount: number; // Positive INR amount
  category: ExpenseCategory;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  note?: string;
  receiptImage?: string; // Compressed data URL (optional)
  createdAt: string;
  updatedAt: string;
}

export interface IncomeRecord {
  id: string;
  userId: string;
  source: string;
  type: IncomeType;
  amount: number; // Positive INR amount
  date: string; // YYYY-MM-DD
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyBudget {
  id: string; // e.g. budget_2026-11
  userId: string;
  month: string; // YYYY-MM
  totalLimit: number;
  categoryLimits: Record<string, number | undefined>;
  updatedAt: string;
}

export interface SavingsAccount {
  id: string;
  userId: string;
  name: string;
  accountType: SavingsAccountType;
  openingBalance: number;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SavingsTransaction {
  id: string;
  userId: string;
  type: SavingsTransactionType;
  amount: number; // Positive INR amount
  date: string; // YYYY-MM-DD
  accountId?: string; // Optional; unlinked records map to Main Savings
  goalId?: string;
  note?: string;
  createdAt: string;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  title: string;
  targetAmount: number;
  currentAmount: number; // Explicitly tracked or linked deposits
  deadline?: string; // YYYY-MM-DD
  category?: string;
  completed?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface GroceryItem {
  id: string;
  userId: string;
  month: string; // YYYY-MM
  name: string;
  quantity: string;
  estimatedCost: number;
  actualCost?: number | null;
  weekNumber: 1 | 2 | 3 | 4;
  bought: boolean;
  boughtDate?: string | null;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export const DEFAULT_FINANCE_SETTINGS: Omit<FinanceSettings, 'userId' | 'updatedAt'> = {
  currency: 'INR',
  monthlyAllowance: 0,
  monthlySavingsTarget: 0,
  openingSavingsBalance: 0,
  monthlyGroceryBudget: 0,
  customCategories: [],
  starterTemplateApplied: false,
};

/**
 * Optional, editable starter template based on the user's Bachelor Life Budget Plan.
 * NEVER hardcoded or forced onto user accounts — explicitly applied only when the user opts in.
 */
export const BACHELOR_LIFE_STARTER_TEMPLATE = {
  name: 'Bachelor Life Starter Plan (₹8,000)',
  description:
    'Editable monthly plan: ₹6,000 planned expenses + ₹2,000 savings target = ₹8,000 allowance. Customize any value anytime.',
  monthlyAllowance: 8000,
  monthlySavingsTarget: 2000,
  monthlyGroceryBudget: 1800,
  totalExpenseBudget: 6000,
  categoryLimits: {
    Rent: 2700,
    Electricity: 20,
    Groceries: 1800,
    Food: 900,
    Transportation: 150,
    'Mobile recharge': 150,
    'Personal care': 150,
    Other: 130,
  } as Record<string, number>,
};

export interface StarterGroceryTemplateItem {
  name: string;
  quantity: string;
  estimatedCost: number;
  weekNumber: 1 | 2 | 3 | 4;
}

/**
 * Optional editable starter grocery checklist based on Bachelor Life Monthly Grocery Tracker.
 * Kept strictly separate from actual purchase costs until user marks items bought with real prices.
 */
export const BACHELOR_LIFE_GROCERY_TEMPLATE: StarterGroceryTemplateItem[] = [
  { name: 'Rice', quantity: '5 kg', estimatedCost: 300, weekNumber: 1 },
  { name: 'Wheat Flour (Atta)', quantity: '2 kg', estimatedCost: 110, weekNumber: 1 },
  { name: 'Cooking Oil', quantity: '1 L', estimatedCost: 140, weekNumber: 1 },
  { name: 'Toor / Moong Dal', quantity: '1 kg', estimatedCost: 150, weekNumber: 1 },
  { name: 'Eggs', quantity: '30 pcs', estimatedCost: 195, weekNumber: 1 },
  { name: 'Milk & Curd (Week 1)', quantity: '3.5 L', estimatedCost: 210, weekNumber: 1 },
  { name: 'Fresh Vegetables (Week 1)', quantity: 'Weekly pack', estimatedCost: 160, weekNumber: 1 },
  { name: 'Onions, Tomatoes & Potatoes', quantity: '3 kg', estimatedCost: 110, weekNumber: 2 },
  { name: 'Oats / Poha / Bread', quantity: '1 kg', estimatedCost: 120, weekNumber: 2 },
  { name: 'Fresh Vegetables & Fruits (Week 2)', quantity: 'Weekly pack', estimatedCost: 170, weekNumber: 2 },
  { name: 'Spices, Salt & Tea/Coffee', quantity: 'Monthly refill', estimatedCost: 135, weekNumber: 3 },
];

export const CATEGORY_COLORS: Record<string, string> = {
  Rent: '#6366f1',
  Food: '#f97316',
  Groceries: '#10b981',
  Electricity: '#eab308',
  Transportation: '#0ea5e9',
  'Mobile recharge': '#8b5cf6',
  'Personal care': '#ec4899',
  Education: '#3b82f6',
  Shopping: '#f43f5e',
  Entertainment: '#a855f7',
  Health: '#14b8a6',
  Other: '#71717a',
};

export function getCategoryColor(
  category: string,
  customCategories?: CustomExpenseCategory[]
): string {
  if (CATEGORY_COLORS[category]) return CATEGORY_COLORS[category];
  const custom = customCategories?.find(
    (c) => c.name.toLowerCase() === category.toLowerCase()
  );
  return custom?.color || '#71717a';
}

export function getAllExpenseCategories(
  customCategories?: CustomExpenseCategory[]
): string[] {
  const base: string[] = [...EXPENSE_CATEGORIES];
  if (!customCategories || customCategories.length === 0) return base;
  const seen = new Set(base.map((c) => c.toLowerCase()));
  for (const cat of customCategories) {
    const trimmed = cat.name.trim();
    if (trimmed && !seen.has(trimmed.toLowerCase())) {
      seen.add(trimmed.toLowerCase());
      base.push(trimmed);
    }
  }
  return base;
}
