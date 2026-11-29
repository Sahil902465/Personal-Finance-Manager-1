import { useState } from 'react';
import type { FormEvent } from 'react';
import { Database, Download, Moon, Sun, Trash2, UserRound } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { exportTransactionsCsv } from '@/utils/finance';

export default function Settings() {
  const {
    userName,
    setUserName,
    darkMode,
    toggleDarkMode,
    clearAllData,
    loadSampleData,
    transactions,
    goals,
    showToast,
  } = useApp();
  const [name, setName] = useState(userName);
  const [confirming, setConfirming] = useState(false);

  const saveProfile = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) setUserName(name.trim());
  };

  const handleBackupCsv = () => {
    if (transactions.length === 0) return;
    exportTransactionsCsv(transactions, 'expensewise-full-backup.csv');
    showToast(`Exported all ${transactions.length} transactions`);
  };

  const card = 'rounded-xl border border-slate-200/80 bg-white p-6 dark:border-[#1E2133] dark:bg-[#11131D]';
  const inputClass =
    'w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-lav-500 focus:ring-2 focus:ring-lav-500/20 dark:border-[#24283B] dark:bg-[#161826] dark:text-slate-100';

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Manage your profile, theme preference, and local data backup
        </p>
      </div>

      {/* Profile */}
      <div className={card}>
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-lav-600/12 text-lav-600 dark:bg-lav-500/15 dark:text-lav-400">
            <UserRound size={18} />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">Profile</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Display name shown across your workspace</p>
          </div>
        </div>
        <form onSubmit={saveProfile} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className={inputClass}
          />
          <button
            type="submit"
            className="rounded-lg bg-lav-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-lav-700 whitespace-nowrap"
          >
            Save Changes
          </button>
        </form>
      </div>

      {/* Appearance */}
      <div className={card}>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-lav-600/12 text-lav-600 dark:bg-lav-500/15 dark:text-lav-400">
              {darkMode ? <Moon size={18} /> : <Sun size={18} />}
            </div>
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">Appearance</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {darkMode ? 'Dark theme active' : 'Light theme active'}
              </p>
            </div>
          </div>
          <button
            onClick={toggleDarkMode}
            role="switch"
            aria-checked={darkMode}
            aria-label="Toggle dark mode"
            className={`relative h-7 w-12 rounded-full transition-colors ${
              darkMode ? 'bg-lav-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition-all ${
                darkMode ? 'left-6' : 'left-1'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Data Management */}
      <div className={card}>
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-lav-600/12 text-lav-600 dark:bg-lav-500/15 dark:text-lav-400">
            <Database size={18} />
          </div>
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Data &amp; Export
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums">{transactions.length}</span> transactions ·{' '}
              <span className="font-mono tabular-nums">{goals.length}</span> savings goals stored locally
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            onClick={handleBackupCsv}
            disabled={transactions.length === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-45 dark:border-[#24283B] dark:text-slate-200 dark:hover:bg-[#181A28] whitespace-nowrap"
          >
            <Download size={14} /> Export All CSV
          </button>
          <button
            onClick={loadSampleData}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-[#24283B] dark:text-slate-200 dark:hover:bg-[#181A28] whitespace-nowrap"
          >
            Load Sample Data
          </button>
          <button
            onClick={() => setConfirming(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-700 whitespace-nowrap"
          >
            <Trash2 size={14} /> Clear All Data
          </button>
        </div>

        {confirming && (
          <div className="animate-fade-up mt-4 rounded-lg border border-rose-500/30 bg-rose-500/8 p-4">
            <p className="text-xs font-medium text-rose-700 dark:text-rose-300">
              This will permanently remove all transactions, savings goals, and reset your monthly and category budgets. Continue?
            </p>
            <div className="mt-3 flex gap-2.5">
              <button
                onClick={() => {
                  clearAllData();
                  setConfirming(false);
                }}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-700"
              >
                Confirm Reset
              </button>
              <button
                onClick={() => setConfirming(false)}
                className="rounded-lg border border-rose-300 px-4 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-500/30 dark:text-rose-300 dark:hover:bg-rose-500/15"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
