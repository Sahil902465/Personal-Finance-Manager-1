import { useState } from 'react';
import type { FormEvent } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  todayISO,
  type Transaction,
  type TransactionType,
} from '@/types';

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

  const categories = form.type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const switchType = (type: TransactionType) => {
    setForm((f) => ({
      ...f,
      type,
      category: type === 'expense' ? EXPENSE_CATEGORIES[0] : INCOME_CATEGORIES[0],
    }));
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
    'w-full rounded-xl border border-navy-200 bg-white px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-lav-500 focus:ring-2 focus:ring-lav-500/20 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-100';
  const labelClass = 'mb-1.5 block text-sm font-medium text-navy-700 dark:text-slate-300';

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {errors.length > 0 && (
        <div className="space-y-1 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          {errors.map((err) => (
            <p key={err} className="flex items-center gap-2">
              <AlertCircle size={15} className="shrink-0" /> {err}
            </p>
          ))}
        </div>
      )}

      {/* type toggle */}
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-navy-100 p-1.5 dark:bg-navy-800">
        {(['expense', 'income'] as TransactionType[]).map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => switchType(type)}
            className={`rounded-lg py-2 text-sm font-semibold capitalize transition-all duration-200 ${
              form.type === type
                ? type === 'income'
                  ? 'bg-emerald-600 text-white shadow'
                  : 'bg-rose-600 text-white shadow'
                : 'text-navy-500 hover:text-navy-800 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="tx-title" className={labelClass}>Transaction Title</label>
          <input
            id="tx-title"
            type="text"
            value={form.title}
            onChange={(e) => set('title', e.target.value)}
            placeholder="e.g. Groceries, Salary, Bus pass"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="tx-amount" className={labelClass}>Amount (₹)</label>
          <input
            id="tx-amount"
            type="number"
            step="0.01"
            min="0"
            value={form.amount}
            onChange={(e) => set('amount', e.target.value)}
            placeholder="0.00"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="tx-date" className={labelClass}>Date</label>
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
          <label htmlFor="tx-category" className={labelClass}>Category</label>
          <select
            id="tx-category"
            value={form.category}
            onChange={(e) => set('category', e.target.value)}
            className={inputClass}
          >
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="tx-payment" className={labelClass}>Payment Method</label>
          <select
            id="tx-payment"
            value={form.paymentMethod}
            onChange={(e) => set('paymentMethod', e.target.value)}
            className={inputClass}
          >
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="tx-desc" className={labelClass}>Description (optional)</label>
          <textarea
            id="tx-desc"
            rows={2}
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            placeholder="Any extra details…"
            className={`${inputClass} resize-none`}
          />
        </div>
      </div>

      <div className="flex gap-3">
        <button
          type="submit"
          className="flex-1 rounded-xl bg-lav-600 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-lav-700 hover:shadow-md sm:flex-none sm:px-8"
        >
          {editing ? 'Update Transaction' : 'Save Transaction'}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="rounded-xl border border-navy-200 px-5 py-2.5 text-sm font-semibold text-navy-600 transition-colors hover:bg-navy-100 dark:border-navy-600 dark:text-slate-300 dark:hover:bg-navy-800"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-sm">
      <div className="animate-fade-up max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl dark:bg-navy-900">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold">{title}</h3>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-navy-400 transition-colors hover:bg-navy-100 dark:hover:bg-navy-800"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
