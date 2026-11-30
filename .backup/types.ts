export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string; // YYYY-MM-DD
  paymentMethod: string;
  description?: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  createdAt: string;
}

export interface BudgetAlert {
  id: string;
  scope: 'overall' | 'category';
  category?: string;
  severity: 'warning' | 'critical';
  title: string;
  message: string;
  percentUsed: number;
  spent: number;
  limit: number;
}

export interface AiSpendingInsight {
  title: string;
  detail: string;
  category: string;
  impact: 'positive' | 'warning' | 'neutral';
}

export interface AiBudgetRecommendation {
  category: string;
  currentSpend: number;
  suggestedLimit: number;
  rationale: string;
}

export interface AiInsightsReport {
  generatedAt: string;
  selectedMonth: string;
  monthlySummary: string;
  highlights: string[];
  spendingInsights: AiSpendingInsight[];
  budgetRecommendations: AiBudgetRecommendation[];
  forecastCommentary: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface CategorySuggestion {
  category: string;
  confidence: 'high' | 'medium' | 'low';
  reason: string;
  source: 'local' | 'ai';
}

export const EXPENSE_CATEGORIES = [
  'Food',
  'Shopping',
  'Transportation',
  'Education',
  'Entertainment',
  'Healthcare',
  'Bills',
  'Other',
];

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelancing',
  'Business',
  'Pocket Money',
  'Other',
];

export const PAYMENT_METHODS = ['Cash', 'UPI', 'Debit Card', 'Credit Card', 'Net Banking', 'Bank Transfer'];

export const CATEGORY_COLORS: Record<string, string> = {
  Food: '#f59e0b',
  Shopping: '#8b5cf6',
  Transportation: '#3b82f6',
  Education: '#10b981',
  Entertainment: '#ec4899',
  Healthcare: '#f43f5e',
  Bills: '#06b6d4',
  Other: '#64748b',
  Salary: '#10b981',
  Freelancing: '#3b82f6',
  Business: '#8b5cf6',
  'Pocket Money': '#f59e0b',
};

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCompactCurrency(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '−' : '';
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(1)}L`;
  if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(abs >= 10000 ? 0 : 1)}k`;
  return `${sign}₹${Math.round(abs)}`;
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function currentMonth(): string {
  return new Date().toISOString().slice(0, 7);
}

export function monthName(monthStr: string): string {
  const d = new Date(monthStr + '-01T00:00:00');
  return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export function shortMonthLabel(monthStr: string): string {
  const d = new Date(monthStr + '-01T00:00:00');
  return d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}
