import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  PiggyBank,
  Plus,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  CATEGORY_COLORS,
  EXPENSE_CATEGORIES,
  currentMonth,
  formatCurrency,
  monthName,
} from '@/types';
import { computeExpenseForecast, getPreviousMonthKey } from '@/utils/finance';

export default function Budget() {
  const {
    transactions,
    budgetLimit,
    setBudgetLimit,
    categoryBudgets,
    setCategoryBudget,
    removeCategoryBudget,
    showToast,
  } = useApp();
  const [input, setInput] = useState(String(budgetLimit));
  const [catName, setCatName] = useState(EXPENSE_CATEGORIES[0]);
  const [catLimit, setCatLimit] = useState('');

  useEffect(() => {
    setInput(String(budgetLimit));
  }, [budgetLimit]);

  const month = currentMonth();
  const prevMonthKey = getPreviousMonthKey(month);

  const monthExpenses = useMemo(
    () => transactions.filter((t) => t.date.startsWith(month) && t.type === 'expense'),
    [transactions, month]
  );

  const spent = useMemo(
    () => monthExpenses.reduce((s, t) => s + t.amount, 0),
    [monthExpenses]
  );

  const lastMonthSpent = useMemo(
    () =>
      transactions
        .filter((t) => t.date.startsWith(prevMonthKey) && t.type === 'expense')
        .reduce((s, t) => s + t.amount, 0),
    [transactions, prevMonthKey]
  );

  const spentByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const t of monthExpenses) {
      map[t.category] = (map[t.category] ?? 0) + t.amount;
    }
    return map;
  }, [monthExpenses]);

  const forecast = useMemo(() => computeExpenseForecast(transactions), [transactions]);

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = Math.max(1, daysInMonth - now.getDate() + 1);
  const remaining = budgetLimit - spent;
  const safeDailyAllowance = remaining > 0 ? Math.floor(remaining / daysLeft) : 0;

  const rawPercent = budgetLimit > 0 ? (spent / budgetLimit) * 100 : 0;
  const percent = Math.min(rawPercent, 100);
  const overBudget = rawPercent > 100;
  const nearLimit = rawPercent >= 80 && !overBudget;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const value = Number(input);
    if (Number.isNaN(value) || value <= 0) {
      showToast('Budget must be a number greater than zero', 'error');
      return;
    }
    setBudgetLimit(Math.round(value));
  };

  const handleCategoryBudgetSubmit = (e: FormEvent) => {
    e.preventDefault();
    const value = Number(catLimit);
    if (Number.isNaN(value) || value <= 0) {
      showToast('Category limit must be greater than zero', 'error');
      return;
    }
    setCategoryBudget(catName, value);
    setCatLimit('');
  };

  const card = 'rounded-xl border border-slate-200/80 bg-white p-6 dark:border-[#1E2133] dark:bg-[#11131D]';
  const inputClass =
    'rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-lav-500 focus:ring-2 focus:ring-lav-500/20 dark:border-[#24283B] dark:bg-[#161826] dark:text-slate-100';
  const barColor = overBudget ? 'bg-rose-500' : nearLimit ? 'bg-amber-500' : 'bg-lav-600';

  const configuredCategories = Object.entries(categoryBudgets).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Budget Management
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Monthly spending limits and category alerts for {monthName(month)}
        </p>
      </div>

      {/* Top row: Overall status + Edit monthly limit */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className={`${card} lg:col-span-2`}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Spent in {monthName(month)}
              </p>
              <div className="mt-1.5 flex items-baseline gap-2.5">
                <span className="font-mono text-3xl font-bold tracking-tight text-slate-900 tabular-nums dark:text-white">
                  {formatCurrency(spent)}
                </span>
                <span className="font-mono text-sm text-slate-500 tabular-nums dark:text-slate-400">
                  / {formatCurrency(budgetLimit)}
                </span>
              </div>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-lav-600/12 text-lav-600 dark:bg-lav-500/15 dark:text-lav-400">
              <PiggyBank size={20} />
            </div>
          </div>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between text-xs font-medium">
              <span className="text-slate-500 dark:text-slate-400">
                {overBudget ? 'Limit exceeded' : `${Math.round(rawPercent)}% utilized`}
              </span>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  remaining >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {remaining >= 0
                  ? `${formatCurrency(remaining)} remaining`
                  : `${formatCurrency(Math.abs(remaining))} over limit`}
              </span>
            </div>
            <div className="relative h-3 overflow-hidden rounded-full bg-slate-100 dark:bg-[#1B1E2E]">
              <div
                className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                style={{ width: `${percent}%` }}
              />
              <div
                className="pointer-events-none absolute inset-y-0 left-[80%] w-0.5 bg-slate-400/60 dark:bg-slate-500/70"
                title="80% alert threshold"
              />
            </div>
            <div className="mt-1.5 flex justify-between text-[11px] text-slate-400 dark:text-slate-500">
              <span>0%</span>
              <span>80% warning threshold</span>
              <span>100%</span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3 dark:border-[#1D2030]">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Safe daily allowance</p>
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-white">
                {formatCurrency(safeDailyAllowance)}/day
              </p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">{daysLeft} days left in month</p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Projected month-end</p>
              <p
                className={`mt-1 font-mono text-base font-semibold tabular-nums ${
                  forecast.projectedCurrentMonth > budgetLimit
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-slate-900 dark:text-white'
                }`}
              >
                {formatCurrency(forecast.projectedCurrentMonth)}
              </p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                At {formatCurrency(forecast.dailyBurnRate)}/day pace
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Last month total</p>
              <p className="mt-1 font-mono text-base font-semibold tabular-nums text-slate-900 dark:text-white">
                {formatCurrency(lastMonthSpent)}
              </p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">Previous month actual</p>
            </div>
          </div>

          {/* Explicit text status feedback */}
          <div className="mt-5">
            {overBudget ? (
              <div className="flex items-start gap-2.5 rounded-lg border border-rose-500/30 bg-rose-500/8 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300">
                <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                <span>
                  Exceeded: You have spent {formatCurrency(Math.abs(remaining))} above your monthly limit. Review top categories below or ask the AI Advisor for cost-cutting ideas.
                </span>
              </div>
            ) : nearLimit ? (
              <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/30 bg-amber-500/8 px-4 py-3 text-xs font-medium text-amber-800 dark:text-amber-300">
                <TrendingUp size={16} className="mt-0.5 shrink-0" />
                <span>
                  Approaching limit: You have used {Math.round(rawPercent)}% of your monthly budget with {formatCurrency(remaining)} remaining.
                </span>
              </div>
            ) : (
              <div className="flex items-start gap-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/8 px-4 py-3 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
                <span>
                  On track: Spending is well within your monthly limit. Automatic alerts trigger at 80% and 100%.
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Configure overall monthly budget */}
        <div className={card}>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Monthly Spending Cap
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Updates your dashboard budget bar and notification triggers.
          </p>
          <form onSubmit={handleSubmit} className="mt-5 space-y-3">
            <div>
              <label htmlFor="overall-budget" className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Monthly Limit (₹)
              </label>
              <input
                id="overall-budget"
                type="number"
                min="1"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="e.g. 25000"
                className={`${inputClass} w-full font-mono tabular-nums`}
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-lg bg-lav-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-lav-700"
            >
              Save Monthly Limit
            </button>
          </form>

          <div className="mt-6 border-t border-slate-100 pt-5 dark:border-[#1D2030]">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              Add Category Limit
            </h3>
            <form onSubmit={handleCategoryBudgetSubmit} className="mt-3 space-y-2.5">
              <select
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                className={`${inputClass} w-full`}
                aria-label="Category"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="1"
                  value={catLimit}
                  onChange={(e) => setCatLimit(e.target.value)}
                  placeholder="Limit (₹)"
                  className={`${inputClass} w-full font-mono tabular-nums`}
                />
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-lav-600/20 dark:text-lav-300 dark:hover:bg-lav-600/30 whitespace-nowrap"
                >
                  <Plus size={14} /> Set
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Category Budgets Grid */}
      <div className={card}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Category Budgets
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Individual spending caps with live alerts at 80% and 100%
            </p>
          </div>
        </div>

        {configuredCategories.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No category limits configured yet. Add one on the right to track individual spending categories.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-x-8 gap-y-5 md:grid-cols-2">
            {configuredCategories.map(([category, limit]) => {
              const catSpent = spentByCategory[category] ?? 0;
              const catPct = limit > 0 ? Math.round((catSpent / limit) * 100) : 0;
              const isOver = catSpent > limit;
              const isNear = catPct >= 80 && !isOver;
              const statusText = isOver ? 'Exceeded' : isNear ? 'Approaching limit' : 'On track';
              const statusColor = isOver
                ? 'text-rose-600 dark:text-rose-400'
                : isNear
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400';

              return (
                <div
                  key={category}
                  className="border-b border-slate-100 pb-4 last:border-b-0 dark:border-[#1D2030]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      <span
                        className="h-2.5 w-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: CATEGORY_COLORS[category] ?? '#7c5cff' }}
                      />
                      <span>{category}</span>
                      <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                      <span className={`text-xs font-medium ${statusColor}`}>{statusText}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                        <strong className="font-semibold text-slate-900 dark:text-white">
                          {formatCurrency(catSpent)}
                        </strong>{' '}
                        / {formatCurrency(limit)}
                      </span>
                      <button
                        onClick={() => removeCategoryBudget(category)}
                        className="rounded p-1 text-slate-400 transition-colors hover:bg-rose-500/12 hover:text-rose-600 dark:hover:text-rose-400"
                        aria-label={`Remove ${category} budget`}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-[#1B1E2E]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isOver ? 'bg-rose-500' : isNear ? 'bg-amber-500' : 'bg-lav-600'
                      }`}
                      style={{ width: `${Math.min(catPct, 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
