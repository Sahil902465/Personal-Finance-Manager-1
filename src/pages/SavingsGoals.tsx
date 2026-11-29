import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { CheckCircle2, Plus, Target, Trash2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { formatCurrency } from '@/types';
import { computeMonthlySeries } from '@/utils/finance';
import EmptyState from '@/components/EmptyState';

const QUICK_AMOUNTS = [500, 1000, 5000];

export default function SavingsGoals() {
  const { goals, transactions, addGoal, addGoalContribution, deleteGoal } = useApp();
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [contributions, setContributions] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  const avgMonthlySavings = useMemo(() => {
    const months = computeMonthlySeries(transactions, 6).filter((m) => m.income > 0 || m.expenses > 0);
    if (months.length === 0) return 0;
    const totalSav = months.reduce((s, m) => s + Math.max(0, m.savings), 0);
    return Math.round(totalSav / months.length);
  }, [transactions]);

  const summary = useMemo(() => {
    const totalTarget = goals.reduce((s, g) => s + g.targetAmount, 0);
    const totalSaved = goals.reduce((s, g) => s + g.savedAmount, 0);
    const completed = goals.filter((g) => g.savedAmount >= g.targetAmount).length;
    const pct = totalTarget > 0 ? Math.min(Math.round((totalSaved / totalTarget) * 100), 100) : 0;
    return { totalTarget, totalSaved, completed, pct };
  }, [goals]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const amt = Number(target);
    if (!name.trim()) {
      setError('Please enter a name for your savings goal.');
      return;
    }
    if (!target.trim() || Number.isNaN(amt) || amt <= 0) {
      setError('Target amount must be a number greater than zero.');
      return;
    }
    addGoal(name.trim(), Math.round(amt));
    setName('');
    setTarget('');
    setError('');
  };

  const contribute = (goalId: string) => {
    const amt = Number(contributions[goalId]);
    if (!contributions[goalId]?.trim() || Number.isNaN(amt) || amt <= 0) return;
    addGoalContribution(goalId, Math.round(amt));
    setContributions((c) => ({ ...c, [goalId]: '' }));
  };

  const card = 'rounded-xl border border-slate-200/80 bg-white p-5 dark:border-[#1E2133] dark:bg-[#11131D]';
  const inputClass =
    'rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-lav-500 focus:ring-2 focus:ring-lav-500/20 dark:border-[#24283B] dark:bg-[#161826] dark:text-slate-100';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Savings Goals
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Track milestones, allocate contributions, and estimate completion timelines
        </p>
      </div>

      {/* Summary strip */}
      {goals.length > 0 && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className={card}>
            <p className="text-xs text-slate-500 dark:text-slate-400">Total Saved</p>
            <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {formatCurrency(summary.totalSaved)}
            </p>
          </div>
          <div className={card}>
            <p className="text-xs text-slate-500 dark:text-slate-400">Combined Targets</p>
            <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {formatCurrency(summary.totalTarget)}
            </p>
          </div>
          <div className={card}>
            <p className="text-xs text-slate-500 dark:text-slate-400">Overall Progress</p>
            <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-lav-600 dark:text-lav-400">
              {summary.pct}%
            </p>
          </div>
          <div className={card}>
            <p className="text-xs text-slate-500 dark:text-slate-400">Completed Goals</p>
            <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white">
              {summary.completed} / {goals.length}
            </p>
          </div>
        </div>
      )}

      {/* Create Goal form */}
      <div className={card}>
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Create a New Goal
        </h2>
        <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_210px_auto]">
          <input
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
            placeholder="e.g. Emergency Fund, MacBook Pro, Goa Trip"
            className={inputClass}
          />
          <input
            type="number"
            min="1"
            value={target}
            onChange={(e) => {
              setTarget(e.target.value);
              setError('');
            }}
            placeholder="Target amount (₹)"
            className={`${inputClass} font-mono tabular-nums`}
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-lav-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-lav-700 whitespace-nowrap"
          >
            <Plus size={16} /> Create Goal
          </button>
        </form>
        {error && <p className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>}
      </div>

      {/* Goals Grid */}
      {goals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No savings goals created yet"
          message="Set a savings target above — such as an emergency fund, travel budget, or hardware upgrade — and track every contribution toward it."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {goals.map((g) => {
            const percent = Math.min(Math.round((g.savedAmount / g.targetAmount) * 100), 100);
            const remaining = Math.max(0, g.targetAmount - g.savedAmount);
            const complete = g.savedAmount >= g.targetAmount;
            const estMonths =
              !complete && avgMonthlySavings > 0
                ? Math.max(1, Math.ceil(remaining / avgMonthlySavings))
                : null;

            return (
              <div key={g.id} className={card}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                        complete
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'bg-lav-600/12 text-lav-600 dark:bg-lav-500/15 dark:text-lav-400'
                      }`}
                    >
                      {complete ? <CheckCircle2 size={19} /> : <Target size={19} />}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-base font-semibold text-slate-900 dark:text-white">
                        {g.name}
                      </h3>
                      <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {formatCurrency(g.savedAmount)} of {formatCurrency(g.targetAmount)}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteGoal(g.id)}
                    className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-500/12 hover:text-rose-600 dark:hover:text-rose-400"
                    aria-label={`Delete goal ${g.name}`}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                <div className="mt-4">
                  <div className="mb-1.5 flex items-center justify-between text-xs font-medium">
                    <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      {percent}% funded
                    </span>
                    {complete ? (
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">Goal achieved</span>
                    ) : (
                      <span className="font-mono tabular-nums text-lav-600 dark:text-lav-400">
                        {formatCurrency(remaining)} remaining
                      </span>
                    )}
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-[#1B1E2E]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        complete ? 'bg-emerald-500' : 'bg-lav-600'
                      }`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                  {estMonths !== null && (
                    <p className="mt-2 text-[11px] text-slate-400 dark:text-slate-500">
                      Est. ~{estMonths} month{estMonths === 1 ? '' : 's'} at your {formatCurrency(avgMonthlySavings)}/mo average savings pace
                    </p>
                  )}
                </div>

                {!complete && (
                  <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-4 dark:border-[#1D2030]">
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_AMOUNTS.map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => addGoalContribution(g.id, amt)}
                          className="rounded-md border border-slate-200 px-2.5 py-1 font-mono text-xs font-medium text-slate-700 transition-colors hover:border-lav-500/50 hover:text-lav-600 dark:border-[#24283B] dark:text-slate-300 dark:hover:border-lav-500/50 dark:hover:text-lav-300"
                        >
                          +{formatCurrency(amt)}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min="1"
                        value={contributions[g.id] ?? ''}
                        onChange={(e) => setContributions((c) => ({ ...c, [g.id]: e.target.value }))}
                        placeholder="Custom amount (₹)"
                        className={`${inputClass} w-full py-2 font-mono text-xs tabular-nums`}
                      />
                      <button
                        onClick={() => contribute(g.id)}
                        className="shrink-0 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-lav-600 dark:hover:bg-lav-700 whitespace-nowrap"
                      >
                        Add Funds
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
