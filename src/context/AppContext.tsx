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
  makeSampleTransactionInputs,
  save,
} from '@/storage';
import { computeBudgetAlerts, totalsFor, type MonthTotals } from '@/utils/finance';
import {
  rowToGoal,
  rowToTransaction,
  supabase,
  transactionToRow,
  type BudgetSettingsRow,
  type ProfileRow,
} from '@/lib/supabase';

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
  loading: boolean;
  toast: { message: string; type: ToastType } | null;
  showToast: (message: string, type?: ToastType) => void;
  addTransaction: (t: Omit<Transaction, 'id'>) => Promise<void>;
  updateTransaction: (id: string, t: Omit<Transaction, 'id'>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  addGoal: (name: string, targetAmount: number) => Promise<void>;
  addGoalContribution: (goalId: string, amount: number) => Promise<void>;
  updateGoalTarget: (goalId: string, targetAmount: number) => Promise<void>;
  deleteGoal: (goalId: string) => Promise<void>;
  setBudgetLimit: (limit: number) => Promise<void>;
  setCategoryBudget: (category: string, limit: number) => Promise<void>;
  removeCategoryBudget: (category: string) => Promise<void>;
  dismissAlert: (alertId: string) => void;
  clearDismissedAlerts: () => void;
  setUserName: (name: string, silent?: boolean) => Promise<void>;
  toggleDarkMode: () => Promise<void>;
  clearAllData: () => Promise<void>;
  loadSampleData: () => Promise<void>;
}

const AppContext = createContext<AppData | null>(null);

const EMPTY_TRANSACTIONS: Transaction[] = [];
const EMPTY_GOALS: SavingsGoal[] = [];

