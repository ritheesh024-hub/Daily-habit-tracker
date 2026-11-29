export type ExpenseCategory =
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

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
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

export interface FinanceSettings {
  userId: string;
  currency: 'INR';
  monthlyAllowance: number;
  monthlySavingsTarget: number;
  openingSavingsBalance: number;
  monthlyGroceryBudget: number;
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
  categoryLimits: Partial<Record<ExpenseCategory, number>>;
  updatedAt: string;
}

export interface SavingsTransaction {
  id: string;
  userId: string;
  type: SavingsTransactionType;
  amount: number; // Positive INR amount
  date: string; // YYYY-MM-DD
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
  starterTemplateApplied: false,
};

/**
 * Optional, editable starter template based on the user's Bachelor Life Budget Plan.
 * NEVER hardcoded or forced onto user accounts — explicitly applied only when the user opts in.
 *
 * Breakdown (₹8,000 total):
 * - Rent: ₹2,700
 * - Electricity: ₹20
 * - Food & Groceries: ₹2,700 (split into Groceries ₹1,800 + Food ₹900, fully editable)
 * - Travel, Mobile & Toiletries: ₹450 (Transportation ₹150 + Mobile recharge ₹150 + Personal care ₹150)
 * - Emergency Buffer: ₹130 (Other ₹130)
 * - Monthly Savings Target: ₹2,000 (allocated to savings target, NOT an expense budget!)
 * Planned Expenses = ₹6,000 + Savings Target ₹2,000 = ₹8,000.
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
  } as Partial<Record<ExpenseCategory, number>>,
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

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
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
