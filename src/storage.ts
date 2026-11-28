import { EXPENSE_CATEGORIES, PAYMENT_METHODS, todayISO } from './types';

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

const SAMPLE_NAMES = [
  ['Groceries at BigBasket', 'Food', 'UPI'],
  ['Metro card recharge', 'Transportation', 'Debit Card'],
  ['Movie night with friends', 'Entertainment', 'Cash'],
  ['Semester textbooks', 'Education', 'Credit Card'],
  ['Electricity bill', 'Bills', 'Net Banking'],
  ['New running shoes', 'Shopping', 'UPI'],
  ['Doctor consultation', 'Healthcare', 'Cash'],
  ['Monthly salary', 'Salary', 'Bank Transfer'],
  ['Lunch at campus canteen', 'Food', 'Cash'],
  ['WiFi + mobile recharge', 'Bills', 'UPI'],
  ['Freelance logo project', 'Freelancing', 'Bank Transfer'],
  ['Cab to railway station', 'Transportation', 'UPI'],
  ['Online course subscription', 'Education', 'Credit Card'],
  ['Birthday gift for friend', 'Shopping', 'UPI'],
  ['Weekend trip snacks', 'Food', 'Cash'],
];

function shiftDay(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

export function makeSampleTransactions() {
  const pick = <T,>(arr: T[], i: number) => arr[i % arr.length];
  return SAMPLE_NAMES.map((entry, i) => {
    const [title, category, method] = entry;
    const isIncome = category === 'Salary' || category === 'Freelancing';
    return {
      id: crypto.randomUUID(),
      title,
      amount: isIncome ? (category === 'Salary' ? 25000 : 4500) : [850, 300, 450, 1200, 1400, 2200, 600, 350, 180][i % 9],
      type: isIncome ? ('income' as const) : ('expense' as const),
      category,
      date: shiftDay(i * 2 + 1),
      paymentMethod: pick(PAYMENT_METHODS, PAYMENT_METHODS.indexOf(method) >= 0 ? PAYMENT_METHODS.indexOf(method) : 0),
      description: isIncome ? '' : 'Sample transaction',
    };
  });
}

export function defaultBudgetConfig(): { monthlyLimit: number } {
  return { monthlyLimit: 20000 };
}

export function ensureFreshInstall(): boolean {
  return localStorage.getItem('expensewise.seeded') === null;
}

export function markSeeded(): void {
  localStorage.setItem('expensewise.seeded', '1');
}

export { todayISO, EXPENSE_CATEGORIES };

/* ---------- simple client-side auth (demo/practical use) ---------- */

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
