import { useState } from 'react';
import type { FormEvent } from 'react';
import { CheckCircle2, Plus, Target, Trash2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { formatCurrency } from '@/types';
import EmptyState from '@/components/EmptyState';

export default function SavingsGoals() {
  const { goals, addGoal, addGoalContribution, deleteGoal } = useApp();
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [contributions, setContributions] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const amt = Number(target);
    if (!name.trim()) { setError('Please give your goal a name.'); return; }
    if (!target.trim() || Number.isNaN(amt) || amt <= 0) { setError('Target amount must be a number greater than zero.'); return; }
    addGoal(name.trim(), Math.round(amt));
    setName('');
    setTarget('');
    setError('');
  };

  const contribute = (goalId: string) => {
    const amt = Number(contributions[goalId]);
    if (!contributions[goalId]?.trim() || Number.isNaN(amt) || amt <= 0) return;
    addGoalContribution(goalId, amt);
    setContributions((c) => ({ ...c, [goalId]: '' }));
  };

  const card = 'rounded-2xl bg-white p-6 shadow-card dark:bg-navy-900 dark:ring-1 dark:ring-navy-700/60';

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Savings Goals</h1>
        <p className="text-sm text-navy-400 dark:text-slate-400">
          Set targets and watch your savings grow
        </p>
      </div>

      {/* create goal */}
      <div className={card}>
        <h3 className="text-base font-semibold">Create a New Goal</h3>
        <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_200px_auto]">
          <input
            type="text"
            value={name}
            onChange={(e) => { setName(e.target.value); setError(''); }}
            placeholder="Goal name, e.g. New Laptop"
            className="rounded-xl border border-navy-200 bg-white px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-lav-500 focus:ring-2 focus:ring-lav-500/20 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-100"
          />
          <input
            type="number"
            min="1"
            value={target}
            onChange={(e) => { setTarget(e.target.value); setError(''); }}
            placeholder="Target amount (₹)"
            className="rounded-xl border border-navy-200 bg-white px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-lav-500 focus:ring-2 focus:ring-lav-500/20 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-100"
          />
          <button
            type="submit"
            className="flex items-center justify-center gap-2 rounded-xl bg-lav-600 px-6 py-2.5 text-sm font-semibold text-white transition-all hover:bg-lav-700 hover:shadow-md"
          >
            <Plus size={16} /> Create Goal
          </button>
        </form>
        {error && <p className="mt-2 text-sm font-medium text-rose-600 dark:text-rose-400">{error}</p>}
      </div>

      {/* goal list */}
      {goals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No savings goals yet"
          message="Create a goal above — like a new phone, a trip, or an emergency fund — and track your progress towards it."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {goals.map((g) => {
            const percent = Math.min(Math.round((g.savedAmount / g.targetAmount) * 100), 100);
            const complete = g.savedAmount >= g.targetAmount;
            return (
              <div key={g.id} className="animate-fade-up rounded-2xl bg-white p-5 shadow-card transition-all hover:shadow-card-hover dark:bg-navy-900 dark:shadow-none dark:ring-1 dark:ring-navy-700/60">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl text-white ${complete ? 'bg-emerald-600' : 'bg-lav-600'}`}>
                      {complete ? <CheckCircle2 size={20} /> : <Target size={20} />}
                    </div>
                    <div>
                      <h4 className="font-semibold">{g.name}</h4>
                      <p className="text-xs text-navy-400 dark:text-slate-500">
                        {formatCurrency(g.savedAmount)} of {formatCurrency(g.targetAmount)}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteGoal(g.id)}
                    className="rounded-lg p-2 text-navy-400 transition-colors hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-navy-700 dark:hover:text-rose-400"
                    aria-label={`Delete goal ${g.name}`}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="mt-4">
                  <div className="mb-1.5 flex justify-between text-xs font-medium">
                    <span className="text-navy-400 dark:text-slate-400">{percent}% complete</span>
                    {complete ? (
                      <span className="text-emerald-600 dark:text-emerald-400">Goal achieved!</span>
                    ) : (
                      <span className="text-lav-600 dark:text-lav-300">
                        {formatCurrency(g.targetAmount - g.savedAmount)} to go
                      </span>
                    )}
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-navy-100 dark:bg-navy-800">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${complete ? 'bg-emerald-500' : 'bg-lav-500'}`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>

                {!complete && (
                  <div className="mt-4 flex gap-2">
                    <input
                      type="number"
                      min="1"
                      value={contributions[g.id] ?? ''}
                      onChange={(e) => setContributions((c) => ({ ...c, [g.id]: e.target.value }))}
                      placeholder="Add amount (₹)"
                      className="w-full rounded-xl border border-navy-200 bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-lav-500 focus:ring-2 focus:ring-lav-500/20 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-100"
                    />
                    <button
                      onClick={() => contribute(g.id)}
                      className="shrink-0 rounded-xl bg-navy-800 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-navy-900 dark:bg-navy-700 dark:hover:bg-navy-600"
                    >
                      Add
                    </button>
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
