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
  formatCurrency,
  formatDate,
  type Transaction,
} from '@/types';

type SortKey = 'date' | 'amount';

export default function Transactions() {
  const { transactions, deleteTransaction } = useApp();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [type, setType] = useState('all');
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
      if (q && !t.title.toLowerCase().includes(q)) return false;
      if (category !== 'all' && t.category !== category) return false;
      if (type !== 'all' && t.type !== type) return false;
      if (startDate && t.date < startDate) return false;
      if (endDate && t.date > endDate) return false;
      return true;
    });
    rows.sort((a, b) => {
      const cmp = sortKey === 'amount' ? a.amount - b.amount : a.date.localeCompare(b.date);
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return rows;
  }, [transactions, search, category, type, startDate, endDate, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('desc');
    }
  };

  const exportCsv = () => {
    const header = 'Title,Amount,Type,Category,Date,Payment Method,Description';
    const escape = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const lines = filtered.map((t) =>
      [t.title, t.amount, t.type, t.category, t.date, t.paymentMethod, t.description ?? '']
        .map(escape)
        .join(',')
    );
    const blob = new Blob(['\uFEFF' + [header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'expensewise-transactions.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const hasFilters = search || category !== 'all' || type !== 'all' || startDate || endDate;
  const allCategories = [...INCOME_CATEGORIES.filter((c) => c !== 'Other'), ...EXPENSE_CATEGORIES.filter((c) => c !== 'Other')];
  const card = 'rounded-2xl bg-white p-5 shadow-card dark:bg-navy-900 dark:ring-1 dark:ring-navy-700/60';
  const inputClass =
    'rounded-xl border border-navy-200 bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-lav-500 focus:ring-2 focus:ring-lav-500/20 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-100';

  const totalIn = filtered.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalOut = filtered.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Transactions</h1>
          <p className="text-sm text-navy-400 dark:text-slate-400">
            {filtered.length} of {transactions.length} transactions
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="flex items-center gap-2 rounded-xl border border-navy-200 px-4 py-2.5 text-sm font-semibold text-navy-700 transition-colors hover:bg-navy-100 disabled:opacity-50 dark:border-navy-600 dark:text-slate-300 dark:hover:bg-navy-800"
          >
            <Download size={16} /> Export CSV
          </button>
          <button
            onClick={() => setAdding(true)}
            className="flex items-center gap-2 rounded-xl bg-lav-600 px-4 py-2.5 text-sm font-semibold text-white transition-all hover:bg-lav-700 hover:shadow-md"
          >
            <Plus size={16} /> Add
          </button>
        </div>
      </div>

      {/* filters */}
      <div className={card}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <div className="relative xl:col-span-2">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-300" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title…"
              className={`${inputClass} w-full pl-9`}
            />
          </div>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
            <option value="all">All categories</option>
            {allCategories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select value={type} onChange={(e) => setType(e.target.value)} className={inputClass}>
            <option value="all">All types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            title="From date"
            className={inputClass}
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            title="To date"
            className={inputClass}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-navy-400 dark:text-slate-500">
          <span>
            Showing: <span className="font-semibold text-emerald-600 dark:text-emerald-400">+{formatCurrency(totalIn)}</span>
            {' '}· <span className="font-semibold text-rose-600 dark:text-rose-400">−{formatCurrency(totalOut)}</span>
          </span>
          {hasFilters && (
            <button
              onClick={() => { setSearch(''); setCategory('all'); setType('all'); setStartDate(''); setEndDate(''); }}
              className="flex items-center gap-1 font-medium text-lav-600 hover:text-lav-800 dark:text-lav-300"
            >
              <X size={13} /> Clear filters
            </button>
          )}
        </div>
      </div>

      {/* table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={transactions.length === 0 ? 'No transactions yet' : 'No matching transactions'}
          message={
            transactions.length === 0
              ? 'Add your first transaction or load sample data from Settings to get started.'
              : 'Try changing your search or clearing the filters above.'
          }
        />
      ) : (
        <div className={`${card} overflow-hidden p-0`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-navy-100 text-xs uppercase tracking-wide text-navy-400 dark:border-navy-800 dark:text-slate-500">
                  <th className="px-5 py-3.5 font-semibold">Title</th>
                  <th className="px-5 py-3.5 font-semibold">Category</th>
                  <th className="px-5 py-3.5 font-semibold">Payment</th>
                  <th
                    className="cursor-pointer select-none px-5 py-3.5 font-semibold transition-colors hover:text-lav-600"
                    onClick={() => toggleSort('date')}
                  >
                    <span className="inline-flex items-center gap-1">
                      Date <ArrowDownUp size={12} className={sortKey === 'date' ? 'text-lav-600' : ''} />
                    </span>
                  </th>
                  <th
                    className="cursor-pointer select-none px-5 py-3.5 text-right font-semibold transition-colors hover:text-lav-600"
                    onClick={() => toggleSort('amount')}
                  >
                    <span className="inline-flex items-center gap-1">
                      Amount <ArrowDownUp size={12} className={sortKey === 'amount' ? 'text-lav-600' : ''} />
                    </span>
                  </th>
                  <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy-100 dark:divide-navy-800">
                {filtered.map((t) => (
                  <tr key={t.id} className="transition-colors hover:bg-lav-50/60 dark:hover:bg-navy-800/50">
                    <td className="px-5 py-3.5">
                      <p className="font-medium">{t.title}</p>
                      {t.description && (
                        <p className="max-w-[220px] truncate text-xs text-navy-400 dark:text-slate-500">{t.description}</p>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="inline-block rounded-full bg-lav-100 px-2.5 py-1 text-xs font-medium text-lav-700 dark:bg-navy-800 dark:text-lav-300">
                        {t.category}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-navy-500 dark:text-slate-400">{t.paymentMethod}</td>
                    <td className="px-5 py-3.5 text-navy-500 dark:text-slate-400">{formatDate(t.date)}</td>
                    <td
                      className={`px-5 py-3.5 text-right font-semibold ${
                        t.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {t.type === 'income' ? '+' : '−'} {formatCurrency(t.amount)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1">
                        <button
                          onClick={() => setEditing(t)}
                          className="rounded-lg p-2 text-navy-400 transition-colors hover:bg-lav-100 hover:text-lav-700 dark:hover:bg-navy-700 dark:hover:text-lav-300"
                          aria-label={`Edit ${t.title}`}
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => setDeleting(t)}
                          className="rounded-lg p-2 text-navy-400 transition-colors hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-navy-700 dark:hover:text-rose-400"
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

      {/* edit modal */}
      {editing && (
        <Modal title="Edit Transaction" onClose={() => setEditing(null)}>
          <TransactionForm
            editing={editing}
            onDone={() => setEditing(null)}
          />
        </Modal>
      )}

      {/* add modal */}
      {adding && (
        <Modal title="Add Transaction" onClose={() => setAdding(false)}>
          <TransactionForm onDone={() => setAdding(false)} />
        </Modal>
      )}

      {/* delete confirm */}
      {deleting && (
        <Modal title="Delete Transaction" onClose={() => setDeleting(null)}>
          <p className="text-sm text-navy-500 dark:text-slate-400">
            Are you sure you want to delete <span className="font-semibold text-navy-900 dark:text-white">{deleting.title}</span> ({formatCurrency(deleting.amount)})? This cannot be undone.
          </p>
          <div className="mt-5 flex gap-3">
            <button
              onClick={() => { deleteTransaction(deleting.id); setDeleting(null); }}
              className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-rose-700"
            >
              Delete
            </button>
            <button
              onClick={() => setDeleting(null)}
              className="rounded-xl border border-navy-200 px-5 py-2.5 text-sm font-semibold text-navy-600 transition-colors hover:bg-navy-100 dark:border-navy-600 dark:text-slate-300 dark:hover:bg-navy-800"
            >
              Cancel
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
