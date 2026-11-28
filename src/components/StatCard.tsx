import type { ReactNode } from 'react';

interface StatCardProps {
  title: string;
  value: string;
  icon: ReactNode;
  accent: string;
  sub?: string;
}

export default function StatCard({ title, value, icon, accent, sub }: StatCardProps) {
  return (
    <div className="animate-fade-up rounded-2xl bg-white p-5 shadow-card transition-all duration-200 hover:shadow-card-hover hover:-translate-y-0.5 dark:bg-navy-900 dark:shadow-none dark:ring-1 dark:ring-navy-700/60">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-navy-400 dark:text-slate-400">{title}</p>
          <p className="mt-1 text-2xl font-bold tracking-tight">{value}</p>
          {sub && <p className="mt-1 text-xs text-navy-300 dark:text-slate-500">{sub}</p>}
        </div>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white ${accent}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}
