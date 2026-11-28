export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string; // YYYY-MM-DD
  paymentMethod: string;
  description?: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  createdAt: string;
}

export const EXPENSE_CATEGORIES = [
  'Food',
  'Shopping',
  'Transportation',
  'Education',
  'Entertainment',
  'Healthcare',
  'Bills',
  'Other',
];

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelancing',
  'Business',
  'Pocket Money',
  'Other',
];

export const PAYMENT_METHODS = ['Cash', 'UPI', 'Debit Card', 'Credit Card', 'Net Banking', 'Bank Transfer'];

export const CATEGORY_COLORS: Record<string, string> = {
  Food: '#f97316',
  Shopping: '#7d57cc',
  Transportation: '#3b82f6',
  Education: '#10b981',
  Entertainment: '#ec4899',
  Healthcare: '#ef4444',
  Bills: '#eab308',
  Other: '#64748b',
  Salary: '#10b981',
  Freelancing: '#3b82f6',
  Business: '#7d57cc',
  'Pocket Money': '#f59e0b',
};

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

export function monthName(monthStr: string): string {
  const d = new Date(monthStr + '-01T00:00:00');
  return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}
