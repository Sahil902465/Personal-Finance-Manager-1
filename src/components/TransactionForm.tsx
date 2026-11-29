import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { AlertCircle, Check, Loader2, Sparkles, Wand2, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  todayISO,
  type CategorySuggestion,
  type Transaction,
  type TransactionType,
} from '@/types';
import { suggestCategoryLocally } from '@/utils/categorize';
import { requestAiCategorization } from '@/utils/aiClient';

interface FormState {
  title: string;
  amount: string;
  type: TransactionType;
  category: string;
  date: string;
  paymentMethod: string;
  description: string;
}

export function TransactionForm({
  editing,
  onDone,
}: {
  editing?: Transaction;
  onDone: () => void;
}) {
  const { addTransaction, updateTransaction, showToast } = useApp();
  const [form, setForm] = useState<FormState>(() => ({
    title: editing?.title ?? '',
    amount: editing ? String(editing.amount) : '',
    type: editing?.type ?? 'expense',
    category: editing?.category ?? EXPENSE_CATEGORIES[0],
    date: editing?.date ?? todayISO(),
    paymentMethod: editing?.paymentMethod ?? PAYMENT_METHODS[1],
    description: editing?.description ?? '',
  }));
  const [errors, setErrors] = useState<string[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestion, setAiSuggestion] = useState<CategorySuggestion | null>(null);
  const [aiError, setAiError] = useState('');

  const categories = form.type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  const localSuggestion = useMemo(
    () => suggestCategoryLocally(form.title, form.description, form.type),
    [form.title, form.description, form.type]
  );

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (key === 'title' || key === 'description') {
      setAiSuggestion(null);
      setAiError('');
    }
  };

  const switchType = (type: TransactionType) => {
    setForm((f) => ({
      ...f,
      type,
      category: type === 'expense' ? EXPENSE_CATEGORIES[0] : INCOME_CATEGORIES[0],
    }));
    setAiSuggestion(null);
    setAiError('');
  };

  const handleAiCategorize = async () => {
    if (!form.title.trim()) {
      setAiError('Enter a transaction title first so AI can classify it.');
      return;
    }
    setAiLoading(true);
    setAiError('');
    try {
      const suggestion = await requestAiCategorization({
        title: form.title.trim(),
        description: form.description.trim(),
        amount: Number(form.amount) || 0,
        type: form.type,
      });
      setAiSuggestion(suggestion);
      setForm((f) => ({ ...f, category: suggestion.category }));
      showToast(`Categorized as ${suggestion.category}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to categorize with AI right now.';
      setAiError(msg);
    } finally {
      setAiLoading(false);
    }
  };

  const validate = (): string[] => {
    const errs: string[] = [];
    if (!form.title.trim()) errs.push('Please enter a transaction title.');
    const amount = Number(form.amount);
    if (!form.amount.trim() || Number.isNaN(amount)) errs.push('Amount must be a number.');
    else if (amount <= 0) errs.push('Amount must be greater than zero.');
    else if (amount > 99_999_999) errs.push('Amount is too large.');
    if (!form.date) errs.push('Please pick a date.');
    if (new Date(form.date) > new Date(todayISO())) errs.push('Date cannot be in the future.');
    return errs;
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (errs.length > 0) {
      showToast('Please fix the errors in the form', 'error');
      return;
    }
    const payload = {
      title: form.title.trim(),
      amount: Number(form.amount),
      type: form.type,
      category: form.category,
      date: form.date,
      paymentMethod: form.paymentMethod,
      description: form.description.trim(),
    };
    if (editing) updateTransaction(editing.id, payload);
    else addTransaction(payload);
    onDone();
  };

  const inputClass =
    'w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-lav-500 focus:ring-2 focus:ring-lav-500/20 dark:border-[#24283B] dark:bg-[#161826] dark:text-slate-100';
  const labelClass = 'mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400';

  const showLocalPrompt =
    localSuggestion &&
    localSuggestion.category !== form.category &&
    !aiSuggestion;

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {errors.length > 0 && (
        <div className="space-y-1 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
          {errors.map((err) => (
            <p key={err} className="flex items-center gap-2">
              <AlertCircle size={15} className="shrink-0" /> {err}
            </p>
          ))}
        </div>
      )}

      {/* Segmented transaction type toggle */}
      <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1 dark:bg-[#161826]">
        {(['expense', 'income'] as TransactionType[]).map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => switchType(type)}
            className={`rounded-md py-2 text-sm font-semibold capitalize transition-colors ${
              form.type === type
                ? type === 'income'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-rose-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="tx-title" className={labelClass}>
            Transaction Title
          </label>
          <input
            id="tx-title"
            type="text"
            value={form.title}
            onChange={(e) => set('title', e.target.value)}
            placeholder="e.g. BigBasket groceries, Uber airport cab, Monthly salary"
            className={inputClass}
          />
          {showLocalPrompt && (
            <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-lav-500/25 bg-lav-500/8 px-3 py-2 text-xs text-slate-700 dark:text-slate-300">
              <span className="flex items-center gap-1.5 truncate">
                <Wand2 size={13} className="shrink-0 text-lav-600 dark:text-lav-400" />
                Smart match: <strong className="font-semibold text-slate-900 dark:text-white">{localSuggestion.category}</strong>
                <span className="text-slate-500 dark:text-slate-400">· {localSuggestion.reason}</span>
              </span>
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, category: localSuggestion.category }))}
                className="shrink-0 font-semibold text-lav-600 hover:text-lav-700 dark:text-lav-400 dark:hover:text-lav-300"
              >
                Apply
              </button>
            </div>
          )}
        </div>

        <div>
          <label htmlFor="tx-amount" className={labelClass}>
            Amount (₹)
          </label>
          <input
            id="tx-amount"
            type="number"
            step="0.01"
            min="0"
            value={form.amount}
            onChange={(e) => set('amount', e.target.value)}
            placeholder="0"
            className={`${inputClass} font-mono tabular-nums`}
          />
        </div>

        <div>
          <label htmlFor="tx-date" className={labelClass}>
            Date
          </label>
          <input
            id="tx-date"
            type="date"
            max={todayISO()}
            value={form.date}
            onChange={(e) => set('date', e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="tx-category" className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Category
            </label>
            <button
              type="button"
              onClick={handleAiCategorize}
              disabled={aiLoading || !form.title.trim()}
              className="inline-flex items-center gap-1 text-xs font-semibold text-lav-600 transition-colors hover:text-lav-700 disabled:opacity-40 dark:text-lav-400 dark:hover:text-lav-300"
            >
              {aiLoading ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}
              {aiLoading ? 'Classifying…' : 'AI categorize'}
            </button>
          </div>
          <select
            id="tx-category"
            value={form.category}
            onChange={(e) => set('category', e.target.value)}
            className={inputClass}
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {aiSuggestion && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
              <Check size={13} className="shrink-0" />
              <span>
                Gemini selected {aiSuggestion.category} ({aiSuggestion.confidence}) — {aiSuggestion.reason}
              </span>
            </p>
          )}
          {aiError && (
            <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{aiError}</p>
          )}
        </div>

        <div>
          <label htmlFor="tx-payment" className={labelClass}>
            Payment Method
          </label>
          <select
            id="tx-payment"
            value={form.paymentMethod}
            onChange={(e) => set('paymentMethod', e.target.value)}
            className={inputClass}
          >
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="tx-desc" className={labelClass}>
            Notes (optional)
          </label>
          <textarea
            id="tx-desc"
            rows={2}
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            placeholder="Merchant details, project reference, or memo…"
            className={`${inputClass} resize-none`}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-3 pt-1">
        <button
          type="submit"
          className="flex-1 rounded-lg bg-lav-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-lav-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lav-500 sm:flex-none whitespace-nowrap"
        >
          {editing ? 'Update Transaction' : 'Save Transaction'}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100 dark:border-[#24283B] dark:text-slate-300 dark:hover:bg-[#181A28] whitespace-nowrap"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        className="animate-fade-up max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-[#24283B] dark:bg-[#11131D]"
      >
        <div className="mb-5 flex items-center justify-between border-b border-slate-200/80 pb-3.5 dark:border-[#1D2030]">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-[#181A28] dark:hover:text-slate-200"
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
