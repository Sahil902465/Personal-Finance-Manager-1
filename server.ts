import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const MODEL_NAME = 'gemini-4-hydrogen';

const VALID_EXPENSE_CATEGORIES = [
  'Food',
  'Shopping',
  'Transportation',
  'Education',
  'Entertainment',
  'Healthcare',
  'Bills',
  'Other',
];

const VALID_INCOME_CATEGORIES = [
  'Salary',
  'Freelancing',
  'Business',
  'Pocket Money',
  'Other',
];

interface SanitizedTransaction {
  title: string;
  amount: number;
  type: 'income' | 'expense';
  category: string;
  date: string;
  paymentMethod: string;
  description: string;
}

interface SanitizedGoal {
  name: string;
  targetAmount: number;
  savedAmount: number;
}

interface SanitizedContext {
  transactions: SanitizedTransaction[];
  budgetLimit: number;
  categoryBudgets: Record<string, number>;
  goals: SanitizedGoal[];
  selectedMonth: string;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function clampString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeFiniteNumber(val: unknown, fallback = 0): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0 || n > 1_000_000_000) return fallback;
  return Math.round(n * 100) / 100;
}

function sanitizeContext(body: unknown): SanitizedContext {
  const data = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>;

  const rawTx = Array.isArray(data.transactions) ? data.transactions.slice(0, 500) : [];
  const transactions: SanitizedTransaction[] = [];
  for (const item of rawTx) {
    if (typeof item !== 'object' || item === null) continue;
    const t = item as Record<string, unknown>;
    const type = t.type === 'income' ? 'income' : t.type === 'expense' ? 'expense' : null;
    const amount = sanitizeFiniteNumber(t.amount, -1);
    const date = clampString(t.date, 10);
    if (!type || amount <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    transactions.push({
      title: clampString(t.title, 120) || 'Untitled',
      amount,
      type,
      category: clampString(t.category, 40) || 'Other',
      date,
      paymentMethod: clampString(t.paymentMethod, 40) || 'Other',
      description: clampString(t.description, 200),
    });
  }

  const budgetLimit = sanitizeFiniteNumber(data.budgetLimit, 20000);

  const categoryBudgets: Record<string, number> = {};
  if (typeof data.categoryBudgets === 'object' && data.categoryBudgets !== null) {
    for (const [k, v] of Object.entries(data.categoryBudgets as Record<string, unknown>)) {
      const cat = clampString(k, 40);
      const val = sanitizeFiniteNumber(v, 0);
      if (cat && val > 0) categoryBudgets[cat] = val;
    }
  }

  const rawGoals = Array.isArray(data.goals) ? data.goals.slice(0, 50) : [];
  const goals: SanitizedGoal[] = [];
  for (const item of rawGoals) {
    if (typeof item !== 'object' || item === null) continue;
    const g = item as Record<string, unknown>;
    const name = clampString(g.name, 100);
    const targetAmount = sanitizeFiniteNumber(g.targetAmount, 0);
    const savedAmount = sanitizeFiniteNumber(g.savedAmount, 0);
    if (name && targetAmount > 0) {
      goals.push({ name, targetAmount, savedAmount });
    }
  }

  const monthRaw = clampString(data.selectedMonth, 7);
  const selectedMonth = /^\d{4}-\d{2}$/.test(monthRaw)
    ? monthRaw
    : new Date().toISOString().slice(0, 7);

  return { transactions, budgetLimit, categoryBudgets, goals, selectedMonth };
}

function buildFinancialBrief(ctx: SanitizedContext): string {
  const { transactions, budgetLimit, categoryBudgets, goals, selectedMonth } = ctx;

  if (transactions.length === 0) {
    return JSON.stringify({
      status: 'NO_TRANSACTIONS',
      selectedMonth,
      budgetLimit,
      categoryBudgets,
      goals,
      note: 'User currently has 0 recorded transactions.',
    });
  }

  let totalIncome = 0;
  let totalExpense = 0;
  const byMonth: Record<string, { income: number; expense: number; count: number }> = {};
  const monthCategories: Record<string, number> = {};
  const allExpenseCategories: Record<string, number> = {};
  let selectedIncome = 0;
  let selectedExpense = 0;
  let selectedCount = 0;

  for (const t of transactions) {
    const m = t.date.slice(0, 7);
    if (!byMonth[m]) byMonth[m] = { income: 0, expense: 0, count: 0 };
    byMonth[m].count += 1;
    if (t.type === 'income') {
      totalIncome += t.amount;
      byMonth[m].income += t.amount;
      if (m === selectedMonth) {
        selectedIncome += t.amount;
        selectedCount += 1;
      }
    } else {
      totalExpense += t.amount;
      byMonth[m].expense += t.amount;
      allExpenseCategories[t.category] = (allExpenseCategories[t.category] ?? 0) + t.amount;
      if (m === selectedMonth) {
        selectedExpense += t.amount;
        selectedCount += 1;
        monthCategories[t.category] = (monthCategories[t.category] ?? 0) + t.amount;
      }
    }
  }

  const sortedMonths = Object.entries(byMonth)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-12)
    .map(([month, stats]) => ({
      month,
      income: Math.round(stats.income),
      expense: Math.round(stats.expense),
      savings: Math.round(stats.income - stats.expense),
      count: stats.count,
    }));

  const recentTransactions = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 35)
    .map((t) => ({
      date: t.date,
      title: t.title,
      type: t.type,
      category: t.category,
      amount: t.amount,
      paymentMethod: t.paymentMethod,
    }));

  // Simple historical monthly average for forecast grounding
  const expenseMonths = sortedMonths.filter((m) => m.expense > 0);
  const avgMonthlyExpense =
    expenseMonths.length > 0
      ? Math.round(expenseMonths.reduce((s, m) => s + m.expense, 0) / expenseMonths.length)
      : 0;

  return JSON.stringify({
    currency: 'INR (₹)',
    selectedMonth,
    overallTotals: {
      income: Math.round(totalIncome),
      expense: Math.round(totalExpense),
      netBalance: Math.round(totalIncome - totalExpense),
      transactionCount: transactions.length,
    },
    selectedMonthTotals: {
      income: Math.round(selectedIncome),
      expense: Math.round(selectedExpense),
      savings: Math.round(selectedIncome - selectedExpense),
      savingsRatePct:
        selectedIncome > 0
          ? Math.round(((selectedIncome - selectedExpense) / selectedIncome) * 100)
          : 0,
      budgetLimit,
      budgetUsedPct: budgetLimit > 0 ? Math.round((selectedExpense / budgetLimit) * 100) : 0,
      budgetRemaining: Math.round(budgetLimit - selectedExpense),
      transactionCount: selectedCount,
      expensesByCategory: monthCategories,
    },
    allTimeExpensesByCategory: allExpenseCategories,
    categoryBudgets,
    monthlyHistory: sortedMonths,
    avgMonthlyExpense,
    savingsGoals: goals,
    recentTransactions,
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const status = (err as { status?: number })?.status;
      if (status && status >= 400 && status < 500 && status !== 429) {
        throw err;
      }
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 500 * attempt));
      }
    }
  }
  throw lastErr;
}

