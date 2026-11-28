import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CalendarRange } from 'lucide-react';
import { useApp, totalsFor } from '@/context/AppContext';
import EmptyState from '@/components/EmptyState';
import { CATEGORY_COLORS, formatCurrency, todayISO } from '@/types';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

type Preset = 'week' | 'month' | 'custom';

export default function Analytics() {
  const { transactions } = useApp();
  const [preset, setPreset] = useState<Preset>('week');
  const [customStart, setCustomStart] = useState(isoDaysAgo(30));
  const [customEnd, setCustomEnd] = useState(todayISO());

  const range = useMemo(() => {
    if (preset === 'week') return { start: isoDaysAgo(7), end: todayISO(), label: 'This Week' };
    if (preset === 'month') return { start: isoDaysAgo(30), end: todayISO(), label: 'This Month' };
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
      const entry = map.get(t.date) ?? { income: 0, expense: 0 };
      if (t.type === 'income') entry.income += t.amount;
      else entry.expense += t.amount;
      map.set(t.date, entry);
    }
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([date, v]) => ({
        name: new Date(date + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        income: v.income,
        expenses: v.expense,
        net: v.income - v.expense,
      }));
  }, [inRange]);

  const categoryData = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of inRange) {
      if (t.type === 'expense') map.set(t.category, (map.get(t.category) ?? 0) + t.amount);
    }
    return [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name, value]) => ({ name, value }));
  }, [inRange]);

  // savings trend: last 6 months net savings
  const savingsTrend = useMemo(() => {
    const now = new Date();
    const out: { name: string; savings: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const totalsM = totalsFor(transactions.filter((t) => t.date.startsWith(key)));
      out.push({ name: MONTHS_SHORT[d.getMonth()], savings: totalsM.savings });
    }
    return out;
  }, [transactions]);

  const card = 'rounded-2xl bg-white p-5 shadow-card dark:bg-navy-900 dark:ring-1 dark:ring-navy-700/60';

  if (transactions.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">Reports & Analytics</h1>
        <EmptyState
          icon={CalendarRange}
          title="No data to analyze yet"
          message="Reports are generated from your transactions. Add some transactions first, or load sample data from Settings."
        />
      </div>
    );
  }

  const inputClass =
    'rounded-xl border border-navy-200 bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-lav-500 focus:ring-2 focus:ring-lav-500/20 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-100';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Reports & Analytics</h1>
          <p className="text-sm text-navy-400 dark:text-slate-400">
            {range.label}: {range.start} to {range.end}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-navy-100 p-1 dark:bg-navy-800">
            {([['week', 'Weekly'], ['month', 'Monthly'], ['custom', 'Custom']] as [Preset, string][]).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setPreset(key)}
                className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition-all ${
                  preset === key
                    ? 'bg-white text-navy-900 shadow dark:bg-navy-600 dark:text-white'
                    : 'text-navy-500 hover:text-navy-800 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {preset === 'custom' && (
            <div className="flex items-center gap-2">
              <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className={inputClass} />
              <span className="text-sm text-navy-400">to</span>
              <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className={inputClass} />
            </div>
          )}
        </div>
      </div>

      {/* summary strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className={card}>
          <p className="text-xs font-medium text-navy-400 dark:text-slate-400">Income in range</p>
          <p className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">{formatCurrency(totals.income)}</p>
        </div>
        <div className={card}>
          <p className="text-xs font-medium text-navy-400 dark:text-slate-400">Expenses in range</p>
          <p className="mt-1 text-xl font-bold text-rose-600 dark:text-rose-400">{formatCurrency(totals.expense)}</p>
        </div>
        <div className={card}>
          <p className="text-xs font-medium text-navy-400 dark:text-slate-400">Net savings</p>
          <p className={`mt-1 text-xl font-bold ${totals.savings >= 0 ? 'text-navy-900 dark:text-white' : 'text-rose-600'}`}>
            {formatCurrency(totals.savings)}
          </p>
        </div>
        <div className={card}>
          <p className="text-xs font-medium text-navy-400 dark:text-slate-400">Transactions</p>
          <p className="mt-1 text-xl font-bold">{inRange.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* income vs expense for range */}
        <div className={card}>
          <h3 className="mb-4 text-base font-semibold">Income vs Expense</h3>
          {dailyData.length === 0 ? (
            <p className="flex h-64 items-center justify-center text-sm text-navy-400 dark:text-slate-400">No transactions in this range.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyData} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="text-navy-100 dark:text-navy-700" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} />
                  <YAxis tickLine={false} axisLine={false} fontSize={11} tickFormatter={(v: number) => `₹${v >= 1000 ? `${v / 1000}k` : v}`} />
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} cursor={{ fill: 'rgba(125, 87, 204, 0.08)' }} />
                  <Legend iconType="circle" iconSize={8} />
                  <Bar dataKey="income" name="Income" fill="#10b981" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="expenses" name="Expenses" fill="#7d57cc" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* category analysis */}
        <div className={card}>
          <h3 className="mb-4 text-base font-semibold">Category-wise Spending</h3>
          {categoryData.length === 0 ? (
            <p className="flex h-64 items-center justify-center text-sm text-navy-400 dark:text-slate-400">No expenses in this range.</p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categoryData} dataKey="value" nameKey="name" outerRadius={95} paddingAngle={3}>
                    {categoryData.map((entry) => (
                      <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] ?? '#64748b'} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                  <Legend iconType="circle" iconSize={8} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* savings trend */}
        <div className={`${card} xl:col-span-2`}>
          <h3 className="mb-4 text-base font-semibold">Monthly Savings Trend (last 6 months)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={savingsTrend}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="text-navy-100 dark:text-navy-700" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} tickFormatter={(v: number) => `₹${v >= 1000 ? `${v / 1000}k` : v}`} />
                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                <Line type="monotone" dataKey="savings" name="Savings" stroke="#7d57cc" strokeWidth={2.5} dot={{ r: 4, fill: '#7d57cc' }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* weekly breakdown */}
      <div className={card}>
        <h3 className="mb-4 text-base font-semibold">Daily Breakdown in Selected Range</h3>
        {dailyData.length === 0 ? (
          <p className="py-6 text-center text-sm text-navy-400 dark:text-slate-400">No transactions in this range.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead>
                <tr className="border-b border-navy-100 text-xs uppercase tracking-wide text-navy-400 dark:border-navy-800 dark:text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">Date</th>
                  <th className="py-2.5 pr-4 text-right font-semibold">Income</th>
                  <th className="py-2.5 pr-4 text-right font-semibold">Expenses</th>
                  <th className="py-2.5 text-right font-semibold">Net</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                {dailyData.map((row) => (
                  <tr key={row.name}>
                    <td className="py-2.5 pr-4 font-medium">{row.name}</td>
                    <td className="py-2.5 pr-4 text-right text-emerald-600 dark:text-emerald-400">{formatCurrency(row.income)}</td>
                    <td className="py-2.5 pr-4 text-right text-rose-600 dark:text-rose-400">{formatCurrency(row.expenses)}</td>
                    <td className="py-2.5 text-right font-semibold">{formatCurrency(row.net)}</td>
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
