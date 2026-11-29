import { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  Download,
  Inbox,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { TransactionForm, Modal } from '@/components/TransactionForm';
import EmptyState from '@/components/EmptyState';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  formatCurrency,
  formatDate,
  type Transaction,
} from '@/types';
import { exportTransactionsCsv } from '@/utils/finance';

type SortKey = 'date' | 'amount' | 'title';

export default function Transactions() {
  const { transactions, deleteTransaction, showToast } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [type, setType] = useState<'all' | 'income' | 'expense'>('all');
  const [paymentMethod, setPaymentMethod] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<Transaction | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = transactions.filter((t) => {
      if (q) {
        const hay = `${t.title} ${t.category} ${t.paymentMethod} ${t.description ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (category !== 'all' && t.category !== category) return false;
      if (type !== 'all' && t.type !== type) return false;
      if (paymentMethod !== 'all' && t.paymentMethod !== paymentMethod) return false;
      if (startDate && t.date < startDate) return false;
      if (endDate && t.date > endDate) return false;
      return true;
    });
    rows.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'amount') cmp = a.amount - b.amount;
      else if (sortKey === 'title') cmp = a.title.localeCompare(b.title);
      else cmp = a.date.localeCompare(b.date);
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return rows;
  }, [transactions, search, category, type, paymentMethod, startDate, endDate, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir(key === 'title' ? 'asc' : 'desc');
    }
  };

  const handleExportCsv = () => {
    exportTransactionsCsv(filtered);
    showToast(`Exported ${filtered.length} transaction${filtered.length === 1 ? '' : 's'} to CSV`);
  };

  const hasFilters = Boolean(search || category !== 'all' || type !== 'all' || paymentMethod !== 'all' || startDate || endDate);
  const allCategories = [...new Set([...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES])];

  const totalIn = filtered.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalOut = filtered.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  const card = 'rounded-xl border border-slate-200/80 bg-white dark:border-[#1E2133] dark:bg-[#11131D]';
  const inputClass =
    'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-colors focus:border-lav-500 focus:ring-2 focus:ring-lav-500/20 dark:border-[#24283B] dark:bg-[#161826] dark:text-slate-100';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Transactions
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Showing <span className="font-mono font-medium tabular-nums">{filtered.length}</span> of{' '}
            <span className="font-mono font-medium tabular-nums">{transactions.length}</span> records
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-45 dark:border-[#24283B] dark:text-slate-200 dark:hover:bg-[#181A28] whitespace-nowrap"
          >
            <Download size={15} /> Export CSV
          </button>
          <button
            onClick={() => setAdding(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-lav-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-lav-700 whitespace-nowrap"
          >
            <Plus size={15} /> Add Transaction
          </button>
        </div>
      </div>

      {/* Filters toolbar */}
      <div className={`${card} p-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-slate-100 dark:border-[#1D2030]">
          {/* Type segmented filter */}
          <div className="flex rounded-lg bg-slate-100 p-0.5 dark:bg-[#161826]">
            {([
              ['all', 'All'],
              ['income', 'Income'],
              ['expense', 'Expenses'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setType(key)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  type === key
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#24283B] dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span>
              Inflow:{' '}
              <strong className="font-mono font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                +{formatCurrency(totalIn)}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Outflow:{' '}
              <strong className="font-mono font-semibold text-rose-600 tabular-nums dark:text-rose-400">
                −{formatCurrency(totalOut)}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Net:{' '}
              <strong className="font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                {formatCurrency(totalIn - totalOut)}
              </strong>
            </span>
            {hasFilters && (
              <button
                onClick={() => {
                  setSearch('');
                  setCategory('all');
                  setType('all');
                  setPaymentMethod('all');
                  setStartDate('');
                  setEndDate('');
                }}
                className="inline-flex items-center gap-1 font-semibold text-lav-600 hover:text-lav-700 dark:text-lav-400"
              >
                <X size={13} /> Reset
              </button>
            )}
          </div>
        </div>

        <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <div className="relative xl:col-span-2">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, category, or notes…"
              className={`${inputClass} w-full pl-9`}
            />
          </div>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass} aria-label="Filter by category">
            <option value="all">All categories</option>
            {allCategories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className={inputClass} aria-label="Filter by payment method">
            <option value="all">All payment methods</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="From date"
            title="From date"
            className={inputClass}
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="To date"
            title="To date"
            className={inputClass}
          />
        </div>
      </div>

      {/* Ledger table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={transactions.length === 0 ? 'No transactions recorded yet' : 'No matching transactions'}
          message={
            transactions.length === 0
              ? 'Add your first income or expense, or load sample transactions in Settings.'
              : 'Try broadening your search terms or clearing active filters.'
          }
          action={
            transactions.length === 0
              ? { label: 'Add transaction', onClick: () => setAdding(true) }
              : undefined
          }
        />
      ) : (
        <div className={`${card} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold text-slate-500 dark:border-[#1D2030] dark:bg-[#141624] dark:text-slate-400">
                  <th
                    className="cursor-pointer select-none px-5 py-3 transition-colors hover:text-lav-600 dark:hover:text-lav-400"
                    onClick={() => toggleSort('title')}
                  >
                    <span className="inline-flex items-center gap-1">
                      Transaction{' '}
                      <ArrowDownUp size={12} className={sortKey === 'title' ? 'text-lav-600 dark:text-lav-400' : 'opacity-50'} />
                    </span>
                  </th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Payment</th>
                  <th
                    className="cursor-pointer select-none px-5 py-3 transition-colors hover:text-lav-600 dark:hover:text-lav-400"
                    onClick={() => toggleSort('date')}
                  >
                    <span className="inline-flex items-center gap-1">
                      Date{' '}
                      <ArrowDownUp size={12} className={sortKey === 'date' ? 'text-lav-600 dark:text-lav-400' : 'opacity-50'} />
                    </span>
                  </th>
                  <th
                    className="cursor-pointer select-none px-5 py-3 text-right transition-colors hover:text-lav-600 dark:hover:text-lav-400"
                    onClick={() => toggleSort('amount')}
                  >
                    <span className="inline-flex items-center gap-1">
                      Amount{' '}
                      <ArrowDownUp size={12} className={sortKey === 'amount' ? 'text-lav-600 dark:text-lav-400' : 'opacity-50'} />
                    </span>
                  </th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-[#1D2030]">
                {filtered.map((t) => (
                  <tr
                    key={t.id}
                    className="transition-colors hover:bg-slate-50/80 dark:hover:bg-[#161826]"
                  >
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-900 dark:text-slate-100">{t.title}</p>
                      {t.description && (
                        <p className="max-w-[260px] truncate text-xs text-slate-500 dark:text-slate-400">
                          {t.description}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3 text-xs font-medium text-slate-700 dark:text-slate-300">
                      {t.category}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
                      {t.paymentMethod}
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {formatDate(t.date)}
                    </td>
                    <td
                      className={`px-5 py-3 text-right font-mono text-sm font-semibold tabular-nums ${
                        t.type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {t.type === 'income' ? '+' : '−'}
                      {formatCurrency(t.amount)}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => setEditing(t)}
                          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-lav-500/12 hover:text-lav-600 dark:hover:text-lav-400"
                          aria-label={`Edit ${t.title}`}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => setDeleting(t)}
                          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-500/12 hover:text-rose-600 dark:hover:text-rose-400"
                          aria-label={`Delete ${t.title}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {editing && (
        <Modal title="Edit Transaction" onClose={() => setEditing(null)}>
          <TransactionForm editing={editing} onDone={() => setEditing(null)} />
        </Modal>
      )}

      {adding && (
        <Modal title="Add Transaction" onClose={() => setAdding(false)}>
          <TransactionForm onDone={() => setAdding(false)} />
        </Modal>
      )}

      {deleting && (
        <Modal title="Delete Transaction" onClose={() => setDeleting(null)}>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Delete <strong className="font-semibold text-slate-900 dark:text-white">{deleting.title}</strong> (
            <span className="font-mono tabular-nums">{formatCurrency(deleting.amount)}</span>)? This cannot be undone.
          </p>
          <div className="mt-5 flex gap-3">
            <button
              onClick={() => {
                deleteTransaction(deleting.id);
                setDeleting(null);
              }}
              className="rounded-lg bg-rose-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-700"
            >
              Delete
            </button>
            <button
              onClick={() => setDeleting(null)}
              className="rounded-lg border border-slate-200 px-5 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100 dark:border-[#24283B] dark:text-slate-300 dark:hover:bg-[#181A28]"
            >
              Cancel
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
