import type { ReactNode } from 'react';

interface StatCardProps {
  title: string;
  value: string;
  icon: ReactNode;
  accent?: string;
  sub?: string;
  trend?: {
    label: string;
    tone: 'positive' | 'negative' | 'neutral';
  };
}

export default function StatCard({ title, value, icon, accent, sub, trend }: StatCardProps) {
  const trendColor =
    trend?.tone === 'positive'
      ? 'text-emerald-600 dark:text-emerald-400'
      : trend?.tone === 'negative'
        ? 'text-rose-600 dark:text-rose-400'
        : 'text-slate-500 dark:text-slate-400';

  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-5 transition-colors duration-150 hover:border-slate-300 dark:border-[#1E2133] dark:bg-[#11131D] dark:hover:border-[#2D324C]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{title}</p>
          <p className="mt-2 font-mono text-2xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-white">
            {value}
          </p>
        </div>
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
            accent ?? 'bg-lav-600/12 text-lav-600 dark:bg-lav-500/15 dark:text-lav-400'
          }`}
        >
          {icon}
        </div>
      </div>
      {(sub || trend) && (
        <div className="mt-3 flex items-center justify-between gap-2 text-xs">
          {sub && <span className="truncate text-slate-500 dark:text-slate-400">{sub}</span>}
          {trend && <span className={`shrink-0 font-medium tabular-nums ${trendColor}`}>{trend.label}</span>}
        </div>
      )}
    </div>
  );
}
