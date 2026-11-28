import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { AlertTriangle, CheckCircle2, PiggyBank, TrendingUp } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { currentMonth, formatCurrency, monthName } from '@/types';

export default function Budget() {
  const { transactions, budgetLimit, setBudgetLimit, showToast } = useApp();
  const [input, setInput] = useState(String(budgetLimit));

  const month = currentMonth();
  const spent = useMemo(
    () =>
      transactions
        .filter((t) => t.date.startsWith(month) && t.type === 'expense')
        .reduce((s, t) => s + t.amount, 0),
    [transactions, month]
  );

  const remaining = budgetLimit - spent;
  const percent = budgetLimit > 0 ? Math.min((spent / budgetLimit) * 100, 100) : 0;
  const rawPercent = budgetLimit > 0 ? (spent / budgetLimit) * 100 : 0;
  const overBudget = rawPercent > 100;
  const nearLimit = rawPercent >= 80 && !overBudget;
  const lastMonth = new Date();
  lastMonth.setMonth(lastMonth.getMonth() - 1);
  const lastMonthKey = `${lastMonth.getFullYear()}-${String(lastMonth.getMonth() + 1).padStart(2, '0')}`;
  const lastMonthSpent = transactions
    .filter((t) => t.date.startsWith(lastMonthKey) && t.type === 'expense')
    .reduce((s, t) => s + t.amount, 0);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const value = Number(input);
    if (Number.isNaN(value) || value <= 0) {
      showToast('Budget must be a number greater than zero', 'error');
      return;
    }
    setBudgetLimit(Math.round(value));
  };

  const card = 'rounded-2xl bg-white p-6 shadow-card dark:bg-navy-900 dark:ring-1 dark:ring-navy-700/60';
  const barColor = overBudget ? 'bg-rose-500' : nearLimit ? 'bg-amber-500' : 'bg-emerald-500';

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Budget</h1>
        <p className="text-sm text-navy-400 dark:text-slate-400">
          Monthly spending limit for {monthName(month)}
        </p>
      </div>

      {/* status card */}
      <div className={`${card} text-center`}>
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-lav-100 text-lav-600 dark:bg-navy-800 dark:text-lav-300">
          <PiggyBank size={26} />
        </div>
        <p className="mt-3 text-sm text-navy-400 dark:text-slate-400">Spent this month</p>
        <p className="text-4xl font-bold tracking-tight">{formatCurrency(spent)}</p>
        <p className="mt-1 text-sm text-navy-400 dark:text-slate-400">
          of {formatCurrency(budgetLimit)} monthly limit
        </p>

        <div className="mx-auto mt-6 max-w-md">
          <div className="mb-1.5 flex justify-between text-xs font-medium">
            <span className="text-navy-400 dark:text-slate-400">
              {rawPercent >= 100 ? 'Limit exceeded' : `${Math.round(rawPercent)}% used`}
            </span>
            <span className={remaining >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
              {remaining >= 0
                ? `${formatCurrency(remaining)} remaining`
                : `${formatCurrency(Math.abs(remaining))} over budget`}
            </span>
          </div>
          <div className="h-4 overflow-hidden rounded-full bg-navy-100 dark:bg-navy-800">
            <div
              className={`h-full rounded-full transition-all duration-500 ${barColor}`}
              style={{ width: `${percent}%` }}
            />
          </div>
          {/* 80% marker */}
          <div className="relative mt-1 h-4">
            <div className="absolute left-[80%] h-4 w-0.5 -translate-x-1/2 rounded bg-navy-300 dark:bg-navy-600" />
          </div>
        </div>

        {(nearLimit || overBudget) && (
          <div
            className={`animate-fade-up mx-auto mt-4 flex max-w-md items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium ${
              overBudget
                ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:ring-rose-900'
                : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-900'
            }`}
          >
            {overBudget ? <AlertTriangle size={20} className="shrink-0" /> : <TrendingUp size={20} className="shrink-0" />}
            {overBudget
              ? `You have exceeded your monthly budget by ${formatCurrency(Math.abs(remaining))}. Consider reviewing your expenses.`
              : `You have used ${Math.round(rawPercent)}% of your budget this month. Only ${formatCurrency(remaining)} left.`}
          </div>
        )}
        {!nearLimit && !overBudget && rawPercent > 0 && (
          <div className="mx-auto mt-4 flex max-w-md items-center justify-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700 ring-1 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-900">
            <CheckCircle2 size={18} /> You are spending well within your budget. Keep it up!
          </div>
        )}
      </div>

      {/* set budget */}
      <div className={card}>
        <h3 className="text-base font-semibold">Set Monthly Spending Limit</h3>
        <p className="mt-1 text-sm text-navy-400 dark:text-slate-400">
          This limit resets each month and drives the dashboard budget card and warnings.
        </p>
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="number"
            min="1"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g. 20000"
            className="w-full rounded-xl border border-navy-200 bg-white px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-lav-500 focus:ring-2 focus:ring-lav-500/20 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-100"
          />
          <button
            type="submit"
            className="rounded-xl bg-lav-600 px-8 py-2.5 text-sm font-semibold text-white transition-all hover:bg-lav-700 hover:shadow-md"
          >
            Update Budget
          </button>
        </form>
        <p className="mt-3 text-xs text-navy-400 dark:text-slate-500">
          Last month you spent {formatCurrency(lastMonthSpent)}.
        </p>
      </div>
    </div>
  );
}
