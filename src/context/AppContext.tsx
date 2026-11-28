import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { SavingsGoal, Transaction } from '@/types';
import {
  defaultBudgetConfig,
  load,
  makeSampleTransactions,
  markSeeded,
  save,
} from '@/storage';

interface AppData {
  transactions: Transaction[];
  goals: SavingsGoal[];
  budgetLimit: number;
  userName: string;
  darkMode: boolean;
  toast: { message: string; type: 'success' | 'error' } | null;
  showToast: (message: string, type?: 'success' | 'error') => void;
  addTransaction: (t: Omit<Transaction, 'id'>) => void;
  updateTransaction: (id: string, t: Omit<Transaction, 'id'>) => void;
  deleteTransaction: (id: string) => void;
  addGoal: (name: string, targetAmount: number) => void;
  addGoalContribution: (goalId: string, amount: number) => void;
  deleteGoal: (goalId: string) => void;
  setBudgetLimit: (limit: number) => void;
  setUserName: (name: string) => void;
  toggleDarkMode: () => void;
  clearAllData: () => void;
  loadSampleData: () => void;
}

const AppContext = createContext<AppData | null>(null);

const EMPTY_TRANSACTIONS: Transaction[] = [];
const EMPTY_GOALS: SavingsGoal[] = [];

export function AppProvider({ children }: { children: ReactNode }) {
  const [transactions, setTransactions] = useState<Transaction[]>(() => load('transactions', EMPTY_TRANSACTIONS));
  const [goals, setGoals] = useState<SavingsGoal[]>(() => load('goals', EMPTY_GOALS));
  const [budgetLimit, setBudgetLimitState] = useState<number>(() => load('budget', defaultBudgetConfig()).monthlyLimit);
  const [userName, setUserNameState] = useState<string>(() => load('userName', 'Aarav Sharma'));
  const [darkMode, setDarkMode] = useState<boolean>(() => load('darkMode', false));
  const [toast, setToast] = useState<AppData['toast']>(null);

  useEffect(() => save('transactions', transactions), [transactions]);
  useEffect(() => save('goals', goals), [goals]);
  useEffect(() => save('budget', { monthlyLimit: budgetLimit }), [budgetLimit]);
  useEffect(() => save('userName', userName), [userName]);
  useEffect(() => {
    save('darkMode', darkMode);
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    window.setTimeout(() => setToast(null), 3000);
  }, []);

  const addTransaction = useCallback((t: Omit<Transaction, 'id'>) => {
    setTransactions((prev) => [{ ...t, id: crypto.randomUUID() }, ...prev]);
    showToast('Transaction added successfully');
  }, [showToast]);

  const updateTransaction = useCallback((id: string, t: Omit<Transaction, 'id'>) => {
    setTransactions((prev) => prev.map((tx) => (tx.id === id ? { ...t, id } : tx)));
    showToast('Transaction updated successfully');
  }, [showToast]);

  const deleteTransaction = useCallback((id: string) => {
    setTransactions((prev) => prev.filter((tx) => tx.id !== id));
    showToast('Transaction deleted', 'success');
  }, [showToast]);

  const addGoal = useCallback((name: string, targetAmount: number) => {
    setGoals((prev) => [
      ...prev,
      { id: crypto.randomUUID(), name, targetAmount, savedAmount: 0, createdAt: new Date().toISOString() },
    ]);
    showToast('Savings goal created');
  }, [showToast]);

  const addGoalContribution = useCallback((goalId: string, amount: number) => {
    setGoals((prev) =>
      prev.map((g) => (g.id === goalId ? { ...g, savedAmount: Math.min(g.savedAmount + amount, g.targetAmount) } : g))
    );
    showToast('Contribution added to goal');
  }, [showToast]);

  const deleteGoal = useCallback((goalId: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== goalId));
    showToast('Goal deleted');
  }, [showToast]);

  const setBudgetLimit = useCallback((limit: number) => {
    setBudgetLimitState(limit);
    showToast('Monthly budget updated');
  }, [showToast]);

  const setUserName = useCallback((name: string) => {
    setUserNameState(name);
    showToast('Profile updated');
  }, [showToast]);

  const toggleDarkMode = useCallback(() => setDarkMode((d) => !d), []);

  const clearAllData = useCallback(() => {
    setTransactions(EMPTY_TRANSACTIONS);
    setGoals(EMPTY_GOALS);
    setBudgetLimitState(defaultBudgetConfig().monthlyLimit);
    showToast('All data has been cleared');
  }, [showToast]);

  const loadSampleData = useCallback(() => {
    setTransactions(makeSampleTransactions());
    markSeeded();
    showToast('Sample transactions loaded');
  }, [showToast]);

  const value = useMemo<AppData>(
    () => ({
      transactions,
      goals,
      budgetLimit,
      userName,
      darkMode,
      toast,
      showToast,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addGoal,
      addGoalContribution,
      deleteGoal,
      setBudgetLimit,
      setUserName,
      toggleDarkMode,
      clearAllData,
      loadSampleData,
    }),
    [
      transactions, goals, budgetLimit, userName, darkMode, toast,
      showToast, addTransaction, updateTransaction, deleteTransaction,
      addGoal, addGoalContribution, deleteGoal, setBudgetLimit, setUserName,
      toggleDarkMode, clearAllData, loadSampleData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppData {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

export interface MonthTotals {
  income: number;
  expense: number;
  balance: number;
  savings: number;
}

export function totalsFor(transactions: Transaction[]): MonthTotals {
  let income = 0;
  let expense = 0;
  for (const t of transactions) {
    if (t.type === 'income') income += t.amount;
    else expense += t.amount;
  }
  return { income, expense, balance: income - expense, savings: income - expense };
}
