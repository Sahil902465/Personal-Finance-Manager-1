import { useApp } from '@/context/AppContext';
import { CheckCircle2, XCircle } from 'lucide-react';

export default function Toast() {
  const { toast } = useApp();
  if (!toast) return null;
  const Icon = toast.type === 'success' ? CheckCircle2 : XCircle;
  const color = toast.type === 'success'
    ? 'bg-emerald-600'
    : 'bg-rose-600';
  return (
    <div
      role="status"
      className={`animate-toast-in fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-xl ${color} px-4 py-3 text-sm font-medium text-white shadow-lg`}
    >
      <Icon size={18} className="shrink-0" />
      {toast.message}
    </div>
  );
}
