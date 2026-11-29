import { useApp } from '@/context/AppContext';
import { AlertTriangle, CheckCircle2, XCircle } from 'lucide-react';

export default function Toast() {
  const { toast } = useApp();
  if (!toast) return null;

  const styles =
    toast.type === 'success'
      ? {
          icon: CheckCircle2,
          cls: 'border-emerald-500/30 bg-[#11131D] text-emerald-300 dark:bg-[#161826]',
          iconCls: 'text-emerald-400',
        }
      : toast.type === 'warning'
        ? {
            icon: AlertTriangle,
            cls: 'border-amber-500/35 bg-[#11131D] text-amber-200 dark:bg-[#161826]',
            iconCls: 'text-amber-400',
          }
        : {
            icon: XCircle,
            cls: 'border-rose-500/35 bg-[#11131D] text-rose-200 dark:bg-[#161826]',
            iconCls: 'text-rose-400',
          };

  const Icon = styles.icon;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`animate-toast-in fixed bottom-20 right-4 z-50 flex max-w-sm items-center gap-2.5 rounded-lg border px-4 py-3 text-sm font-medium shadow-xl lg:bottom-6 lg:right-6 ${styles.cls}`}
    >
      <Icon size={17} className={`shrink-0 ${styles.iconCls}`} />
      <span>{toast.message}</span>
    </div>
  );
}