function handleGeminiError(res: Response, err: unknown): void {
  const status = (err as { status?: number })?.status;
  const rawMessage = err instanceof Error ? err.message : 'Unexpected AI service error';

  if (status === 401 || status === 403 || rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
    res.status(403).json({
      error: 'Gemini API authentication failed. Please check your GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    res.status(429).json({
      error: 'Gemini API rate limit reached. Please wait a moment and try again, or check your quota in Settings > Secrets.',
    });
    return;
  }
  res.status(502).json({
    error: 'Unable to reach the Gemini AI service right now. Please try again shortly.',
  });
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  // 1. AI Finance Assistant Chat
  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to enable AI features.',
      });
      return;
    }

    const body = (typeof req.body === 'object' && req.body !== null ? req.body : {}) as Record<string, unknown>;
    const rawMessages = Array.isArray(body.messages) ? body.messages : [];
    const messages = rawMessages
      .slice(-14)
      .map((m) => {
        const obj = (typeof m === 'object' && m !== null ? m : {}) as Record<string, unknown>;
        return {
          role: obj.role === 'assistant' ? 'model' : 'user',
          text: clampString(obj.content, 2000),
        };
      })
      .filter((m) => m.text.length > 0);

    if (messages.length === 0) {
      res.status(400).json({ error: 'Please provide a message to send to the AI assistant.' });
      return;
    }

    const ctx = sanitizeContext(body);
    const brief = buildFinancialBrief(ctx);

    const systemInstruction = `You are ExpenseWise AI, a calm, analytical, trustworthy personal finance advisor.
STRICT GROUNDING RULES:
1. Base EVERY number, category, date, and transaction reference strictly on the JSON financial snapshot provided below.
2. NEVER fabricate, estimate without labeling, or invent transactions, balances, income, or expenses that are not in the data.
3. If the user has 0 transactions or lacks data for a requested timeframe, state that clearly and offer practical guidance on what to log.
4. Format currency in Indian Rupees (₹) with commas matching the user's data.
5. Keep answers concise, structured with short paragraphs or clean bullet points, and directly actionable. Avoid fluff or hype.

USER FINANCIAL SNAPSHOT (AUTHORITATIVE DATA):
${brief}`;

    try {
      const contents = messages.map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      }));

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents,
          config: {
            systemInstruction,
          },
        })
      );

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'Gemini returned an empty response. Please try again.' });
        return;
      }

      res.json({ reply });
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 2. AI Monthly Summary, Spending Insights, Budget Recommendations & Forecast Commentary
  app.post('/api/ai/insights', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to generate AI insights.',
      });
      return;
    }

    const ctx = sanitizeContext(req.body);
    if (ctx.transactions.length === 0) {
      res.status(400).json({
        error: 'Add at least one transaction before generating AI financial insights.',
      });
      return;
    }

    const brief = buildFinancialBrief(ctx);

    const systemInstruction = `You are ExpenseWise AI, a precision personal finance analyst.
Analyze the user's ACTUAL financial snapshot in JSON and return structured JSON matching the schema.
STRICT RULES:
- Use ONLY real numbers from the user's financial snapshot. Never fabricate figures, dates, or transactions.
- Currency is Indian Rupees (₹).
- Keep every summary and insight specific, grounded in real category totals, budget percentages, and historical trends.
- For budgetRecommendations, suggest practical monthly rupee limits for categories that appear in the user's real expenses (using exact category names from the data).`;

    try {
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Generate a monthly financial summary, 3 to 4 spending insights, 3 to 4 actionable budget recommendations, and a concise forecast commentary for month ${ctx.selectedMonth} based strictly on this real user data:\n${brief}`,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                monthlySummary: {
                  type: Type.STRING,
                  description: '2-3 sentence executive summary of the selected month citing exact income, expense, savings, and budget utilization from the data.',
                },
                highlights: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '3 concise factual bullet takeaways from the selected month.',
                },
                spendingInsights: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      detail: { type: Type.STRING },
                      category: { type: Type.STRING },
                      impact: { type: Type.STRING, description: 'One of: positive, warning, neutral' },
                    },
                  },
                },
                budgetRecommendations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      category: { type: Type.STRING },
                      currentSpend: { type: Type.NUMBER },
                      suggestedLimit: { type: Type.NUMBER },
                      rationale: { type: Type.STRING },
                    },
                  },
                },
                forecastCommentary: {
                  type: Type.STRING,
                  description: '2-3 sentence commentary on expense trajectory based on historical monthly data and average monthly spend.',
                },
              },
            },
          },
        })
      );

      const raw = response.text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'Gemini returned an empty insights response.' });
        return;
      }

      const parsed = JSON.parse(raw);
      res.json({
        generatedAt: new Date().toISOString(),
        selectedMonth: ctx.selectedMonth,
        ...parsed,
      });
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 3. Smart Transaction Categorization with Gemini
  app.post('/api/ai/categorize', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets to use AI categorization.',
      });
      return;
    }

    const body = (typeof req.body === 'object' && req.body !== null ? req.body : {}) as Record<string, unknown>;
    const title = clampString(body.title, 120);
    const description = clampString(body.description, 240);
    const type = body.type === 'income' ? 'income' : 'expense';
    const amount = sanitizeFiniteNumber(body.amount, 0);

    if (!title) {
      res.status(400).json({ error: 'Enter a transaction title first so AI can categorize it.' });
      return;
    }

    const allowed = type === 'income' ? VALID_INCOME_CATEGORIES : VALID_EXPENSE_CATEGORIES;

    try {
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Classify this ${type} transaction into exactly one category from [${allowed.join(', ')}].
Title: "${title}"
Description: "${description || 'None'}"
Amount: ${amount > 0 ? `₹${amount}` : 'Not provided'}`,
          config: {
            systemInstruction:
              'You are a financial transaction classifier. Always pick the single most accurate category from the provided list and give a brief 1-sentence reason.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                category: { type: Type.STRING },
                confidence: { type: Type.STRING, description: 'One of: high, medium, low' },
                reason: { type: Type.STRING },
              },
            },
          },
        })
      );

      const raw = response.text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'Gemini returned an empty categorization response.' });
        return;
      }
      const parsed = JSON.parse(raw) as { category?: string; confidence?: string; reason?: string };
      const matched = allowed.find((c) => c.toLowerCase() === String(parsed.category ?? '').toLowerCase()) ?? 'Other';

      res.json({
        category: matched,
        confidence: parsed.confidence === 'high' || parsed.confidence === 'low' ? parsed.confidence : 'medium',
        reason: clampString(parsed.reason, 180) || `Matched to ${matched} based on title context.`,
      });
    } catch (err) {
      handleGeminiError(res, err);
    }
  });

  // 404 for unknown API routes (Express 5 compatible)
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found' });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ExpenseWise server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ExpenseWise server:', err);
  process.exit(1);
});
