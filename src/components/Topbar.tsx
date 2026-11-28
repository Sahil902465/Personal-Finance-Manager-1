import { LogOut, Menu, Moon, Sun, User } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export default function Topbar({ onMenu, onLogout }: { onMenu: () => void; onLogout: () => void }) {
  const { userName, darkMode, toggleDarkMode, showToast } = useApp();
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-navy-100 bg-white/80 px-4 backdrop-blur-md transition-colors sm:px-6 dark:border-navy-800 dark:bg-navy-900/80">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenu}
          className="rounded-lg p-2 text-navy-500 transition-colors hover:bg-navy-100 lg:hidden dark:text-slate-300 dark:hover:bg-navy-800"
          aria-label="Open menu"
        >
          <Menu size={20} />
        </button>
        <h2 className="text-sm font-medium text-navy-400 dark:text-slate-400">
          Welcome back,
        </h2>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <button
          onClick={toggleDarkMode}
          className="rounded-lg p-2 text-navy-500 transition-colors hover:bg-navy-100 dark:text-slate-300 dark:hover:bg-navy-800"
          aria-label="Toggle dark mode"
        >
          {darkMode ? <Sun size={19} /> : <Moon size={19} />}
        </button>
        <div className="flex items-center gap-2 rounded-full bg-lav-50 py-1.5 pl-1.5 pr-3 dark:bg-navy-800">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-lav-600 text-white">
            <User size={16} />
          </div>
          <span className="hidden max-w-[140px] truncate text-sm font-semibold sm:block">
            {userName}
          </span>
        </div>
        <button
          onClick={() => {
            showToast('Signed out successfully');
            onLogout();
          }}
          className="flex items-center gap-2 rounded-xl border border-navy-200 px-3 py-2 text-sm font-semibold text-navy-600 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:border-navy-600 dark:text-slate-300 dark:hover:bg-navy-800 dark:hover:text-rose-400"
        >
          <LogOut size={16} />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
