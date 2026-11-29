import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  message: string;
  action?: { label: string; onClick: () => void };
  children?: ReactNode;
}

export default function EmptyState({ icon: Icon, title, message, action, children }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200/80 bg-white px-6 py-14 text-center dark:border-[#1E2133] dark:bg-[#11131D]">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-lav-600/12 text-lav-600 dark:bg-lav-500/15 dark:text-lav-400">
        <Icon size={22} />
      </div>
      <h3 className="mt-4 font-display text-base font-semibold text-slate-900 dark:text-white">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">{message}</p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
        {action && (
          <button
            onClick={action.onClick}
            className="rounded-lg bg-lav-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-lav-700 whitespace-nowrap"
          >
            {action.label}
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
