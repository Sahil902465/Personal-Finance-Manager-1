import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CalendarRange, TrendingDown, TrendingUp } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import EmptyState from '@/components/EmptyState';
import ChartTooltip from '@/components/ChartTooltip';
import {
  CATEGORY_COLORS,
  formatCompactCurrency,
  formatCurrency,
  todayISO,
} from '@/types';
import {
  computeCategoryBreakdown,
  computeExpenseForecast,
  computeMonthlySeries,
  computeYearlyComparison,
  totalsFor,
} from '@/utils/finance';

function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

type Preset = 'week' | 'month' | 'year' | 'custom';
type CompareMode = 'monthly' | 'yearly';

export default function Analytics() {
  const { transactions, darkMode } = useApp();
  const [preset, setPreset] = useState<Preset>('month');
  const [compareMode, setCompareMode] = useState<CompareMode>('monthly');
  const [customStart, setCustomStart] = useState(isoDaysAgo(90));
  const [customEnd, setCustomEnd] = useState(todayISO());

  const range = useMemo(() => {
    if (preset === 'week') return { start: isoDaysAgo(7), end: todayISO(), label: 'Last 7 Days' };
    if (preset === 'month') return { start: isoDaysAgo(30), end: todayISO(), label: 'Last 30 Days' };
    if (preset === 'year') return { start: isoDaysAgo(365), end: todayISO(), label: 'Last 12 Months' };
    return { start: customStart, end: customEnd, label: 'Custom Range' };
  }, [preset, customStart, customEnd]);

  const inRange = useMemo(
    () => transactions.filter((t) => t.date >= range.start && t.date <= range.end),
    [transactions, range]
  );

  const totals = useMemo(() => totalsFor(inRange), [inRange]);

  const dailyData = useMemo(() => {
    const map = new Map<string, { income: number; expense: number }>();
    for (const t of inRange) {
      const bucket = preset === 'year' ? t.date.slice(0, 7) : t.date;
      const entry = map.get(bucket) ?? { income: 0, expense: 0 };
      if (t.type === 'income') entry.income += t.amount;
      else entry.expense += t.amount;
      map.set(bucket, entry);
    }
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([key, v]) => ({
        key,
        name:
          preset === 'year'
            ? new Date(key + '-01T00:00:00').toLocaleDateString('en-IN', { month: 'short', year: '2-digit' })
            : new Date(key + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        income: v.income,
        expenses: v.expense,
        net: v.income - v.expense,
      }));
  }, [inRange, preset]);

  const categoryData = useMemo(
    () => computeCategoryBreakdown(inRange, 'expense'),
    [inRange]
  );

  const twelveMonthSeries = useMemo(() => computeMonthlySeries(transactions, 12), [transactions]);
  const yearlyComparison = useMemo(() => computeYearlyComparison(transactions), [transactions]);
  const forecast = useMemo(() => computeExpenseForecast(transactions), [transactions]);

  const gridStroke = darkMode ? '#1F2233' : '#E5E7EB';
  const tickFill = darkMode ? '#7E85A3' : '#64748B';
  const card = 'rounded-xl border border-slate-200/80 bg-white p-5 dark:border-[#1E2133] dark:bg-[#11131D]';
  const inputClass =
    'rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-lav-500 dark:border-[#24283B] dark:bg-[#161826] dark:text-slate-100';

  if (transactions.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Analytics &amp; Forecast
        </h1>
        <EmptyState
          icon={CalendarRange}
          title="No transaction data to analyze"
          message="Add transactions or load sample multi-month data from Settings to view monthly comparisons, yearly trends, and historical expense forecasts."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header + Period Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Analytics &amp; Expense Forecast
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {range.label} · {range.start} to {range.end}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg bg-slate-100 p-0.5 dark:bg-[#161826]">
            {([
              ['week', 'Weekly'],
              ['month', 'Monthly'],
              ['year', 'Yearly'],
              ['custom', 'Custom'],
            ] as [Preset, string][]).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setPreset(key)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  preset === key
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#24283B] dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {preset === 'custom' && (
            <div className="flex items-center gap-1.5">
              <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className={inputClass} />
              <span className="text-xs text-slate-400">to</span>
              <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className={inputClass} />
            </div>
          )}
        </div>
      </div>

      {/* Period summary strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className={card}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Income ({range.label})</p>
          <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatCurrency(totals.income)}
          </p>
        </div>
        <div className={card}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Expenses ({range.label})</p>
          <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
            {formatCurrency(totals.expense)}
          </p>
        </div>
        <div className={card}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Net Cash Flow</p>
          <p
            className={`mt-1.5 font-mono text-xl font-bold tabular-nums ${
              totals.savings >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatCurrency(totals.savings)}
          </p>
        </div>
        <div className={card}>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Savings Rate</p>
          <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-lav-600 dark:text-lav-400">
            {totals.income > 0 ? `${totals.savingsRate}%` : '—'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
            {inRange.length} transactions
          </p>
        </div>
      </div>

      {/* Expense Forecasting Section */}
      <div className={card}>
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Historical Expense Forecast
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Projected spend from your actual daily burn rate and {forecast.monthsAnalyzed}-month weighted trend
            </p>
          </div>
          {forecast.hasEnoughData && (
            <div className="flex items-center gap-2 text-xs font-medium">
              {forecast.monthlyTrendDelta > 0 ? (
                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                  <TrendingUp size={14} /> Trending +{formatCurrency(forecast.monthlyTrendDelta)}/mo
                </span>
              ) : forecast.monthlyTrendDelta < 0 ? (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <TrendingDown size={14} /> Trending {formatCurrency(forecast.monthlyTrendDelta)}/mo
                </span>
              ) : (
                <span className="text-slate-500 dark:text-slate-400">Stable monthly trajectory</span>
              )}
            </div>
          )}
        </div>

        <div className="mb-5 grid grid-cols-2 gap-4 border-b border-slate-100 pb-5 lg:grid-cols-4 dark:border-[#1D2030]">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Current month spent</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
              {formatCurrency(forecast.currentMonthSpent)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Projected month-end</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-amber-600 dark:text-amber-400">
              {formatCurrency(forecast.projectedCurrentMonth)}
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              {formatCurrency(forecast.dailyBurnRate)}/day burn rate
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">3-month baseline avg</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-white">
              {formatCurrency(forecast.threeMonthAverage)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Next month estimate</p>
            <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-lav-600 dark:text-lav-400">
              {forecast.hasEnoughData ? formatCurrency(forecast.nextMonthForecast) : '—'}
            </p>
          </div>
        </div>

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={forecast.chartData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: tickFill, fontSize: 11 }} />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fill: tickFill, fontSize: 11 }}
                tickFormatter={(v: number) => formatCompactCurrency(v)}
                width={56}
              />
              <Tooltip content={<ChartTooltip />} />
              <Line
                type="monotone"
                dataKey="actual"
                name="Actual Expenses"
                stroke="#7c5cff"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: '#7c5cff' }}
                connectNulls={false}
              />
              <Line
                type="monotone"
                dataKey="forecast"
                name="Projected Expenses"
                stroke="#f59e0b"
                strokeWidth={2.5}
                strokeDasharray="6 4"
                dot={{ r: 3.5, fill: '#f59e0b' }}
                connectNulls={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3 flex items-center gap-5 text-xs text-slate-500 dark:text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-lav-600" /> Actual monthly spend
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm bg-amber-500" /> Forecasted spend (projected current + next 3 months)
          </span>
        </div>
      </div>

      {/* Monthly vs Yearly Comparisons */}
      <div className={card}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Monthly &amp; Yearly Comparison
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {compareMode === 'monthly'
                ? '12-month cash flow and net savings trajectory'
                : `${yearlyComparison.currentYear} vs ${yearlyComparison.previousYear} monthly expense comparison`}
            </p>
          </div>
          <div className="flex rounded-lg bg-slate-100 p-0.5 dark:bg-[#161826]">
            <button
              onClick={() => setCompareMode('monthly')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                compareMode === 'monthly'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-[#24283B] dark:text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              12-Month Trend
            </button>
            <button
              onClick={() => setCompareMode('yearly')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                compareMode === 'yearly'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-[#24283B] dark:text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Year-over-Year
            </button>
          </div>
        </div>

        {compareMode === 'yearly' && (
          <div className="mb-4 flex flex-wrap items-center gap-6 text-xs text-slate-500 dark:text-slate-400">
            <span>
              {yearlyComparison.currentYear} Total Expenses:{' '}
              <strong className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                {formatCurrency(yearlyComparison.curYearTotals.expense)}
              </strong>
            </span>
            <span>
              {yearlyComparison.previousYear} Total Expenses:{' '}
              <strong className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                {formatCurrency(yearlyComparison.prevYearTotals.expense)}
              </strong>
            </span>
            <span>
              {yearlyComparison.currentYear} Net Savings:{' '}
              <strong className="font-mono font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                {formatCurrency(yearlyComparison.curYearTotals.savings)}
              </strong>
            </span>
          </div>
        )}

        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            {compareMode === 'monthly' ? (
              <BarChart data={twelveMonthSeries} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: tickFill, fontSize: 11 }} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: tickFill, fontSize: 11 }}
                  tickFormatter={(v: number) => formatCompactCurrency(v)}
                  width={56}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: darkMode ? 'rgba(124,92,255,0.08)' : 'rgba(124,92,255,0.06)' }} />
                <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={20} />
                <Bar dataKey="expenses" name="Expenses" fill="#7c5cff" radius={[4, 4, 0, 0]} maxBarSize={20} />
              </BarChart>
            ) : (
              <BarChart data={yearlyComparison.monthly} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: tickFill, fontSize: 11 }} />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: tickFill, fontSize: 11 }}
                  tickFormatter={(v: number) => formatCompactCurrency(v)}
                  width={56}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: darkMode ? 'rgba(124,92,255,0.08)' : 'rgba(124,92,255,0.06)' }} />
                <Bar
                  dataKey="currentExpense"
                  name={`${yearlyComparison.currentYear} Expenses`}
                  fill="#7c5cff"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={20}
                />
                <Bar
                  dataKey="previousExpense"
                  name={`${yearlyComparison.previousYear} Expenses`}
                  fill="#64748b"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={20}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {/* Selected-Range Breakdown Charts */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <div className={card}>
          <h2 className="mb-4 font-display text-base font-semibold text-slate-900 dark:text-white">
            Cash Flow in {range.label}
          </h2>
          {dailyData.length === 0 ? (
            <p className="flex h-60 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
              No transactions in this range.
            </p>
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyData} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridStroke} />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: tickFill, fontSize: 11 }} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: tickFill, fontSize: 11 }}
                    tickFormatter={(v: number) => formatCompactCurrency(v)}
                    width={54}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="expenses" name="Expenses" fill="#7c5cff" radius={[4, 4, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className={card}>
          <h2 className="mb-4 font-display text-base font-semibold text-slate-900 dark:text-white">
            Category Spending ({range.label})
          </h2>
          {categoryData.length === 0 ? (
            <p className="flex h-60 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
              No expenses in this range.
            </p>
          ) : (
            <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={44}
                      outerRadius={78}
                      paddingAngle={2}
                      strokeWidth={0}
                    >
                      {categoryData.map((entry) => (
                        <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] ?? '#64748b'} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-2 text-xs">
                {categoryData.map((cat) => (
                  <li key={cat.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 truncate text-slate-700 dark:text-slate-300">
                      <span
                        className="h-2 w-2 shrink-0 rounded-sm"
                        style={{ backgroundColor: CATEGORY_COLORS[cat.name] ?? '#64748b' }}
                      />
                      <span className="truncate">{cat.name}</span>
                    </span>
                    <span className="shrink-0 font-mono tabular-nums text-slate-900 dark:text-slate-100">
                      {formatCurrency(cat.value)}{' '}
                      <span className="text-slate-400 dark:text-slate-500">({cat.percent}%)</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Period Breakdown Table */}
      <div className={card}>
        <h2 className="mb-4 font-display text-base font-semibold text-slate-900 dark:text-white">
          {preset === 'year' ? 'Monthly Breakdown' : 'Daily Breakdown'} ({range.label})
        </h2>
        {dailyData.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
            No transactions recorded in this timeframe.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 text-xs font-semibold text-slate-500 dark:border-[#1D2030] dark:text-slate-400">
                  <th className="py-2.5 pr-4">Period</th>
                  <th className="py-2.5 pr-4 text-right">Income</th>
                  <th className="py-2.5 pr-4 text-right">Expenses</th>
                  <th className="py-2.5 text-right">Net</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1D2030]">
                {dailyData.map((row) => (
                  <tr key={row.key}>
                    <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-slate-100">{row.name}</td>
                    <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                      {formatCurrency(row.income)}
                    </td>
                    <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-rose-600 dark:text-rose-400">
                      {formatCurrency(row.expenses)}
                    </td>
                    <td className="py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                      {formatCurrency(row.net)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
