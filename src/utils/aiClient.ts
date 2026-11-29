import type {
  AiInsightsReport,
  CategorySuggestion,
  SavingsGoal,
  Transaction,
  TransactionType,
} from '@/types';

export interface FinancialPayload {
  transactions: Transaction[];
  budgetLimit: number;
  categoryBudgets: Record<string, number>;
  goals: SavingsGoal[];
  selectedMonth: string;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function checkAiHealth(): Promise<{ status: string; aiConfigured: boolean }> {
  const res = await fetch('/api/health');
  if (!res.ok) return { status: 'error', aiConfigured: false };
  return (await res.json()) as { status: string; aiConfigured: boolean };
}

export async function sendAiChat(
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  payload: FinancialPayload
): Promise<{ reply: string }> {
  return postJson<{ reply: string }>('/api/ai/chat', {
    messages,
    ...payload,
  });
}

export async function fetchAiInsights(payload: FinancialPayload): Promise<AiInsightsReport> {
  return postJson<AiInsightsReport>('/api/ai/insights', payload);
}

export async function requestAiCategorization(params: {
  title: string;
  description: string;
  amount: number;
  type: TransactionType;
}): Promise<CategorySuggestion> {
  const data = await postJson<{
    category: string;
    confidence: 'high' | 'medium' | 'low';
    reason: string;
  }>('/api/ai/categorize', params);
  return { ...data, source: 'ai' };
}
