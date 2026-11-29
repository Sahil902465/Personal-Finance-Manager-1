import { useMemo, useState } from 'react';
import { CheckCircle2, Plus } from 'lucide-react';
import { TransactionForm } from '@/components/TransactionForm';
import { useApp } from '@/context/AppContext';
import { formatCurrency, formatDate } from '@/types';

export default function AddTransaction() {
  const { transactions } = useApp();
  const [saved, setSaved] = useState(false);

  const recent = useMemo(
    () => [...transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5),
    [transactions]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Add Transaction
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Record income or expenses with instant smart matching or Gemini AI categorization
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200/80 bg-white p-6 lg:col-span-2 dark:border-[#1E2133] dark:bg-[#11131D]">
          {saved ? (
            <div className="flex flex-col items-center py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 size={24} />
              </div>
              <h2 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
                Transaction recorded
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Your balances, budgets, and analytics have been updated immediately.
              </p>
              <button
                onClick={() => setSaved(false)}
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-lav-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-lav-700"
              >
                <Plus size={16} /> Add another transaction
              </button>
            </div>
          ) : (
            <TransactionForm onDone={() => setSaved(true)} />
          )}
        </div>

        {/* Context sidebar: latest entries */}
        <div className="rounded-xl border border-slate-200/80 bg-white p-5 dark:border-[#1E2133] dark:bg-[#11131D]">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            Recently Added
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Quick check to avoid duplicate entries
          </p>
          {recent.length === 0 ? (
            <p className="mt-6 text-xs text-slate-500 dark:text-slate-400">
              No transactions logged yet.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100 dark:divide-[#1D2030]">
              {recent.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900 dark:text-slate-100">{t.title}</p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {t.category} · {formatDate(t.date)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 font-mono font-semibold tabular-nums ${
                      t.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {t.type === 'income' ? '+' : '−'}
                    {formatCurrency(t.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
