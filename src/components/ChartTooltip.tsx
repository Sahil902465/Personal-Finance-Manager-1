import { formatCurrency } from '@/types';

interface TooltipPayloadItem {
  name?: string;
  value?: number | string | null;
  color?: string;
}

export default function ChartTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  const validItems = payload.filter((item) => item.value !== null && item.value !== undefined);
  if (validItems.length === 0) return null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs shadow-lg dark:border-[#2A2E45] dark:bg-[#141624]">
      {label && (
        <p className="mb-1.5 font-display font-semibold text-slate-900 dark:text-slate-100">
          {label}
        </p>
      )}
      <div className="space-y-1">
        {validItems.map((entry, idx) => (
          <div key={`${entry.name}-${idx}`} className="flex items-center justify-between gap-5">
            <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
              <span
                className="h-2 w-2 rounded-sm shrink-0"
                style={{ backgroundColor: entry.color ?? '#7c5cff' }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
              {formatCurrency(Number(entry.value))}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