export function AppProvider({ children }: { children: ReactNode }) {
  const [transactions, setTransactions] = useState<Transaction[]>(EMPTY_TRANSACTIONS);
  const [goals, setGoals] = useState<SavingsGoal[]>(EMPTY_GOALS);
  const [budgetLimit, setBudgetLimitState] = useState<number>(() => defaultBudgetConfig().monthlyLimit);
  const [categoryBudgets, setCategoryBudgetsState] = useState<Record<string, number>>({});
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>(() => load('dismissedAlertIds', []));
  const [userName, setUserNameState] = useState<string>('');
  const [darkMode, setDarkMode] = useState<boolean>(() => load('darkMode', true));
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<AppData['toast']>(null);
  const toastTimerRef = useRef<number | null>(null);

  /* ---------- initial load from Supabase ---------- */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const user = sessionData.session?.user;
      if (!user) {
        setLoading(false);
        return;
      }

      const [
        { data: txRows },
        { data: goalRows },
        { data: budgetRow },
        { data: profileRow },
      ] = await Promise.all([
        supabase.from('transactions').select('*').order('date', { ascending: false }),
        supabase.from('savings_goals').select('*').order('created_at', { ascending: false }),
        supabase.from('budget_settings').select('*').maybeSingle(),
        supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
      ]);

      if (cancelled) return;

      if (txRows) setTransactions(txRows.map(rowToTransaction));
      if (goalRows) setGoals(goalRows.map(rowToGoal));

      const bRow = budgetRow as BudgetSettingsRow | null;
      if (bRow) {
        setBudgetLimitState(Number(bRow.monthly_limit));
        setCategoryBudgetsState(bRow.category_budgets ?? {});
      } else {
        // First-time user: seed default budget settings
        const defaults = defaultBudgetConfig();
        const defaultCats = defaultCategoryBudgets();
        setBudgetLimitState(defaults.monthlyLimit);
        setCategoryBudgetsState(defaultCats);
        await supabase.from('budget_settings').upsert({
          user_id: user.id,
          monthly_limit: defaults.monthlyLimit,
          category_budgets: defaultCats,
        });
      }

      const pRow = profileRow as ProfileRow | null;
      if (pRow) {
        setUserNameState(pRow.full_name || user.email?.split('@')[0] || 'User');
        setDarkMode(pRow.dark_mode);
      } else {
        setUserNameState(user.email?.split('@')[0] || 'User');
      }

      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  /* ---------- persist UI-only prefs locally ---------- */
  useEffect(() => {
    save('dismissedAlertIds', dismissedAlertIds);
  }, [dismissedAlertIds]);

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

  /* ---------- transactions ---------- */
  const addTransaction = useCallback(
    async (t: Omit<Transaction, 'id'>) => {
      const { data, error } = await supabase
        .from('transactions')
        .insert(transactionToRow(t))
        .select()
        .single();
      if (error) {
        showToast('Failed to save transaction', 'error');
        return;
      }
      const newTx = rowToTransaction(data as never);
      const updated = [newTx, ...transactions];
      setTransactions(updated);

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
          showToast(`Saved — monthly budget exceeded by ${formatCurrency(monthSpent - budgetLimit)}`, 'warning');
          return;
        }
        if (catLimit && catSpent > catLimit) {
          showToast(`Saved — ${t.category} budget exceeded (${formatCurrency(catSpent)} / ${formatCurrency(catLimit)})`, 'warning');
          return;
        }
        if (budgetLimit > 0 && monthSpent >= budgetLimit * 0.8) {
          showToast(`Saved — ${Math.round((monthSpent / budgetLimit) * 100)}% of monthly budget used`, 'warning');
          return;
        }
      }
      showToast('Transaction added successfully');
    },
    [transactions, budgetLimit, categoryBudgets, showToast]
  );

  const updateTransaction = useCallback(
    async (id: string, t: Omit<Transaction, 'id'>) => {
      const { error } = await supabase
        .from('transactions')
        .update(transactionToRow(t))
        .eq('id', id);
      if (error) {
        showToast('Failed to update transaction', 'error');
        return;
      }
      setTransactions((prev) => prev.map((tx) => (tx.id === id ? { ...t, id } : tx)));
      showToast('Transaction updated successfully');
    },
    [showToast]
  );

  const deleteTransaction = useCallback(
    async (id: string) => {
      const { error } = await supabase.from('transactions').delete().eq('id', id);
      if (error) {
        showToast('Failed to delete transaction', 'error');
        return;
      }
      setTransactions((prev) => prev.filter((tx) => tx.id !== id));
      showToast('Transaction deleted', 'success');
    },
    [showToast]
  );

  /* ---------- savings goals ---------- */
  const addGoal = useCallback(
    async (name: string, targetAmount: number) => {
      const { data, error } = await supabase
        .from('savings_goals')
        .insert({ name, target_amount: targetAmount, saved_amount: 0 })
        .select()
        .single();
      if (error) {
        showToast('Failed to create goal', 'error');
        return;
      }
      setGoals((prev) => [rowToGoal(data as never), ...prev]);
      showToast('Savings goal created');
    },
    [showToast]
  );

  const addGoalContribution = useCallback(
    async (goalId: string, amount: number) => {
      const goal = goals.find((g) => g.id === goalId);
      if (!goal) return;
      const newSaved = Math.min(goal.savedAmount + amount, goal.targetAmount);
      const { error } = await supabase
        .from('savings_goals')
        .update({ saved_amount: newSaved })
        .eq('id', goalId);
      if (error) {
        showToast('Failed to add contribution', 'error');
        return;
      }
      setGoals((prev) =>
        prev.map((g) => (g.id === goalId ? { ...g, savedAmount: newSaved } : g))
      );
      showToast('Contribution added to goal');
    },
    [goals, showToast]
  );

  const updateGoalTarget = useCallback(
    async (goalId: string, targetAmount: number) => {
      const goal = goals.find((g) => g.id === goalId);
      if (!goal) return;
      const newSaved = Math.min(goal.savedAmount, targetAmount);
      const { error } = await supabase
        .from('savings_goals')
        .update({ target_amount: targetAmount, saved_amount: newSaved })
        .eq('id', goalId);
      if (error) {
        showToast('Failed to update goal', 'error');
        return;
      }
      setGoals((prev) =>
        prev.map((g) => (g.id === goalId ? { ...g, targetAmount, savedAmount: newSaved } : g))
      );
      showToast('Goal target updated');
    },
    [goals, showToast]
  );

  const deleteGoal = useCallback(
    async (goalId: string) => {
      const { error } = await supabase.from('savings_goals').delete().eq('id', goalId);
      if (error) {
        showToast('Failed to delete goal', 'error');
        return;
      }
      setGoals((prev) => prev.filter((g) => g.id !== goalId));
      showToast('Goal deleted');
    },
    [showToast]
  );

  /* ---------- budgets ---------- */
  const persistBudget = useCallback(
    async (monthly: number, cats: Record<string, number>) => {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user?.id;
      if (!userId) return;
      const { error } = await supabase.from('budget_settings').upsert({
        user_id: userId,
        monthly_limit: monthly,
        category_budgets: cats,
        updated_at: new Date().toISOString(),
      });
      if (error) showToast('Failed to save budget', 'error');
    },
    [showToast]
  );

  const setBudgetLimit = useCallback(
    async (limit: number) => {
      setBudgetLimitState(limit);
      setDismissedAlertIds([]);
      await persistBudget(limit, categoryBudgets);
      showToast('Monthly budget updated');
    },
    [categoryBudgets, persistBudget, showToast]
  );

  const setCategoryBudget = useCallback(
    async (category: string, limit: number) => {
      const rounded = Math.round(limit);
      const nextCats = { ...categoryBudgets, [category]: rounded };
      setCategoryBudgetsState(nextCats);
      setDismissedAlertIds([]);
      await persistBudget(budgetLimit, nextCats);
      showToast(`${category} budget set to ${formatCurrency(rounded)}`);
    },
    [categoryBudgets, budgetLimit, persistBudget, showToast]
  );

  const removeCategoryBudget = useCallback(
    async (category: string) => {
      const nextCats = { ...categoryBudgets };
      delete nextCats[category];
      setCategoryBudgetsState(nextCats);
      await persistBudget(budgetLimit, nextCats);
      showToast(`${category} category limit removed`);
    },
    [categoryBudgets, budgetLimit, persistBudget, showToast]
  );

  /* ---------- alerts ---------- */
  const dismissAlert = useCallback((alertId: string) => {
    setDismissedAlertIds((prev) => (prev.includes(alertId) ? prev : [...prev, alertId]));
  }, []);

  const clearDismissedAlerts = useCallback(() => {
    setDismissedAlertIds([]);
  }, []);

  /* ---------- profile ---------- */
  const setUserName = useCallback(
    async (name: string, silent = false) => {
      setUserNameState(name);
      const { error } = await supabase.from('profiles').update({ full_name: name }).eq('id', (await supabase.auth.getUser()).data.user?.id ?? '');
      if (error) {
        showToast('Failed to update profile', 'error');
        return;
      }
      if (!silent) showToast('Profile updated');
    },
    [showToast]
  );

  const toggleDarkMode = useCallback(async () => {
    const next = !darkMode;
    setDarkMode(next);
    const { data: userData } = await supabase.auth.getUser();
    if (userData.user) {
      const { error } = await supabase.from('profiles').update({ dark_mode: next }).eq('id', userData.user.id);
      if (error) {
        // Non-critical: the local pref is already saved via useEffect
      }
    }
  }, [darkMode]);

  /* ---------- data management ---------- */
  const clearAllData = useCallback(async () => {
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user?.id;
    if (!userId) return;
    await Promise.all([
      supabase.from('transactions').delete().eq('user_id', userId),
      supabase.from('savings_goals').delete().eq('user_id', userId),
    ]);
    const defaults = defaultBudgetConfig();
    const defaultCats = defaultCategoryBudgets();
    setTransactions(EMPTY_TRANSACTIONS);
    setGoals(EMPTY_GOALS);
    setBudgetLimitState(defaults.monthlyLimit);
    setCategoryBudgetsState(defaultCats);
    setDismissedAlertIds([]);
    await persistBudget(defaults.monthlyLimit, defaultCats);
    showToast('All data has been cleared');
  }, [persistBudget, showToast]);

  const loadSampleData = useCallback(async () => {
    const inputs = makeSampleTransactionInputs();
    const { data, error } = await supabase
      .from('transactions')
      .insert(inputs.map(transactionToRow))
      .select();
    if (error) {
      showToast('Failed to load sample data', 'error');
      return;
    }
    if (data) setTransactions((prev) => [...data.map(rowToTransaction as never), ...prev]);

    const defaultCats = defaultCategoryBudgets();
    setCategoryBudgetsState(defaultCats);
    await persistBudget(defaultBudgetConfig().monthlyLimit, defaultCats);
    showToast('Sample multi-month transactions loaded');
  }, [persistBudget, showToast]);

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
      loading,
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
      loading,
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
// eslint-disable-next-line react-refresh/only-export-components
export type { MonthTotals };
