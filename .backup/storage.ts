import { EXPENSE_CATEGORIES, PAYMENT_METHODS, todayISO, type Transaction } from './types';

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

export function makeSampleTransactions(): Transaction[] {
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
    id: crypto.randomUUID(),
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

export function ensureFreshInstall(): boolean {
  return localStorage.getItem('expensewise.seeded') === null;
}

export function markSeeded(): void {
  localStorage.setItem('expensewise.seeded', '1');
}

export { todayISO, EXPENSE_CATEGORIES };

/* ---------- simple client-side auth (preserved for existing compatibility) ---------- */

export interface StoredUser {
  name: string;
  email: string;
  passwordHash: string;
}

function simpleHash(text: string): string {
  let h1 = 0xdeadbeef ^ text.length;
  let h2 = 0x41c6ce57 ^ text.length;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h2 >>> 0).toString(36)}${(h1 >>> 0).toString(36)}`;
}

export function getUsers(): StoredUser[] {
  return load('users', [] as StoredUser[]);
}

export function registerUser(name: string, email: string, password: string): StoredUser {
  const users = getUsers();
  const user: StoredUser = { name, email: email.toLowerCase(), passwordHash: simpleHash(password) };
  users.push(user);
  save('users', users);
  return user;
}

export function authenticate(email: string, password: string): StoredUser | null {
  const target = simpleHash(password);
  return getUsers().find((u) => u.email === email.toLowerCase() && u.passwordHash === target) ?? null;
}

export interface Session {
  name: string;
  email: string;
}

export function getSession(): Session | null {
  return load('session', null as Session | null);
}

export function setSession(user: StoredUser): void {
  save('session', { name: user.name, email: user.email });
}

export function clearSession(): void {
  remove('session');
}
