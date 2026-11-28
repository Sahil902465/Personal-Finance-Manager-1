import { useState } from 'react';
import type { FormEvent } from 'react';
import { Wallet, Eye, EyeOff, LogIn, UserPlus, AlertCircle } from 'lucide-react';
import { authenticate, registerUser } from '@/storage';

export default function Login({ onLogin }: { onLogin: (name: string, email: string) => void }) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const inputClass =
    'w-full rounded-xl border border-navy-200 bg-white px-3.5 py-2.5 text-sm outline-none transition-colors focus:border-lav-500 focus:ring-2 focus:ring-lav-500/20 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-100';
  const labelClass = 'mb-1.5 block text-sm font-medium text-navy-700 dark:text-slate-300';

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
      const users = JSON.parse(localStorage.getItem('expensewise.users') ?? '[]') as { email: string }[];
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

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-navy-900 via-navy-950 to-lav-900 p-4">
      <div className="animate-fade-up w-full max-w-md">
        {/* brand */}
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-lav-500 text-white shadow-lg">
            <Wallet size={28} />
          </div>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-white">ExpenseWise</h1>
          <p className="mt-1 text-sm text-slate-300">Smart Expense Tracker — sign in to manage your money</p>
        </div>

        {/* card */}
        <div className="rounded-2xl bg-white p-6 shadow-xl sm:p-8 dark:bg-navy-900 dark:ring-1 dark:ring-navy-700/60">
          {/* tabs */}
          <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl bg-navy-100 p-1.5 dark:bg-navy-800">
            <button
              onClick={() => switchMode('login')}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition-all ${
                mode === 'login'
                  ? 'bg-white text-navy-900 shadow dark:bg-navy-600 dark:text-white'
                  : 'text-navy-500 hover:text-navy-800 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <LogIn size={15} /> Sign In
            </button>
            <button
              onClick={() => switchMode('signup')}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition-all ${
                mode === 'signup'
                  ? 'bg-white text-navy-900 shadow dark:bg-navy-600 dark:text-white'
                  : 'text-navy-500 hover:text-navy-800 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <UserPlus size={15} /> Sign Up
            </button>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:ring-rose-900">
              <AlertCircle size={16} className="mt-0.5 shrink-0" /> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-name" className={labelClass}>Full Name</label>
                <input
                  id="auth-name"
                  type="text"
                  value={name}
                  onChange={(e) => { setName(e.target.value); setError(''); }}
                  placeholder="e.g. Aarav Sharma"
                  className={inputClass}
                />
              </div>
            )}
            <div>
              <label htmlFor="auth-email" className={labelClass}>Email</label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(''); }}
                placeholder="you@example.com"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="auth-password" className={labelClass}>Password</label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                  placeholder={mode === 'signup' ? 'At least 6 characters' : 'Your password'}
                  className={`${inputClass} pr-11`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-navy-300 transition-colors hover:text-navy-500 dark:text-slate-500 dark:hover:text-slate-300"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-confirm" className={labelClass}>Confirm Password</label>
                <input
                  id="auth-confirm"
                  type={showPassword ? 'text' : 'password'}
                  value={confirm}
                  onChange={(e) => { setConfirm(e.target.value); setError(''); }}
                  placeholder="Re-enter your password"
                  className={inputClass}
                />
              </div>
            )}
            <button
              type="submit"
              className="w-full rounded-xl bg-lav-600 px-5 py-2.5 text-sm font-semibold text-white transition-all hover:bg-lav-700 hover:shadow-md"
            >
              {mode === 'login' ? 'Sign In to ExpenseWise' : 'Create My Account'}
            </button>
          </form>

          <p className="mt-4 text-center text-xs text-navy-400 dark:text-slate-500">
            {mode === 'login'
              ? 'New here? Switch to Sign Up and create your free account.'
              : 'Your data stays private on this device.'}
          </p>
        </div>
      </div>
    </div>
  );
}
