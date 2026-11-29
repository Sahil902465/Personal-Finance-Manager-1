import {
  BarChart3,
  Bot,
  LayoutDashboard,
  ListOrdered,
  PanelLeftClose,
  PanelLeftOpen,
  PiggyBank,
  Plus,
  Settings,
  Target,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';

export const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, section: 'overview' },
  { key: 'transactions', label: 'Transactions', icon: ListOrdered, section: 'overview' },
  { key: 'add', label: 'Add Transaction', icon: Plus, section: 'overview' },
  { key: 'budget', label: 'Budgets', icon: PiggyBank, section: 'planning' },
  { key: 'goals', label: 'Savings Goals', icon: Target, section: 'planning' },
  { key: 'analytics', label: 'Analytics', icon: BarChart3, section: 'intelligence' },
  { key: 'assistant', label: 'AI Advisor', icon: Bot, section: 'intelligence' },
  { key: 'settings', label: 'Settings', icon: Settings, section: 'system' },
] as const;

const MOBILE_BAR_ITEMS = [
  { key: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { key: 'transactions', label: 'Ledger', icon: ListOrdered },
  { key: 'add', label: 'Add', icon: Plus },
  { key: 'analytics', label: 'Analytics', icon: BarChart3 },
  { key: 'assistant', label: 'AI', icon: Bot },
] as const;

export default function Sidebar({
  page,
  setPage,
  collapsed,
  setCollapsed,
  mobileOpen,
  setMobileOpen,
}: {
  page: string;
  setPage: (p: string) => void;
  collapsed: boolean;
  setCollapsed: (c: boolean) => void;
  mobileOpen: boolean;
  setMobileOpen: (o: boolean) => void;
}) {
  const { alerts, dismissedAlertIds } = useApp();
  const activeAlerts = alerts.filter((a) => !dismissedAlertIds.includes(a.id));

  const go = (key: string) => {
    setPage(key);
    setMobileOpen(false);
  };

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col border-r border-slate-200/80 bg-white text-slate-700 transition-transform duration-200 dark:border-[#1D2030] dark:bg-[#0D0E16] dark:text-slate-300 lg:static lg:translate-x-0
          ${collapsed ? 'lg:w-[76px]' : 'lg:w-64'} w-64
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-4 dark:border-[#1D2030]">
          <button
            onClick={() => go('dashboard')}
            className="flex min-w-0 items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lav-500 rounded-lg"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-lav-600 text-white shadow-sm">
              <Wallet size={18} />
            </div>
            {!collapsed && (
              <span className="font-display truncate text-base font-bold tracking-tight text-slate-900 dark:text-white">
                ExpenseWise
              </span>
            )}
          </button>
          <button
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden dark:hover:bg-[#181A28] dark:hover:text-slate-200"
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Main navigation">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = page === key;
            const showAlertCount = key === 'budget' && activeAlerts.length > 0;
            return (
              <button
                key={key}
                onClick={() => go(key)}
                title={collapsed ? label : undefined}
                aria-current={active ? 'page' : undefined}
                className={`group flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lav-500 whitespace-nowrap
                  ${
                    active
                      ? 'bg-lav-600/12 text-lav-700 dark:bg-lav-500/15 dark:text-lav-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#161826] dark:hover:text-slate-100'
                  }`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon
                    size={18}
                    className={`shrink-0 transition-colors ${
                      active
                        ? 'text-lav-600 dark:text-lav-400'
                        : 'text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-200'
                    }`}
                  />
                  {!collapsed && <span className="truncate">{label}</span>}
                </span>
                {!collapsed && showAlertCount && (
                  <span className="font-mono text-xs font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                    {activeAlerts.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Collapse control (desktop only) */}
        <div className="hidden border-t border-slate-200/80 p-3 dark:border-[#1D2030] lg:block">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#161826] dark:hover:text-slate-100 whitespace-nowrap"
          >
            {collapsed ? <PanelLeftOpen size={18} className="shrink-0" /> : <PanelLeftClose size={18} className="shrink-0" />}
            {!collapsed && <span>Collapse sidebar</span>}
          </button>
        </div>
      </aside>

      {/* Mobile bottom navigation bar (<= 60px high) */}
      <nav
        aria-label="Mobile quick navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex h-14 items-center justify-around border-t border-slate-200/80 bg-white/95 px-2 backdrop-blur-md dark:border-[#1D2030] dark:bg-[#0D0E16]/95 lg:hidden"
      >
        {MOBILE_BAR_ITEMS.map(({ key, label, icon: Icon }) => {
          const active = page === key;
          return (
            <button
              key={key}
              onClick={() => go(key)}
              aria-current={active ? 'page' : undefined}
              className={`flex min-w-[52px] flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'text-lav-600 dark:text-lav-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
