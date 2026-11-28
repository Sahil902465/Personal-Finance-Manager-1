import { useState } from 'react';
import type { FormEvent } from 'react';
import { Database, Moon, Sun, Trash2, UserRound } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export default function Settings() {
  const {
    userName, setUserName,
    darkMode, toggleDarkMode,
    clearAllData, loadSampleData,
    transactions, goals,
  } = useApp();
  const [name, setName] = useState(userName);
  const [confirming, setConfirming] = useState(false);

  const saveProfile = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) setUserName(name.trim());
  };

  const card = 'rounded-2xl bg-white p-6 shadow-card dark:bg-navy-900 dark:ring-1 dark:ring-navy-700/60';

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-navy-400 dark:text-slate-400">Profile, appearance and data</p>
      </div>

      {/* profile */}
      <div className={card}>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lav-100 text-lav-600 dark:bg-navy-800 dark:text-lav-300">
            <UserRound size={20} />
          </div>
          <h3 className="text-base font-semibold">Profile</h3>
        </div>
        <form onSubmit={saveProfile} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className="w-full rounded-xl border border-navy-200 bg-white px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-lav-500 focus:ring-2 focus:ring-lav-500/20 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-100"
          />
          <button
            type="submit"
            className="rounded-xl bg-lav-600 px-8 py-2.5 text-sm font-semibold text-white transition-all hover:bg-lav-700 hover:shadow-md"
          >
            Save
          </button>
        </form>
      </div>

      {/* appearance */}
      <div className={card}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lav-100 text-lav-600 dark:bg-navy-800 dark:text-lav-300">
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </div>
            <div>
              <h3 className="text-base font-semibold">Appearance</h3>
              <p className="text-sm text-navy-400 dark:text-slate-400">
                {darkMode ? 'Dark mode is on' : 'Light mode is on'}
              </p>
            </div>
          </div>
          <button
            onClick={toggleDarkMode}
            className={`relative h-7 w-12 rounded-full transition-colors ${darkMode ? 'bg-lav-600' : 'bg-navy-200'}`}
            aria-label="Toggle dark mode"
          >
            <span
              className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${darkMode ? 'left-6' : 'left-1'}`}
            />
          </button>
        </div>
      </div>

      {/* data */}
      <div className={card}>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lav-100 text-lav-600 dark:bg-navy-800 dark:text-lav-300">
            <Database size={20} />
          </div>
          <div>
            <h3 className="text-base font-semibold">Data</h3>
            <p className="text-sm text-navy-400 dark:text-slate-400">
              {transactions.length} transactions · {goals.length} savings goals (saved on this device)
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <button
            onClick={loadSampleData}
            className="rounded-xl border border-navy-200 px-5 py-2.5 text-sm font-semibold text-navy-700 transition-colors hover:bg-navy-100 dark:border-navy-600 dark:text-slate-300 dark:hover:bg-navy-800"
          >
            Load sample transactions
          </button>
          <button
            onClick={() => setConfirming(true)}
            className="flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-rose-700"
          >
            <Trash2 size={15} /> Clear all data
          </button>
        </div>

        {confirming && (
          <div className="animate-fade-up mt-4 rounded-xl bg-rose-50 p-4 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:ring-rose-900">
            <p className="text-sm font-medium text-rose-700 dark:text-rose-300">
              This will permanently delete all transactions, goals and reset your budget. Are you sure?
            </p>
            <div className="mt-3 flex gap-3">
              <button
                onClick={() => { clearAllData(); setConfirming(false); }}
                className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-700"
              >
                Yes, delete everything
              </button>
              <button
                onClick={() => setConfirming(false)}
                className="rounded-xl border border-rose-300 px-5 py-2 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100 dark:border-rose-800 dark:text-rose-300 dark:hover:bg-rose-950/60"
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
