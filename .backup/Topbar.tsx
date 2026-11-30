import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Check,
  LogOut,
  Menu,
  Moon,
  Plus,
  Sun,
  TrendingUp,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';

const PAGE_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  add: 'Add Transaction',
  transactions: 'Transactions',
  budget: 'Budgets',
  analytics: 'Analytics & Forecast',
  goals: 'Savings Goals',
  assistant: 'AI Financial Advisor',
  settings: 'Settings',
};

export default function Topbar({
  page,
  setPage,
  onMenu,
  onLogout,
}: {
  page: string;
  setPage: (p: string) => void;
  onMenu: () => void;
  onLogout: () => void;
}) {
  const {
    userName,
    darkMode,
    toggleDarkMode,
    showToast,
    alerts,
    dismissedAlertIds,
    dismissAlert,
    clearDismissedAlerts,
  } = useApp();
  const [notifOpen, setNotifOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  const visibleAlerts = alerts.filter((a) => !dismissedAlertIds.includes(a.id));

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    if (notifOpen) document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [notifOpen]);

  const initials = userName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'U';

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md transition-colors sm:px-6 dark:border-[#1D2030] dark:bg-[#0D0E16]/90">
      {/* Left: Mobile menu + breadcrumb */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={onMenu}
          className="rounded-lg p-2 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 lg:hidden dark:text-slate-400 dark:hover:bg-[#181A28] dark:hover:text-white"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="hidden text-slate-400 sm:inline dark:text-slate-500">ExpenseWise</span>
          <span className="hidden text-slate-300 sm:inline dark:text-slate-600" aria-hidden="true">/</span>
          <span className="truncate font-display font-semibold text-slate-900 dark:text-slate-100">
            {PAGE_LABELS[page] ?? 'Dashboard'}
          </span>
        </div>
      </div>

      {/* Right: Functional controls */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
        {page !== 'add' && (
          <button
            onClick={() => setPage('add')}
            className="hidden items-center gap-1.5 rounded-lg bg-lav-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-lav-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lav-500 sm:inline-flex whitespace-nowrap shrink-0"
          >
            <Plus size={15} /> Add Transaction
          </button>
        )}

        {/* Budget Notifications Center */}
        <div className="relative" ref={popoverRef}>
          <button
            onClick={() => setNotifOpen((o) => !o)}
            className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200/80 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lav-500 dark:border-[#24283B] dark:text-slate-300 dark:hover:bg-[#181A28] dark:hover:text-white"
            aria-label="Budget notifications"
            aria-expanded={notifOpen}
          >
            <Bell size={17} />
            {visibleAlerts.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 font-mono text-[10px] font-bold text-slate-950">
                {visibleAlerts.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="animate-fade-up absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl sm:w-96 dark:border-[#24283B] dark:bg-[#11131D]">
              <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-3 dark:border-[#1D2030]">
                <div>
                  <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    Budget Notifications
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {visibleAlerts.length === 0
                      ? 'All monthly and category limits are healthy'
                      : `${visibleAlerts.length} active alert${visibleAlerts.length > 1 ? 's' : ''}`}
                  </p>
                </div>
                {dismissedAlertIds.length > 0 && (
                  <button
                    onClick={clearDismissedAlerts}
                    className="text-xs font-medium text-lav-600 hover:text-lav-700 dark:text-lav-400"
                  >
                    Restore all
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-[#1D2030]">
                {visibleAlerts.length === 0 ? (
                  <div className="flex flex-col items-center justify-center px-6 py-8 text-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      <Check size={18} />
                    </div>
                    <p className="mt-2.5 text-sm font-medium text-slate-900 dark:text-slate-100">
                      You are within your limits
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Alerts appear here automatically at 80% and 100% of any budget.
                    </p>
                  </div>
                ) : (
                  visibleAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className="flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50 dark:hover:bg-[#161826]"
                    >
                      <div
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          alert.severity === 'critical'
                            ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                            : 'bg-amber-500/12 text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {alert.severity === 'critical' ? <AlertTriangle size={15} /> : <TrendingUp size={15} />}
                      </div>
                      <button
                        onClick={() => {
                          setPage('budget');
                          setNotifOpen(false);
                        }}
                        className="min-w-0 flex-1 text-left"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {alert.title}
                          </p>
                          <span
                            className={`shrink-0 font-mono text-xs font-semibold tabular-nums ${
                              alert.severity === 'critical'
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-amber-600 dark:text-amber-400'
                            }`}
                          >
                            {alert.percentUsed}%
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {alert.message}
                        </p>
                      </button>
                      <button
                        onClick={() => dismissAlert(alert.id)}
                        className="rounded p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 dark:hover:bg-[#23263A] dark:hover:text-slate-200"
                        aria-label={`Dismiss ${alert.title}`}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div className="border-t border-slate-200/80 px-4 py-2.5 dark:border-[#1D2030]">
                <button
                  onClick={() => {
                    setPage('budget');
                    setNotifOpen(false);
                  }}
                  className="w-full text-center text-xs font-semibold text-lav-600 hover:text-lav-700 dark:text-lav-400 dark:hover:text-lav-300"
                >
                  Manage budget limits
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Theme toggle */}
        <button
          onClick={toggleDarkMode}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200/80 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lav-500 dark:border-[#24283B] dark:text-slate-300 dark:hover:bg-[#181A28] dark:hover:text-white"
          aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {darkMode ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        {/* User identity */}
        <button
          onClick={() => setPage('settings')}
          className="hidden items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-slate-100 sm:flex dark:hover:bg-[#181A28]"
          title="Account settings"
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-lav-600/15 font-display text-xs font-bold text-lav-700 dark:bg-lav-500/20 dark:text-lav-300">
            {initials}
          </div>
          <span className="max-w-[120px] truncate text-sm font-medium text-slate-800 dark:text-slate-200">
            {userName}
          </span>
        </button>

        {/* Sign out */}
        <button
          onClick={() => {
            showToast('Signed out successfully');
            onLogout();
          }}
          className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-200/80 px-3 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:border-[#24283B] dark:text-slate-300 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/10 dark:hover:text-rose-400 whitespace-nowrap shrink-0"
        >
          <LogOut size={15} />
          <span className="hidden md:inline">Sign out</span>
        </button>
      </div>
    </header>
  );
}
