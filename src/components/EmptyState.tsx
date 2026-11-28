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
    <div className="flex flex-col items-center justify-center rounded-2xl bg-white px-6 py-14 text-center shadow-card dark:bg-navy-900 dark:ring-1 dark:ring-navy-700/60">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-lav-100 text-lav-600 dark:bg-navy-800 dark:text-lav-300">
        <Icon size={26} />
      </div>
      <h3 className="mt-4 text-lg font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-navy-400 dark:text-slate-400">{message}</p>
      {children}
      {action && (
        <button
          onClick={action.onClick}
          className="mt-5 rounded-xl bg-lav-600 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-lav-700 hover:shadow-md"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
