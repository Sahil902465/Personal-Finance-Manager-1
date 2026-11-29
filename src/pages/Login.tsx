import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Bot,
  Eye,
  EyeOff,
  LogIn,
  ShieldCheck,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { authenticate, getUsers, registerUser } from '@/storage';

export default function Login({ onLogin }: { onLogin: (name: string, email: string) => void }) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const inputClass =
    'w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-colors focus:border-lav-500 focus:ring-2 focus:ring-lav-500/20 dark:border-[#24283B] dark:bg-[#161826] dark:text-slate-100';
  const labelClass = 'mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400';

  const switchMode = (m: 'login' | 'signup') => {
    setMode(m);
    setError('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const emailTrim = email.trim();
    if (!emailTrim || !/^\S+@\S+\.\S+$/.test(emailTrim)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (mode === 'signup') {
      if (!name.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (password !== confirm) {
        setError('Passwords do not match.');
        return;
      }
      const users = getUsers();
      if (users.some((u) => u.email === emailTrim.toLowerCase())) {
        setError('An account with this email already exists. Please sign in.');
        return;
      }
      const user = registerUser(name.trim(), emailTrim, password);
      onLogin(user.name, user.email);
      return;
    }

    const user = authenticate(emailTrim, password);
    if (!user) {
      setError('Incorrect email or password. If you are new, create an account first.');
      return;
    }
    onLogin(user.name, user.email);
  };

  const handleDemoAccess = () => {
    const demoEmail = 'demo@expensewise.app';
    const existing = getUsers().find((u) => u.email === demoEmail);
    if (existing) {
      onLogin(existing.name, existing.email);
      return;
    }
    const created = registerUser('Aarav Sharma', demoEmail, 'demo-workspace');
    onLogin(created.name, created.email);
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900 dark:bg-[#090A10] dark:text-slate-100">
      <div className="mx-auto grid min-h-screen max-w-6xl grid-cols-1 items-center gap-12 px-6 py-12 lg:grid-cols-12">
        {/* Left brand & value proposition */}
        <div className="space-y-8 lg:col-span-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lav-600 text-white shadow-sm">
              <Wallet size={20} />
            </div>
            <span className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              ExpenseWise
            </span>
          </div>

          <div className="space-y-3">
            <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
              Clarity over every rupee, budget, and savings milestone.
            </h1>
            <p className="max-w-lg text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Track cash flow with precision analytics, monitor category spending alerts, forecast upcoming expenses, and get grounded recommendations from Gemini AI.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-slate-200/80 pt-6 sm:grid-cols-3 dark:border-[#1D2030]">
            <div>
              <BarChart3 size={18} className="text-lav-600 dark:text-lav-400" />
              <p className="mt-2 font-display text-sm font-semibold text-slate-900 dark:text-white">
                Cash Flow &amp; Forecast
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Monthly, yearly, and trend-based projections
              </p>
            </div>
            <div>
              <Bot size={18} className="text-lav-600 dark:text-lav-400" />
              <p className="mt-2 font-display text-sm font-semibold text-slate-900 dark:text-white">
                Gemini AI Advisor
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Insights strictly grounded in your ledger
              </p>
            </div>
            <div>
              <ShieldCheck size={18} className="text-lav-600 dark:text-lav-400" />
              <p className="mt-2 font-display text-sm font-semibold text-slate-900 dark:text-white">
                Private by Design
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Data stays on your device with secure server AI
              </p>
            </div>
          </div>
        </div>

        {/* Right auth card */}
        <div className="lg:col-span-6 lg:pl-8">
          <div className="mx-auto w-full max-w-md rounded-xl border border-slate-200/80 bg-white p-6 sm:p-8 dark:border-[#1E2133] dark:bg-[#11131D]">
            {/* Mode toggle */}
            <div className="mb-6 grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1 dark:bg-[#161826]">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition-colors ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#24283B] dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <LogIn size={14} /> Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition-colors ${
                  mode === 'signup'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-[#24283B] dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <UserPlus size={14} /> Create Account
              </button>
            </div>

            {error && (
              <div className="mb-4 flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-500/8 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
                <AlertCircle size={15} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <label htmlFor="auth-name" className={labelClass}>
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      setError('');
                    }}
                    placeholder="e.g. Aarav Sharma"
                    className={inputClass}
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className={labelClass}>
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError('');
                  }}
                  placeholder="you@example.com"
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="auth-password" className={labelClass}>
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setError('');
                    }}
                    placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                    className={`${inputClass} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {mode === 'signup' && (
                <div>
                  <label htmlFor="auth-confirm" className={labelClass}>
                    Confirm Password
                  </label>
                  <input
                    id="auth-confirm"
                    type={showPassword ? 'text' : 'password'}
                    value={confirm}
                    onChange={(e) => {
                      setConfirm(e.target.value);
                      setError('');
                    }}
                    placeholder="Re-enter your password"
                    className={inputClass}
                  />
                </div>
              )}

              <button
                type="submit"
                className="w-full rounded-lg bg-lav-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-lav-700"
              >
                {mode === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs text-slate-400 dark:text-slate-500">
              <div className="h-px flex-1 bg-slate-200 dark:bg-[#1D2030]" />
              <span>or</span>
              <div className="h-px flex-1 bg-slate-200 dark:bg-[#1D2030]" />
            </div>

            <button
              type="button"
              onClick={handleDemoAccess}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-[#24283B] dark:text-slate-200 dark:hover:bg-[#181A28]"
            >
              Continue with Demo Account <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
