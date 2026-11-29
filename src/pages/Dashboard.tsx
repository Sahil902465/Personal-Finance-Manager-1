import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bot,
  PiggyBank,
  Plus,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart as RePieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '@/context/AppContext';
import StatCard from '@/components/StatCard';
import EmptyState from '@/components/EmptyState';
import ChartTooltip from '@/components/ChartTooltip';
import {
  CATEGORY_COLORS,
  currentMonth,
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  monthName,
} from '@/types';
import {
  computeCategoryBreakdown,
  computeExpenseForecast,
  computeMonthlySeries,
  getPreviousMonthKey,
  totalsFor,
} from '@/utils/finance';

export default function Dashboard({ setPage }: { setPage: (p: string) => void }) {
  const { transactions, budgetLimit, alerts, dismissedAlertIds, userName, loadSampleData, darkMode } = useApp();
  const [chartMonths, setChartMonths] = useState<6 | 12>(6);
  const [chartType, setChartType] = useState<'bar' | 'area'>('bar');

  const month = currentMonth();
  const prevMonth = getPreviousMonthKey(month);

  const stats = useMemo(() => {
    const monthTx = transactions.filter((t) => t.date.startsWith(month));
    const prevMonthTx = transactions.filter((t) => t.date.startsWith(prevMonth));
    const all = totalsFor(transactions);
    const cur = totalsFor(monthTx);
    const prev = totalsFor(prevMonthTx);

    const pctDelta = (currentVal: number, prevVal: number): { label: string; tone: 'positive' | 'negative' | 'neutral' } | undefined => {
      if (prevVal <= 0) return undefined;
      const pct = Math.round(((currentVal - prevVal) / prevVal) * 100);
      if (pct === 0) return { label: '0% vs last mo', tone: 'neutral' };
      return {
        label: `${pct > 0 ? '+' : ''}${pct}% vs last mo`,
        tone: pct > 0 ? 'positive' : 'negative',
      };
    };

    const expenseDelta = pctDelta(cur.expense, prev.expense);
    const expenseTrend = expenseDelta
      ? {
          label: expenseDelta.label,
          tone:
            expenseDelta.tone === 'positive'
              ? ('negative' as const)
              : expenseDelta.tone === 'negative'
                ? ('positive' as const)
                : ('neutral' as const),
        }
      : undefined;

    return {
      all,
      cur,
      prev,
      monthTx,
      incomeTrend: pctDelta(cur.income, prev.income),
      expenseTrend,
    };
  }, [transactions, month, prevMonth]);

  const monthlySeries = useMemo(
    () => computeMonthlySeries(transactions, chartMonths),
    [transactions, chartMonths]
  );

  const categoryData = useMemo(
    () => computeCategoryBreakdown(stats.monthTx, 'expense'),
    [stats.monthTx]
  );

  const forecast = useMemo(() => computeExpenseForecast(transactions), [transactions]);

  const recent = useMemo(
    () => [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6),
    [transactions]
  );

  const activeAlerts = alerts.filter((a) => !dismissedAlertIds.includes(a.id));
  const spentThisMonth = stats.cur.expense;
  const budgetRemaining = budgetLimit - spentThisMonth;
  const budgetPct = budgetLimit > 0 ? Math.round((spentThisMonth / budgetLimit) * 100) : 0;

  const gridStroke = darkMode ? '#1F2233' : '#E5E7EB';
  const tickFill = darkMode ? '#7E85A3' : '#64748B';
  const card = 'rounded-xl border border-slate-200/80 bg-white p-5 dark:border-[#1E2133] dark:bg-[#11131D]';

  if (transactions.length === 0) {
    return (
      <EmptyState
        icon={Wallet}
        title={`Welcome to ExpenseWise, ${userName.split(' ')[0]}`}
        message="Record your first income or expense to unlock cash-flow analytics, budget progress, expense forecasting, and Gemini AI insights — or load sample multi-month data."
        action={{ label: 'Load sample data', onClick: loadSampleData }}
      >
        <button
          onClick={() => setPage('add')}
          className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-[#272B40] dark:text-slate-200 dark:hover:bg-[#181A28]"
        >
          Add first transaction
        </button>
      </EmptyState>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Financial Overview
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {monthName(month)} · {stats.monthTx.length} transactions this month
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setPage('assistant')}
            className="inline-flex items-center gap-2 rounded-lg border border-lav-500/30 bg-lav-500/10 px-4 py-2 text-xs font-semibold text-lav-700 transition-colors hover:bg-lav-500/15 dark:text-lav-300 whitespace-nowrap"
          >
            <Bot size={15} /> Ask AI Advisor
          </button>
          <button
            onClick={() => setPage('add')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-lav-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-lav-700 whitespace-nowrap"
          >
            <Plus size={15} /> New Entry
          </button>
        </div>
      </div>

      {/* Budget Alert Banner (only shown if active alerts exist) */}
      {activeAlerts.length > 0 && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            activeAlerts[0].severity === 'critical'
              ? 'border-rose-500/30 bg-rose-500/8 text-rose-700 dark:text-rose-300'
              : 'border-amber-500/30 bg-amber-500/8 text-amber-800 dark:text-amber-300'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle size={17} className="shrink-0" />
            <p className="truncate font-medium">
              <span className="font-semibold">{activeAlerts[0].title}:</span> {activeAlerts[0].message}
              {activeAlerts.length > 1 && ` (+${activeAlerts.length - 1} more)`}
            </p>
          </div>
          <button
            onClick={() => setPage('budget')}
            className="inline-flex items-center gap-1 text-xs font-semibold underline-offset-2 hover:underline whitespace-nowrap shrink-0"
          >
            Review budgets <ArrowRight size={13} />
          </button>
        </div>
      )}

      {/* Primary 4-column KPI strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Net Balance"
          value={formatCurrency(stats.all.balance)}
          icon={<Wallet size={18} />}
          accent="bg-lav-600/12 text-lav-600 dark:bg-lav-500/15 dark:text-lav-400"
          sub={`All-time across ${transactions.length} entries`}
        />
        <StatCard
          title="Monthly Income"
          value={formatCurrency(stats.cur.income)}
          icon={<ArrowUpRight size={18} />}
          accent="bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
          sub={`All-time: ${formatCompactCurrency(stats.all.income)}`}
          trend={stats.incomeTrend}
        />
        <StatCard
          title="Monthly Expenses"
          value={formatCurrency(stats.cur.expense)}
          icon={<ArrowDownRight size={18} />}
          accent="bg-rose-500/12 text-rose-600 dark:text-rose-400"
          sub={`Budget: ${budgetPct}% of ${formatCompactCurrency(budgetLimit)}`}
          trend={stats.expenseTrend}
        />
        <StatCard
          title="Monthly Savings"
          value={formatCurrency(stats.cur.savings)}
          icon={<PiggyBank size={18} />}
          accent="bg-sky-500/12 text-sky-600 dark:text-sky-400"
          sub={
            stats.cur.income > 0
              ? `${stats.cur.savingsRate}% savings rate this month`
              : 'Income minus expenses'
          }
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Cash Flow Chart */}
        <div className={`${card} xl:col-span-2`}>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Income vs Expenses
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cash flow across the last {chartMonths} months
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex rounded-lg bg-slate-100 p-0.5 dark:bg-[#171926]">
                {([6, 12] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setChartMonths(m)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                      chartMonths === m
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-[#24283B] dark:text-white'
                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    {m}M
                  </button>
                ))}
              </div>
              <div className="flex rounded-lg bg-slate-100 p-0.5 dark:bg-[#171926]">
                {([
                  ['bar', 'Bars'],
                  ['area', 'Area'],
                ] as const).map(([mode, label]) => (
                  <button
                    key={mode}
                    onClick={() => setChartType(mode)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                      chartType === mode
                        ? 'bg-white text-slate-900 shadow-sm dark:bg-[#24283B] dark:text-white'
                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'bar' ? (
                <BarChart data={monthlySeries} barGap={6}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: tickFill, fontSize: 12 }} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: tickFill, fontSize: 11 }}
                    tickFormatter={(v: number) => formatCompactCurrency(v)}
                    width={56}
                  />
                  <Tooltip content={<ChartTooltip />} cursor={{ fill: darkMode ? 'rgba(124,92,255,0.08)' : 'rgba(124,92,255,0.06)' }} />
                  <Bar dataKey="income" name="Income" fill="#10b981" radius={[5, 5, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="expenses" name="Expenses" fill="#7c5cff" radius={[5, 5, 0, 0]} maxBarSize={28} />
                </BarChart>
              ) : (
                <AreaChart data={monthlySeries}>
                  <defs>
                    <linearGradient id="dashIncomeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="dashExpenseGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#7c5cff" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#7c5cff" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: tickFill, fontSize: 12 }} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: tickFill, fontSize: 11 }}
                    tickFormatter={(v: number) => formatCompactCurrency(v)}
                    width={56}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Area type="monotone" dataKey="income" name="Income" stroke="#10b981" strokeWidth={2} fill="url(#dashIncomeGrad)" />
                  <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#7c5cff" strokeWidth={2} fill="url(#dashExpenseGrad)" />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex items-center gap-5 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-emerald-500" /> Income
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-sm bg-lav-600" /> Expenses
            </span>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className={card}>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Category Breakdown
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">This month&apos;s expenses</p>
            </div>
          </div>

          {categoryData.length === 0 ? (
            <p className="flex h-64 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
              No expenses logged this month yet.
            </p>
          ) : (
            <div>
              <div className="h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <RePieChart>
                    <Pie
                      data={categoryData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={2}
                      strokeWidth={0}
                    >
                      {categoryData.map((entry) => (
                        <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] ?? '#64748b'} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </RePieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-3 space-y-2 border-t border-slate-100 pt-3 dark:border-[#1D2030]">
                {categoryData.slice(0, 5).map((item) => (
                  <li key={item.name} className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex min-w-0 items-center gap-2 text-slate-700 dark:text-slate-300">
                      <span
                        className="h-2 w-2 shrink-0 rounded-sm"
                        style={{ backgroundColor: CATEGORY_COLORS[item.name] ?? '#64748b' }}
                      />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2.5 font-mono tabular-nums">
                      <span className="text-slate-400 dark:text-slate-500">{item.percent}%</span>
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {formatCurrency(item.value)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Bottom row: Recent Transactions + Budget & Forecast summary */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className={`${card} xl:col-span-2`}>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Recent Transactions
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Latest recorded ledger activity</p>
            </div>
            <button
              onClick={() => setPage('transactions')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-lav-600 transition-colors hover:text-lav-700 dark:text-lav-400 dark:hover:text-lav-300 whitespace-nowrap"
            >
              View ledger <ArrowRight size={14} />
            </button>
          </div>

          <ul className="divide-y divide-slate-100 dark:divide-[#1D2030]">
            {recent.map((t) => (
              <li
                key={t.id}
                className="flex items-center justify-between gap-3 py-3 transition-colors"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      t.type === 'income'
                        ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                        : 'bg-slate-100 text-slate-600 dark:bg-[#191C2B] dark:text-slate-300'
                    }`}
                  >
                    {t.type === 'income' ? <ArrowUpRight size={16} /> : <ArrowDownRight size={16} />}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">{t.title}</p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {t.category} · {t.paymentMethod} · {formatDate(t.date)}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 font-mono text-sm font-semibold tabular-nums ${
                    t.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {t.type === 'income' ? '+' : '−'}
                  {formatCurrency(t.amount)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Budget & Forecast card */}
        <div className={`${card} flex flex-col justify-between gap-5`}>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Budget &amp; Forecast
              </h2>
              <button
                onClick={() => setPage('budget')}
                className="text-xs font-semibold text-lav-600 hover:text-lav-700 dark:text-lav-400"
              >
                Edit limit
              </button>
            </div>

            <div>
              <div className="flex items-baseline justify-between text-xs">
                <span className="text-slate-500 dark:text-slate-400">Monthly budget usage</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                  {budgetPct}%
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-[#1B1E2E]">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    spentThisMonth > budgetLimit
                      ? 'bg-rose-500'
                      : budgetPct >= 80
                        ? 'bg-amber-500'
                        : 'bg-lav-600'
                  }`}
                  style={{ width: `${Math.min(budgetPct, 100)}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono tabular-nums">{formatCurrency(spentThisMonth)} spent</span>
                <span
                  className={`font-mono font-medium tabular-nums ${
                    budgetRemaining < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {budgetRemaining >= 0
                    ? `${formatCurrency(budgetRemaining)} left`
                    : `${formatCurrency(Math.abs(budgetRemaining))} over`}
                </span>
              </div>
            </div>

            <dl className="space-y-2.5 border-t border-slate-100 pt-4 text-xs dark:border-[#1D2030]">
              <div className="flex items-center justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Daily burn rate</dt>
                <dd className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                  {formatCurrency(forecast.dailyBurnRate)}/day
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Projected month-end</dt>
                <dd
                  className={`font-mono font-semibold tabular-nums ${
                    forecast.projectedCurrentMonth > budgetLimit
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {formatCurrency(forecast.projectedCurrentMonth)}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Next month forecast</dt>
                <dd className="font-mono font-semibold tabular-nums text-lav-600 dark:text-lav-400">
                  {forecast.hasEnoughData ? formatCurrency(forecast.nextMonthForecast) : 'Needs more history'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              onClick={() => setPage('analytics')}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-[#24283B] dark:text-slate-200 dark:hover:bg-[#181A28] whitespace-nowrap"
            >
              <TrendingUp size={14} /> Forecast
            </button>
            <button
              onClick={() => setPage('assistant')}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-lav-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-lav-700 whitespace-nowrap"
            >
              <Bot size={14} /> AI Summary
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
