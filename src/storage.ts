import { EXPENSE_CATEGORIES, PAYMENT_METHODS, todayISO, type Transaction } from './types';

/*
 * Local-storage helpers for UI-only preferences (dark mode fallback, dismissed
 * alert IDs). All financial data now lives in Supabase. The old fake-auth and
 * localStorage user/session code has been removed in favour of Supabase Auth.
 */

const PREFIX = 'expensewise.';

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function save<T>(key: string, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // storage unavailable (private mode etc.)
  }
}

export function remove(key: string): void {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    // ignore
  }
}

function dateInPastMonth(monthsAgo: number, dayOfMonth: number): string {
  const now = new Date();
  const targetYear = now.getFullYear();
  const targetMonth = now.getMonth() - monthsAgo;
  const maxDay = new Date(targetYear, targetMonth + 1, 0).getDate();
  const safeDay = monthsAgo === 0 ? Math.min(dayOfMonth, now.getDate()) : Math.min(dayOfMonth, maxDay);
  const d = new Date(targetYear, targetMonth, Math.max(1, safeDay));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export interface SampleTransactionInput {
  title: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
  paymentMethod: string;
  monthsAgo: number;
  day: number;
  description: string;
}

/**
 * Returns sample transaction payloads (without ids) ready to be inserted into
 * the Supabase `transactions` table for the current user.
 */
export function makeSampleTransactionInputs(): Omit<Transaction, 'id'>[] {
  const entries: Array<[string, number, 'income' | 'expense', string, string, number, number, string]> = [
    // Current month
    ['Monthly salary', 58000, 'income', 'Salary', 'Bank Transfer', 0, 1, 'Monthly payroll credit'],
    ['Freelance UI audit', 11500, 'income', 'Freelancing', 'Bank Transfer', 0, 10, 'Client milestone payment'],
    ['Apartment electricity & fiber', 3450, 'expense', 'Bills', 'Net Banking', 0, 3, 'Monthly utilities'],
    ['BigBasket weekly groceries', 3200, 'expense', 'Food', 'UPI', 0, 4, 'Fresh produce and pantry'],
    ['Metro pass & Uber rides', 1850, 'expense', 'Transportation', 'UPI', 0, 6, 'Daily office commute'],
    ['Specialty coffee & team lunch', 1420, 'expense', 'Food', 'Credit Card', 0, 9, 'Client lunch & cafe'],
    ['Running shoes & athletic gear', 4890, 'expense', 'Shopping', 'Credit Card', 0, 12, 'Fitness gear upgrade'],
    ['Cloud architecture course', 2600, 'expense', 'Education', 'Debit Card', 0, 14, 'Annual learning module'],
    ['Streaming & weekend cinema', 1350, 'expense', 'Entertainment', 'UPI', 0, 16, 'Movies & subscriptions'],
    ['Dental checkup & pharmacy', 1650, 'expense', 'Healthcare', 'Debit Card', 0, 18, 'Routine checkup'],
    // 1 month ago
    ['Monthly salary', 58000, 'income', 'Salary', 'Bank Transfer', 1, 1, 'Monthly payroll credit'],
    ['Design system workshop', 9000, 'income', 'Freelancing', 'Bank Transfer', 1, 15, 'Weekend workshop'],
    ['Electricity, water & broadband', 3280, 'expense', 'Bills', 'Net Banking', 1, 3, 'Monthly utilities'],
    ['Groceries & organic market', 5400, 'expense', 'Food', 'UPI', 1, 8, 'Monthly pantry stock'],
    ['Fuel & intercity cab', 2750, 'expense', 'Transportation', 'Credit Card', 1, 12, 'Commute and airport drop'],
    ['Noise-cancelling earbuds', 4200, 'expense', 'Shopping', 'Credit Card', 1, 17, 'Work desk audio'],
    ['Technical books bundle', 1950, 'expense', 'Education', 'UPI', 1, 20, 'Reference books'],
    ['Concert & dinner with friends', 2400, 'expense', 'Entertainment', 'UPI', 1, 24, 'Weekend outing'],
    // 2 months ago
    ['Monthly salary', 55000, 'income', 'Salary', 'Bank Transfer', 2, 1, 'Monthly payroll credit'],
    ['Electricity & mobile postpaid', 3100, 'expense', 'Bills', 'Net Banking', 2, 4, 'Monthly utilities'],
    ['Supermarket & dining out', 4950, 'expense', 'Food', 'UPI', 2, 11, 'Food and dining'],
    ['Metro & auto fares', 2100, 'expense', 'Transportation', 'Cash', 2, 14, 'Local transit'],
    ['Autumn wardrobe essentials', 3800, 'expense', 'Shopping', 'Debit Card', 2, 19, 'Clothing'],
    ['Annual health screening', 2900, 'expense', 'Healthcare', 'Credit Card', 2, 23, 'Preventive labs'],
    // 3 months ago
    ['Monthly salary', 55000, 'income', 'Salary', 'Bank Transfer', 3, 1, 'Monthly payroll credit'],
    ['Consulting retainer', 7500, 'income', 'Business', 'Bank Transfer', 3, 18, 'Advisory session'],
    ['Utilities & internet', 2980, 'expense', 'Bills', 'Net Banking', 3, 5, 'Monthly utilities'],
    ['Groceries & cafe visits', 4600, 'expense', 'Food', 'UPI', 3, 12, 'Monthly food'],
    ['Train tickets & cabs', 2350, 'expense', 'Transportation', 'UPI', 3, 16, 'Travel'],
    ['Workspace accessories', 3150, 'expense', 'Shopping', 'Credit Card', 3, 21, 'Desk lamp and stand'],
    ['Streaming & gaming pass', 1200, 'expense', 'Entertainment', 'UPI', 3, 25, 'Subscriptions'],
  ];

  return entries.map(([title, amount, type, category, paymentMethod, monthsAgo, day, description]) => ({
    title,
    amount,
    type,
    category,
    date: dateInPastMonth(monthsAgo, day),
    paymentMethod: PAYMENT_METHODS.includes(paymentMethod) ? paymentMethod : PAYMENT_METHODS[0],
    description,
  }));
}

export function defaultBudgetConfig(): { monthlyLimit: number } {
  return { monthlyLimit: 25000 };
}

export function defaultCategoryBudgets(): Record<string, number> {
  return {
    Food: 6000,
    Shopping: 5000,
    Transportation: 3000,
    Bills: 4000,
    Entertainment: 2500,
  };
}

export { todayISO, EXPENSE_CATEGORIES };
