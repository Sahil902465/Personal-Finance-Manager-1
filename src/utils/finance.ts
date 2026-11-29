import {
  currentMonth,
  formatCurrency,
  type BudgetAlert,
  type Transaction,
} from '@/types';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface MonthTotals {
  income: number;
  expense: number;
  balance: number;
  savings: number;
  savingsRate: number;
}

export function totalsFor(transactions: Transaction[]): MonthTotals {
  let income = 0;
  let expense = 0;
  for (const t of transactions) {
    if (t.type === 'income') income += t.amount;
    else expense += t.amount;
  }
  const balance = income - expense;
  const savingsRate = income > 0 ? Math.round((balance / income) * 100) : 0;
  return { income, expense, balance, savings: balance, savingsRate };
}

export function getPreviousMonthKey(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, (m || 1) - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function computeMonthlySeries(transactions: Transaction[], monthsCount = 6) {
  const now = new Date();
  const result: Array<{
    key: string;
    name: string;
    income: number;
    expenses: number;
    savings: number;
  }> = [];

  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const totals = totalsFor(transactions.filter((t) => t.date.startsWith(key)));
    result.push({
      key,
      name: monthsCount > 6 ? `${MONTHS_SHORT[d.getMonth()]} '${String(d.getFullYear()).slice(2)}` : MONTHS_SHORT[d.getMonth()],
      income: totals.income,
      expenses: totals.expense,
      savings: totals.savings,
    });
  }
  return result;
}

export function computeYearlyComparison(transactions: Transaction[]) {
  const currentYear = new Date().getFullYear();
  const previousYear = currentYear - 1;

  const monthly = MONTHS_SHORT.map((label, idx) => {
    const mStr = String(idx + 1).padStart(2, '0');
    const curKey = `${currentYear}-${mStr}`;
    const prevKey = `${previousYear}-${mStr}`;
    const curTotals = totalsFor(transactions.filter((t) => t.date.startsWith(curKey)));
    const prevTotals = totalsFor(transactions.filter((t) => t.date.startsWith(prevKey)));
    return {
      month: label,
      currentExpense: curTotals.expense,
      previousExpense: prevTotals.expense,
      currentIncome: curTotals.income,
      previousIncome: prevTotals.income,
    };
  });

  const curYearTotals = totalsFor(transactions.filter((t) => t.date.startsWith(`${currentYear}-`)));
  const prevYearTotals = totalsFor(transactions.filter((t) => t.date.startsWith(`${previousYear}-`)));

  return {
    currentYear,
    previousYear,
    monthly,
    curYearTotals,
    prevYearTotals,
  };
}

export function computeCategoryBreakdown(transactions: Transaction[], type: 'expense' | 'income' = 'expense') {
  const map = new Map<string, number>();
  let total = 0;
  for (const t of transactions) {
    if (t.type === type) {
      map.set(t.category, (map.get(t.category) ?? 0) + t.amount);
      total += t.amount;
    }
  }
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([name, value]) => ({
      name,
      value,
      percent: total > 0 ? Math.round((value / total) * 100) : 0,
    }));
}

export function computeBudgetAlerts(
  transactions: Transaction[],
  budgetLimit: number,
  categoryBudgets: Record<string, number>,
  month = currentMonth()
): BudgetAlert[] {
  const alerts: BudgetAlert[] = [];
  const monthExpenses = transactions.filter((t) => t.date.startsWith(month) && t.type === 'expense');
  const totalSpent = monthExpenses.reduce((sum, t) => sum + t.amount, 0);

  if (budgetLimit > 0) {
    const pct = Math.round((totalSpent / budgetLimit) * 100);
    if (totalSpent > budgetLimit) {
      alerts.push({
        id: `overall-exceeded-${month}`,
        scope: 'overall',
        severity: 'critical',
        title: 'Monthly budget exceeded',
        message: `You have spent ${formatCurrency(totalSpent)} against your ${formatCurrency(budgetLimit)} limit (${pct}%).`,
        percentUsed: pct,
        spent: totalSpent,
        limit: budgetLimit,
      });
    } else if (pct >= 80) {
      alerts.push({
        id: `overall-warning-${month}`,
        scope: 'overall',
        severity: 'warning',
        title: 'Approaching monthly budget',
        message: `${pct}% of your ${formatCurrency(budgetLimit)} budget is used (${formatCurrency(budgetLimit - totalSpent)} left).`,
        percentUsed: pct,
        spent: totalSpent,
        limit: budgetLimit,
      });
    }
  }

  const byCategory = new Map<string, number>();
  for (const t of monthExpenses) {
    byCategory.set(t.category, (byCategory.get(t.category) ?? 0) + t.amount);
  }

  for (const [cat, limit] of Object.entries(categoryBudgets)) {
    if (!limit || limit <= 0) continue;
    const spent = byCategory.get(cat) ?? 0;
    const pct = Math.round((spent / limit) * 100);
    if (spent > limit) {
      alerts.push({
        id: `cat-exceeded-${cat}-${month}`,
        scope: 'category',
        category: cat,
        severity: 'critical',
        title: `${cat} budget exceeded`,
        message: `${formatCurrency(spent)} spent of ${formatCurrency(limit)} limit (${pct}%).`,
        percentUsed: pct,
        spent,
        limit,
      });
    } else if (pct >= 80) {
      alerts.push({
        id: `cat-warning-${cat}-${month}`,
        scope: 'category',
        category: cat,
        severity: 'warning',
        title: `${cat} nearing limit`,
        message: `${pct}% used (${formatCurrency(limit - spent)} remaining this month).`,
        percentUsed: pct,
        spent,
        limit,
      });
    }
  }

  return alerts.sort((a, b) => (a.severity === b.severity ? b.percentUsed - a.percentUsed : a.severity === 'critical' ? -1 : 1));
}

