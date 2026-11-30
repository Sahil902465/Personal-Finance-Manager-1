import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  currentMonth,
  formatCurrency,
  type BudgetAlert,
  type SavingsGoal,
  type Transaction,
} from '@/types';
import {
  defaultBudgetConfig,
  defaultCategoryBudgets,
  load,
  makeSampleTransactions,
  markSeeded,
  save,
} from '@/storage';
import { computeBudgetAlerts, totalsFor, type MonthTotals } from '@/utils/finance';

export type ToastType = 'success' | 'error' | 'warning';

interface AppData {
  transactions: Transaction[];
  goals: SavingsGoal[];
  budgetLimit: number;
  categoryBudgets: Record<string, number>;
  alerts: BudgetAlert[];
  dismissedAlertIds: string[];
  userName: string;
  darkMode: boolean;
  toast: { message: string; type: ToastType } | null;
  showToast: (message: string, type?: ToastType) => void;
  addTransaction: (t: Omit<Transaction, 'id'>) => void;
  updateTransaction: (id: string, t: Omit<Transaction, 'id'>) => void;
  deleteTransaction: (id: string) => void;
  addGoal: (name: string, targetAmount: number) => void;
  addGoalContribution: (goalId: string, amount: number) => void;
  updateGoalTarget: (goalId: string, targetAmount: number) => void;
  deleteGoal: (goalId: string) => void;
  setBudgetLimit: (limit: number) => void;
  setCategoryBudget: (category: string, limit: number) => void;
  removeCategoryBudget: (category: string) => void;
  dismissAlert: (alertId: string) => void;
  clearDismissedAlerts: () => void;
  setUserName: (name: string, silent?: boolean) => void;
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
  const [categoryBudgets, setCategoryBudgetsState] = useState<Record<string, number>>(() =>
    load('categoryBudgets', defaultCategoryBudgets())
  );
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>([]);
  const [userName, setUserNameState] = useState<string>(() => load('userName', 'Aarav Sharma'));
  const [darkMode, setDarkMode] = useState<boolean>(() => load('darkMode', true));
  const [toast, setToast] = useState<AppData['toast']>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => save('transactions', transactions), [transactions]);
  useEffect(() => save('goals', goals), [goals]);
  useEffect(() => save('budget', { monthlyLimit: budgetLimit }), [budgetLimit]);
  useEffect(() => save('categoryBudgets', categoryBudgets), [categoryBudgets]);
  useEffect(() => save('userName', userName), [userName]);
  useEffect(() => {
    save('darkMode', darkMode);
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const alerts = useMemo(
    () => computeBudgetAlerts(transactions, budgetLimit, categoryBudgets),
    [transactions, budgetLimit, categoryBudgets]
  );

  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ message, type });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3600);
  }, []);

  const addTransaction = useCallback(
    (t: Omit<Transaction, 'id'>) => {
      const nextTx: Transaction = { ...t, id: crypto.randomUUID() };
      const updated = [nextTx, ...transactions];
      setTransactions(updated);

      // Check budget limit notification thresholds immediately if this is a current-month expense
      const month = currentMonth();
      if (t.type === 'expense' && t.date.startsWith(month)) {
        const monthSpent = updated
          .filter((tx) => tx.type === 'expense' && tx.date.startsWith(month))
          .reduce((sum, tx) => sum + tx.amount, 0);
        const catLimit = categoryBudgets[t.category];
        const catSpent = updated
          .filter((tx) => tx.type === 'expense' && tx.date.startsWith(month) && tx.category === t.category)
          .reduce((sum, tx) => sum + tx.amount, 0);

        if (budgetLimit > 0 && monthSpent > budgetLimit) {
          showToast(
            `Saved — monthly budget exceeded by ${formatCurrency(monthSpent - budgetLimit)}`,
            'warning'
          );
          return;
        }
        if (catLimit && catSpent > catLimit) {
          showToast(
            `Saved — ${t.category} budget exceeded (${formatCurrency(catSpent)} / ${formatCurrency(catLimit)})`,
            'warning'
          );
          return;
        }
        if (budgetLimit > 0 && monthSpent >= budgetLimit * 0.8) {
          showToast(
            `Saved — ${Math.round((monthSpent / budgetLimit) * 100)}% of monthly budget used`,
            'warning'
          );
          return;
        }
      }

      showToast('Transaction added successfully');
    },
    [transactions, budgetLimit, categoryBudgets, showToast]
  );

  const updateTransaction = useCallback(
    (id: string, t: Omit<Transaction, 'id'>) => {
      setTransactions((prev) => prev.map((tx) => (tx.id === id ? { ...t, id } : tx)));
      showToast('Transaction updated successfully');
    },
    [showToast]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      setTransactions((prev) => prev.filter((tx) => tx.id !== id));
      showToast('Transaction deleted', 'success');
    },
    [showToast]
  );

  const addGoal = useCallback(
    (name: string, targetAmount: number) => {
      setGoals((prev) => [
        ...prev,
        { id: crypto.randomUUID(), name, targetAmount, savedAmount: 0, createdAt: new Date().toISOString() },
      ]);
      showToast('Savings goal created');
    },
    [showToast]
  );

  const addGoalContribution = useCallback(
    (goalId: string, amount: number) => {
      setGoals((prev) =>
        prev.map((g) => (g.id === goalId ? { ...g, savedAmount: Math.min(g.savedAmount + amount, g.targetAmount) } : g))
      );
      showToast('Contribution added to goal');
    },
    [showToast]
  );

  const updateGoalTarget = useCallback(
    (goalId: string, targetAmount: number) => {
      setGoals((prev) =>
        prev.map((g) =>
          g.id === goalId
            ? { ...g, targetAmount, savedAmount: Math.min(g.savedAmount, targetAmount) }
            : g
        )
      );
      showToast('Goal target updated');
    },
    [showToast]
  );

  const deleteGoal = useCallback(
    (goalId: string) => {
      setGoals((prev) => prev.filter((g) => g.id !== goalId));
      showToast('Goal deleted');
    },
    [showToast]
  );

  const setBudgetLimit = useCallback(
    (limit: number) => {
      setBudgetLimitState(limit);
      setDismissedAlertIds([]);
      showToast('Monthly budget updated');
    },
    [showToast]
  );

  const setCategoryBudget = useCallback(
    (category: string, limit: number) => {
      setCategoryBudgetsState((prev) => ({ ...prev, [category]: Math.round(limit) }));
      setDismissedAlertIds([]);
      showToast(`${category} budget set to ${formatCurrency(Math.round(limit))}`);
    },
    [showToast]
  );

  const removeCategoryBudget = useCallback(
    (category: string) => {
      setCategoryBudgetsState((prev) => {
        const next = { ...prev };
        delete next[category];
        return next;
      });
      showToast(`${category} category limit removed`);
    },
    [showToast]
  );

  const dismissAlert = useCallback((alertId: string) => {
    setDismissedAlertIds((prev) => (prev.includes(alertId) ? prev : [...prev, alertId]));
  }, []);

  const clearDismissedAlerts = useCallback(() => {
    setDismissedAlertIds([]);
  }, []);

  const setUserName = useCallback(
    (name: string, silent = false) => {
      setUserNameState(name);
      if (!silent) showToast('Profile updated');
    },
    [showToast]
  );

  const toggleDarkMode = useCallback(() => setDarkMode((d) => !d), []);

  const clearAllData = useCallback(() => {
    setTransactions(EMPTY_TRANSACTIONS);
    setGoals(EMPTY_GOALS);
    setBudgetLimitState(defaultBudgetConfig().monthlyLimit);
    setCategoryBudgetsState({});
    setDismissedAlertIds([]);
    showToast('All data has been cleared');
  }, [showToast]);

  const loadSampleData = useCallback(() => {
    setTransactions(makeSampleTransactions());
    setCategoryBudgetsState(defaultCategoryBudgets());
    markSeeded();
    showToast('Sample multi-month transactions loaded');
  }, [showToast]);

  const value = useMemo<AppData>(
    () => ({
      transactions,
      goals,
      budgetLimit,
      categoryBudgets,
      alerts,
      dismissedAlertIds,
      userName,
      darkMode,
      toast,
      showToast,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addGoal,
      addGoalContribution,
      updateGoalTarget,
      deleteGoal,
      setBudgetLimit,
      setCategoryBudget,
      removeCategoryBudget,
      dismissAlert,
      clearDismissedAlerts,
      setUserName,
      toggleDarkMode,
      clearAllData,
      loadSampleData,
    }),
    [
      transactions,
      goals,
      budgetLimit,
      categoryBudgets,
      alerts,
      dismissedAlertIds,
      userName,
      darkMode,
      toast,
      showToast,
      addTransaction,
      updateTransaction,
      deleteTransaction,
      addGoal,
      addGoalContribution,
      updateGoalTarget,
      deleteGoal,
      setBudgetLimit,
      setCategoryBudget,
      removeCategoryBudget,
      dismissAlert,
      clearDismissedAlerts,
      setUserName,
      toggleDarkMode,
      clearAllData,
      loadSampleData,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useApp(): AppData {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

// eslint-disable-next-line react-refresh/only-export-components
export { totalsFor };
export type { MonthTotals };
