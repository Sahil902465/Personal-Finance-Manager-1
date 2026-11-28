import { Wallet, Plus, ListOrdered, PiggyBank, BarChart3, Target, Settings, PanelLeftClose, PanelLeftOpen } from 'lucide-react';

export const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: Wallet },
  { key: 'add', label: 'Add Transaction', icon: Plus },
  { key: 'transactions', label: 'Transactions', icon: ListOrdered },
  { key: 'budget', label: 'Budget', icon: PiggyBank },
  { key: 'analytics', label: 'Analytics', icon: BarChart3 },
  { key: 'goals', label: 'Savings Goals', icon: Target },
  { key: 'settings', label: 'Settings', icon: Settings },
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
  const go = (key: string) => {
    setPage(key);
    setMobileOpen(false);
  };

  return (
    <>
      {/* mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-navy-950/50 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex flex-col bg-navy-900 text-slate-200 transition-all duration-300 lg:static lg:translate-x-0
          ${collapsed ? 'lg:w-20' : 'lg:w-64'} w-64
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* logo */}
        <div className="flex h-16 items-center gap-3 px-5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-lav-500">
            <Wallet size={20} />
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <p className="truncate text-base font-bold text-white">ExpenseWise</p>
              <p className="truncate text-xs text-slate-400">Smart Expense Tracker</p>
            </div>
          )}
        </div>

        {/* nav */}
        <nav className="mt-4 flex-1 space-y-1 px-3">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => go(key)}
              title={collapsed ? label : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-200
                ${page === key
                  ? 'bg-lav-600 text-white shadow-md'
                  : 'text-slate-300 hover:bg-navy-800 hover:text-white'}`}
            >
              <Icon size={19} className="shrink-0" />
              {!collapsed && <span className="truncate">{label}</span>}
            </button>
          ))}
        </nav>

        {/* collapse toggle (desktop only) */}
        <div className="hidden border-t border-navy-800 p-3 lg:block">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-navy-800 hover:text-white"
          >
            {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
            {!collapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