export interface ExpenseForecastPoint {
  name: string;
  actual: number | null;
  forecast: number | null;
}

export interface ExpenseForecastResult {
  hasEnoughData: boolean;
  monthsAnalyzed: number;
  currentMonthSpent: number;
  projectedCurrentMonth: number;
  nextMonthForecast: number;
  threeMonthAverage: number;
  monthlyTrendDelta: number;
  dailyBurnRate: number;
  chartData: ExpenseForecastPoint[];
}

export function computeExpenseForecast(transactions: Transaction[]): ExpenseForecastResult {
  const now = new Date();
  const curKey = currentMonth();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dayOfMonth = Math.max(1, now.getDate());

  // Collect expenses per month across the last 6 months (excluding months with 0 spend when averaging)
  const history: Array<{ key: string; label: string; expense: number }> = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const exp = transactions
      .filter((t) => t.type === 'expense' && t.date.startsWith(key))
      .reduce((s, t) => s + t.amount, 0);
    history.push({ key, label: MONTHS_SHORT[d.getMonth()], expense: exp });
  }

  const currentMonthSpent = history[history.length - 1]?.expense ?? 0;
  const dailyBurnRate = currentMonthSpent / dayOfMonth;
  const projectedCurrentMonth = Math.round(dailyBurnRate * daysInMonth);

  // Completed prior months with non-zero expenses
  const completedActive = history.slice(0, -1).filter((h) => h.expense > 0);
  const allActive = history.filter((h) => h.expense > 0);
  const monthsAnalyzed = allActive.length;

  if (monthsAnalyzed === 0) {
    return {
      hasEnoughData: false,
      monthsAnalyzed: 0,
      currentMonthSpent: 0,
      projectedCurrentMonth: 0,
      nextMonthForecast: 0,
      threeMonthAverage: 0,
      monthlyTrendDelta: 0,
      dailyBurnRate: 0,
      chartData: [],
    };
  }

  // Build effective series using completed months + projected current month if current month has activity
  const effectiveValues = [
    ...completedActive.map((h) => h.expense),
    ...(currentMonthSpent > 0 ? [projectedCurrentMonth] : []),
  ];

  const recentThree = effectiveValues.slice(-3);
  const threeMonthAverage = Math.round(
    recentThree.reduce((s, v) => s + v, 0) / Math.max(1, recentThree.length)
  );

  // Weighted linear regression slope (dampened to avoid wild extrapolation)
  let slope = 0;
  if (effectiveValues.length >= 2) {
    const n = effectiveValues.length;
    const meanX = (n - 1) / 2;
    const meanY = effectiveValues.reduce((s, v) => s + v, 0) / n;
    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      num += (i - meanX) * (effectiveValues[i] - meanY);
      den += (i - meanX) * (i - meanX);
    }
    const rawSlope = den > 0 ? num / den : 0;
    // Clamp trend step to ±20% of 3-month average so projections stay realistic
    const maxStep = threeMonthAverage * 0.2;
    slope = Math.max(-maxStep, Math.min(maxStep, rawSlope * 0.65));
  }

  const next1 = Math.max(0, Math.round(threeMonthAverage + slope));
  const next2 = Math.max(0, Math.round(threeMonthAverage + slope * 1.5));
  const next3 = Math.max(0, Math.round(threeMonthAverage + slope * 2));

  const chartData: ExpenseForecastPoint[] = history.map((h) => ({
    name: h.key === curKey ? `${h.label} (Now)` : h.label,
    actual: h.expense,
    forecast: h.key === curKey ? projectedCurrentMonth : null,
  }));

  const futureForecasts = [next1, next2, next3];
  for (let i = 1; i <= 3; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    chartData.push({
      name: `${MONTHS_SHORT[d.getMonth()]} (Est)`,
      actual: null,
      forecast: futureForecasts[i - 1],
    });
  }

  return {
    hasEnoughData: monthsAnalyzed >= 2 || currentMonthSpent > 0,
    monthsAnalyzed,
    currentMonthSpent,
    projectedCurrentMonth,
    nextMonthForecast: next1,
    threeMonthAverage,
    monthlyTrendDelta: Math.round(slope),
    dailyBurnRate: Math.round(dailyBurnRate),
    chartData,
  };
}

export function exportTransactionsCsv(rows: Transaction[], filename = 'expensewise-transactions.csv'): void {
  const header = 'Title,Amount,Type,Category,Date,Payment Method,Description';
  const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = rows.map((t) =>
    [t.title, t.amount, t.type, t.category, t.date, t.paymentMethod, t.description ?? '']
      .map(escape)
      .join(',')
  );
  const blob = new Blob(['\uFEFF' + [header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
