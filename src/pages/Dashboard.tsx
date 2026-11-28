import { useMemo } from 'react';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  CalendarCheck,
  ListOrdered,
  PieChart,
  Plus,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart as RePieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp, totalsFor } from '@/context/AppContext';
import StatCard from '@/components/StatCard';
import EmptyState from '@/components/EmptyState';
import { CATEGORY_COLORS, currentMonth, formatCurrency, formatDate } from '@/types';

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function Dashboard({ setPage }: { setPage: (p: string) => void }) {
  const { transactions, budgetLimit, userName, loadSampleData } = useApp();

  const stats = useMemo(() => {
    const month = currentMonth();
    const monthTx = transactions.filter((t) => t.date.startsWith(month));
    const all = totalsFor(transactions);
    const monthTotals = totalsFor(monthTx);
    return { all, monthTotals, monthTx };
  }, [transactions]);

  // last 6 months overview: expense per month
  const monthlyOverview = useMemo(() => {
    const now = new Date();
    const result: { name: string; expenses: number; income: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const totals = totalsFor(transactions.filter((t) => t.date.startsWith(key)));
      result.push({
        name: MONTHS_SHORT[d.getMonth()],
        expenses: totals.expense,
        income: totals.income,
      });
    }
    return result;
  }, [transactions]);

  const categoryData = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of stats.monthTx) {
      if (t.type === 'expense') map.set(t.category, (map.get(t.category) ?? 0) + t.amount);
    }
    return [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([name, value]) => ({ name, value }));
  }, [stats.monthTx]);

  const recent = useMemo(
    () => [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6),
    [transactions]
  );

  const topCategory = categoryData[0];
  const spentThisMonth = stats.monthTotals.expense;
  const budgetRemaining = budgetLimit - spentThisMonth;

  const card = 'rounded-2xl bg-white p-5 shadow-card dark:bg-navy-900 dark:ring-1 dark:ring-navy-700/60';

  if (transactions.length === 0) {
    return (
      <EmptyState
        icon={Wallet}
        title={`Hello ${userName.split(' ')[0]}, welcome to ExpenseWise!`}
        message="You have no transactions yet. Add your first income or expense to see your dashboard come alive, or load sample transactions to explore."
        action={{ label: 'Load sample data', onClick: loadSampleData }}
      >
        <button
          onClick={() => setPage('add')}
          className="mt-3 rounded-xl bg-navy-800 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-navy-900 dark:bg-navy-700 dark:hover:bg-navy-600"
        >
          Add a transaction
        </button>
      </EmptyState>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-navy-400 dark:text-slate-400">Your financial overview at a glance</p>
      </div>

      {/* stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard title="Total Balance" value={formatCurrency(stats.all.balance)} icon={<Wallet size={20} />} accent="bg-navy-800" />
        <StatCard title="Total Income" value={formatCurrency(stats.all.income)} icon={<ArrowUpCircle size={20} />} accent="bg-emerald-600" />
        <StatCard title="Total Expenses" value={formatCurrency(stats.all.expense)} icon={<ArrowDownCircle size={20} />} accent="bg-rose-600" />
        <StatCard
          title="Remaining Budget"
          value={formatCurrency(budgetRemaining)}
          icon={<CalendarCheck size={20} />}
          accent={budgetRemaining < 0 ? 'bg-rose-600' : 'bg-lav-600'}
          sub={`${formatCurrency(spentThisMonth)} of ${formatCurrency(budgetLimit)} used`}
        />
        <StatCard title="Monthly Savings" value={formatCurrency(stats.monthTotals.savings)} icon={<PieChart size={20} />} accent="bg-sky-600" sub="Income minus expenses this month" />
      </div>

      {/* charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className={`${card} xl:col-span-2`}>
          <h3 className="mb-4 text-base font-semibold">Income vs Expense (last 6 months)</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyOverview} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="text-navy-100 dark:text-navy-700" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={12} />
                <YAxis tickLine={false} axisLine={false} fontSize={12} tickFormatter={(v: number) => `₹${v >= 1000 ? `${v / 1000}k` : v}`} />
                <Tooltip formatter={(value) => formatCurrency(Number(value))} cursor={{ fill: 'rgba(125, 87, 204, 0.08)' }} />
                <Legend iconType="circle" iconSize={8} />
                <Bar dataKey="income" name="Income" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#7d57cc" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={card}>
          <h3 className="mb-4 text-base font-semibold">Spending by Category</h3>
          {categoryData.length === 0 ? (
            <p className="flex h-72 items-center justify-center text-sm text-navy-400 dark:text-slate-400">
              No expenses recorded this month yet.
            </p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <RePieChart>
                  <Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                    {categoryData.map((entry) => (
                      <Cell key={entry.name} fill={CATEGORY_COLORS[entry.name] ?? '#64748b'} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                  <Legend iconType="circle" iconSize={8} />
                </RePieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* recent + summary */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className={`${card} xl:col-span-2`}>
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-semibold">Recent Transactions</h3>
            <button
              onClick={() => setPage('transactions')}
              className="flex items-center gap-1 text-sm font-medium text-lav-600 transition-colors hover:text-lav-800 dark:text-lav-300 dark:hover:text-lav-200"
            >
              View all <ListOrdered size={15} />
            </button>
          </div>
          <ul className="divide-y divide-navy-100 dark:divide-navy-800">
            {recent.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      t.type === 'income'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                        : 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300'
                    }`}
                  >
                    {t.type === 'income' ? <ArrowUpCircle size={17} /> : <ArrowDownCircle size={17} />}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{t.title}</p>
                    <p className="text-xs text-navy-400 dark:text-slate-500">
                      {t.category} · {formatDate(t.date)}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 text-sm font-semibold ${
                    t.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {t.type === 'income' ? '+' : '−'} {formatCurrency(t.amount)}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className={card}>
          <h3 className="mb-4 text-base font-semibold">Monthly Spending Summary</h3>
          <dl className="space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <dt className="text-navy-400 dark:text-slate-400">Spent this month</dt>
              <dd className="font-semibold">{formatCurrency(spentThisMonth)}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-navy-400 dark:text-slate-400">Earned this month</dt>
              <dd className="font-semibold">{formatCurrency(stats.monthTotals.income)}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-navy-400 dark:text-slate-400">Transactions this month</dt>
              <dd className="font-semibold">{stats.monthTx.length}</dd>
            </div>
            {topCategory && (
              <div className="flex items-center justify-between">
                <dt className="text-navy-400 dark:text-slate-400">Top category</dt>
                <dd className="font-semibold">{topCategory.name}</dd>
              </div>
            )}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <dt className="text-navy-400 dark:text-slate-400">Budget used</dt>
                <dd className="font-semibold">
                  {budgetLimit > 0 ? Math.min(Math.round((spentThisMonth / budgetLimit) * 100), 999) : 0}%
                </dd>
              </div>
              <div className="h-2.5 overflow-hidden rounded-full bg-navy-100 dark:bg-navy-800">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    spentThisMonth > budgetLimit
                      ? 'bg-rose-500'
                      : spentThisMonth >= budgetLimit * 0.8
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                  style={{ width: `${budgetLimit > 0 ? Math.min((spentThisMonth / budgetLimit) * 100, 100) : 0}%` }}
                />
              </div>
            </div>
            <button
              onClick={() => setPage('add')}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-lav-600 px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-lav-700 hover:shadow-md"
            >
              <Plus size={16} /> Add Transaction
            </button>
          </dl>
        </div>
      </div>
    </div>
  );
}
