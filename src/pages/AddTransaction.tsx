import { useState } from 'react';
import { Plus } from 'lucide-react';
import { TransactionForm } from '@/components/TransactionForm';

export default function AddTransaction() {
  const [saved, setSaved] = useState(false);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Add Transaction</h1>
        <p className="text-sm text-navy-400 dark:text-slate-400">
          Record a new income or expense
        </p>
      </div>

      <div className="rounded-2xl bg-white p-6 shadow-card dark:bg-navy-900 dark:ring-1 dark:ring-navy-700/60">
        {saved ? (
          <div className="flex flex-col items-center py-10 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300">
              <Plus size={26} />
            </div>
            <h3 className="mt-4 text-lg font-semibold">Transaction saved</h3>
            <p className="mt-1 text-sm text-navy-400 dark:text-slate-400">
              Your transaction has been recorded.
            </p>
            <button
              onClick={() => setSaved(false)}
              className="mt-5 rounded-xl bg-lav-600 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-lav-700 hover:shadow-md"
            >
              Add another transaction
            </button>
          </div>
        ) : (
          <TransactionForm onDone={() => setSaved(true)} />
        )}
      </div>
    </div>
  );
}
