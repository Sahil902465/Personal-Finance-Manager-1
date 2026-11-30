import { createClient } from '@supabase/supabase-js';
import type { SavingsGoal, Transaction } from '@/types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase env vars. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

/* ---------- DB row shapes ---------- */

export interface TransactionRow {
  id: string;
  user_id: string;
  title: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
  date: string;
  payment_method: string;
  description: string;
  created_at: string;
}

export interface SavingsGoalRow {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  saved_amount: number;
  created_at: string;
}

export interface BudgetSettingsRow {
  user_id: string;
  monthly_limit: number;
  category_budgets: Record<string, number>;
  updated_at: string;
}

export interface ProfileRow {
  id: string;
  full_name: string;
  currency: string;
  dark_mode: boolean;
  created_at: string;
}

/* ---------- row <-> domain object mappers ---------- */

export function rowToTransaction(r: TransactionRow): Transaction {
  return {
    id: r.id,
    title: r.title,
    amount: Number(r.amount),
    type: r.type,
    category: r.category,
    date: typeof r.date === 'string' ? r.date.slice(0, 10) : String(r.date),
    paymentMethod: r.payment_method,
    description: r.description ?? '',
  };
}

export function transactionToRow(
  t: Omit<Transaction, 'id'>
): Omit<TransactionRow, 'id' | 'user_id' | 'created_at'> {
  return {
    title: t.title,
    amount: t.amount,
    type: t.type,
    category: t.category,
    date: t.date,
    payment_method: t.paymentMethod,
    description: t.description ?? '',
  };
}

export function rowToGoal(r: SavingsGoalRow): SavingsGoal {
  return {
    id: r.id,
    name: r.name,
    targetAmount: Number(r.target_amount),
    savedAmount: Number(r.saved_amount),
    createdAt: r.created_at,
  };
}
