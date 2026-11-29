import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Info,
  Loader2,
  RefreshCw,
  Send,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import EmptyState from '@/components/EmptyState';
import {
  currentMonth,
  formatCurrency,
  monthName,
  type AiInsightsReport,
  type ChatMessage,
} from '@/types';
import { fetchAiInsights, sendAiChat } from '@/utils/aiClient';
import { computeExpenseForecast } from '@/utils/finance';

const QUICK_PROMPTS = [
  'Analyze my spending this month and highlight my top 3 expenses.',
  'Where can I realistically reduce expenses by 15% based on my data?',
  'Review my monthly budget and category limits — are they realistic?',
  'How long will it take to fund my current savings goals at my current pace?',
];

function renderSafeLines(text: string) {
  return text.split('\n').map((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={i} className="h-2" />;
    const isBullet = /^[-*•]\s+/.test(trimmed);
    const cleaned = trimmed.replace(/^[-*•]\s+/, '').replace(/\*\*(.*?)\*\*/g, '$1');
    if (isBullet) {
      return (
        <div key={i} className="flex items-start gap-2 pl-1">
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-lav-500" />
          <span>{cleaned}</span>
        </div>
      );
    }
    return <p key={i}>{cleaned}</p>;
  });
}

export default function AiAdvisor() {
  const {
    transactions,
    budgetLimit,
    categoryBudgets,
    goals,
    setCategoryBudget,
    showToast,
  } = useApp();

  const [selectedMonth, setSelectedMonth] = useState(currentMonth());

  // Insights state
  const [report, setReport] = useState<AiInsightsReport | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [insightsError, setInsightsError] = useState('');
  const [appliedCategories, setAppliedCategories] = useState<Record<string, boolean>>({});

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [prompt, setPrompt] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState('');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, chatLoading]);

  const availableMonths = useMemo(() => {
    const set = new Set<string>([currentMonth()]);
    for (const t of transactions) {
      if (t.date.length >= 7) set.add(t.date.slice(0, 7));
    }
    return [...set].sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  const forecast = useMemo(() => computeExpenseForecast(transactions), [transactions]);

  const buildPayload = () => ({
    transactions,
    budgetLimit,
    categoryBudgets,
    goals,
    selectedMonth,
  });

  const handleGenerateInsights = async () => {
    setInsightsLoading(true);
    setInsightsError('');
    try {
      const data = await fetchAiInsights(buildPayload());
      setReport(data);
      setAppliedCategories({});
      showToast('AI financial report updated');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate AI insights right now.';
      setInsightsError(msg);
    } finally {
      setInsightsLoading(false);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? prompt).trim();
    if (!content || chatLoading) return;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content,
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setPrompt('');
    setChatError('');
    setChatLoading(true);

    try {
      const { reply } = await sendAiChat(
        nextHistory.map((m) => ({ role: m.role, content: m.content })),
        buildPayload()
      );
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          content: reply,
          timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to reach AI Advisor.';
      setChatError(msg);
    } finally {
      setChatLoading(false);
    }
  };

  const onChatSubmit = (e: FormEvent) => {
    e.preventDefault();
    void handleSendMessage();
  };

  const applyRecommendation = (category: string, suggestedLimit: number) => {
    if (!Number.isFinite(suggestedLimit) || suggestedLimit <= 0) return;
    setCategoryBudget(category, suggestedLimit);
    setAppliedCategories((prev) => ({ ...prev, [category]: true }));
  };

  const card = 'rounded-xl border border-slate-200/80 bg-white p-5 dark:border-[#1E2133] dark:bg-[#11131D]';

  if (transactions.length === 0) {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          AI Financial Advisor
        </h1>
        <EmptyState
          icon={Bot}
          title="Add transactions to activate AI insights"
          message="ExpenseWise AI analyzes your real transactions, budgets, and savings goals without ever fabricating data. Add an entry or load sample data in Settings first."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            AI Financial Advisor
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Grounded strictly in your {transactions.length} recorded transactions, active budgets, and savings goals
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            aria-label="Select month for AI summary"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-900 outline-none focus:border-lav-500 dark:border-[#24283B] dark:bg-[#161826] dark:text-slate-100"
          >
            {availableMonths.map((m) => (
              <option key={m} value={m}>
                {monthName(m)}
              </option>
            ))}
          </select>
          <button
            onClick={handleGenerateInsights}
            disabled={insightsLoading}
            className="inline-flex items-center gap-2 rounded-lg bg-lav-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-lav-700 disabled:opacity-60 whitespace-nowrap"
          >
            {insightsLoading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
            {report ? 'Refresh AI Report' : 'Generate Monthly Report'}
          </button>
        </div>
      </div>

      {/* Main 2-column desktop workspace */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left column: Structured AI Monthly Report, Insights, Budget Recs, Forecast */}
        <div className="space-y-5 xl:col-span-7">
          {insightsError && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/8 px-4 py-3 text-sm text-rose-700 dark:text-rose-300">
              <AlertTriangle size={17} className="mt-0.5 shrink-0" />
              <span>{insightsError}</span>
            </div>
          )}

          {!report && !insightsLoading && (
            <div className={`${card} py-10 text-center`}>
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-lav-600/12 text-lav-600 dark:bg-lav-500/15 dark:text-lav-400">
                <Sparkles size={20} />
              </div>
              <h2 className="mt-3.5 font-display text-base font-semibold text-slate-900 dark:text-white">
                Monthly Financial Briefing for {monthName(selectedMonth)}
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Generate a structured Gemini analysis covering your monthly financial summary, real spending patterns, category budget recommendations, and expense forecast commentary.
              </p>
              <button
                onClick={handleGenerateInsights}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-lav-600 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-lav-700"
              >
                <Sparkles size={14} /> Generate AI Report
              </button>
            </div>
          )}

          {insightsLoading && (
            <div className={`${card} space-y-4`}>
              <div className="flex items-center gap-2 text-sm font-medium text-lav-600 dark:text-lav-400">
                <Loader2 size={16} className="animate-spin" />
                Analyzing {transactions.length} transactions for {monthName(selectedMonth)}…
              </div>
              <div className="space-y-2.5 animate-pulse">
                <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-[#1B1E2E]" />
                <div className="h-4 w-full rounded bg-slate-200 dark:bg-[#1B1E2E]" />
                <div className="h-4 w-5/6 rounded bg-slate-200 dark:bg-[#1B1E2E]" />
              </div>
            </div>
          )}

          {report && !insightsLoading && (
            <>
              {/* Monthly Summary */}
              <div className={card}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    AI Monthly Summary · {monthName(report.selectedMonth)}
                  </h2>
                  <button
                    onClick={handleGenerateInsights}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-lav-600 dark:text-slate-400 dark:hover:text-lav-400"
                    title="Regenerate report"
                  >
                    <RefreshCw size={13} /> Refresh
                  </button>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {report.monthlySummary}
                </p>
                {report.highlights && report.highlights.length > 0 && (
                  <ul className="mt-4 space-y-2 border-t border-slate-100 pt-3.5 text-xs text-slate-600 dark:border-[#1D2030] dark:text-slate-400">
                    {report.highlights.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-lav-500" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Spending Insights */}
              {report.spendingInsights && report.spendingInsights.length > 0 && (
                <div className={card}>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    Spending Insights
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Observed patterns from your actual ledger history
                  </p>
                  <div className="mt-4 divide-y divide-slate-100 dark:divide-[#1D2030]">
                    {report.spendingInsights.map((ins, idx) => {
                      const impactMeta =
                        ins.impact === 'positive'
                          ? { label: 'Healthy', cls: 'text-emerald-600 dark:text-emerald-400', Icon: CheckCircle2 }
                          : ins.impact === 'warning'
                            ? { label: 'Attention', cls: 'text-amber-600 dark:text-amber-400', Icon: AlertTriangle }
                            : { label: 'Observation', cls: 'text-slate-500 dark:text-slate-400', Icon: Info };
                      return (
                        <div key={idx} className="py-3.5 first:pt-0 last:pb-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {ins.title}
                            </p>
                            <span className={`inline-flex items-center gap-1 text-xs font-medium ${impactMeta.cls}`}>
                              <impactMeta.Icon size={13} />
                              {impactMeta.label} · {ins.category}
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                            {ins.detail}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Budget Recommendations with one-click Apply */}
              {report.budgetRecommendations && report.budgetRecommendations.length > 0 && (
                <div className={card}>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    Budget Recommendations
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Suggested monthly category limits — apply directly to your Budget tracker
                  </p>
                  <div className="mt-4 divide-y divide-slate-100 dark:divide-[#1D2030]">
                    {report.budgetRecommendations.map((rec, idx) => {
                      const applied = appliedCategories[rec.category];
                      return (
                        <div
                          key={`${rec.category}-${idx}`}
                          className="flex flex-wrap items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-sm">
                              <span className="font-semibold text-slate-900 dark:text-slate-100">
                                {rec.category}
                              </span>
                              <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                                Current {formatCurrency(rec.currentSpend)} → Suggested{' '}
                                <strong className="font-semibold text-lav-600 dark:text-lav-400">
                                  {formatCurrency(rec.suggestedLimit)}
                                </strong>
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{rec.rationale}</p>
                          </div>
                          <button
                            onClick={() => applyRecommendation(rec.category, rec.suggestedLimit)}
                            disabled={applied}
                            className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                              applied
                                ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                : 'border border-slate-200 text-slate-700 hover:border-lav-500/50 hover:text-lav-600 dark:border-[#24283B] dark:text-slate-200 dark:hover:border-lav-500/50 dark:hover:text-lav-300'
                            }`}
                          >
                            {applied ? <Check size={13} /> : null}
                            {applied ? 'Applied' : 'Apply Limit'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Forecast Commentary */}
              {report.forecastCommentary && (
                <div className={card}>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                      Expense Forecast Outlook
                    </h2>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums text-lav-600 dark:text-lav-400">
                      <TrendingUp size={14} /> Next mo est. {formatCurrency(forecast.nextMonthForecast)}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {report.forecastCommentary}
                  </p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right column: Interactive Gemini Finance Assistant Chat */}
        <div className={`${card} flex h-[640px] flex-col xl:col-span-5`}>
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5 dark:border-[#1D2030]">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-lav-600/12 text-lav-600 dark:bg-lav-500/15 dark:text-lav-400">
                <Bot size={17} />
              </div>
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  ExpenseWise Assistant
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Ask questions about your transactions, budgets &amp; goals
                </p>
              </div>
            </div>
            {messages.length > 0 && (
              <button
                onClick={() => {
                  setMessages([]);
                  setChatError('');
                }}
                className="text-xs font-medium text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                Clear chat
              </button>
            )}
          </div>

          {/* Messages scroll area */}
          <div className="flex-1 space-y-4 overflow-y-auto py-4 pr-1">
            {messages.length === 0 ? (
              <div className="space-y-4 py-4">
                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Start a conversation grounded in your real ExpenseWise data. Try one of these questions:
                </p>
                <div className="space-y-2">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      onClick={() => void handleSendMessage(q)}
                      disabled={chatLoading}
                      className="block w-full rounded-lg border border-slate-200/80 px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 transition-colors hover:border-lav-500/40 hover:bg-slate-50 dark:border-[#222538] dark:text-slate-300 dark:hover:border-lav-500/40 dark:hover:bg-[#161826]"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed space-y-1.5 ${
                      m.role === 'user'
                        ? 'bg-lav-600 text-white'
                        : 'border border-slate-200/80 bg-slate-50 text-slate-800 dark:border-[#222538] dark:bg-[#161826] dark:text-slate-200'
                    }`}
                  >
                    {m.role === 'user' ? m.content : renderSafeLines(m.content)}
                  </div>
                  <span className="mt-1 font-mono text-[10px] text-slate-400 dark:text-slate-500">
                    {m.role === 'user' ? 'You' : 'ExpenseWise AI'} · {m.timestamp}
                  </span>
                </div>
              ))
            )}

            {chatLoading && (
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <Loader2 size={14} className="animate-spin text-lav-500" />
                Reviewing your financial data…
              </div>
            )}

            {chatError && (
              <div className="rounded-lg border border-rose-500/30 bg-rose-500/8 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                {chatError}
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input composer */}
          <form
            onSubmit={onChatSubmit}
            className="mt-2 flex items-center gap-2 border-t border-slate-100 pt-3.5 dark:border-[#1D2030]"
          >
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ask about your spending, budget, or savings…"
              className="flex-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none transition-colors focus:border-lav-500 focus:ring-2 focus:ring-lav-500/20 dark:border-[#24283B] dark:bg-[#161826] dark:text-slate-100"
            />
            <button
              type="submit"
              disabled={chatLoading || !prompt.trim()}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-lav-600 text-white transition-colors hover:bg-lav-700 disabled:opacity-45"
            >
              <Send size={15} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
