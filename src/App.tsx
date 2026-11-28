import { useEffect, useState } from 'react';
import { AppProvider, useApp } from '@/context/AppContext';
import Sidebar from '@/components/Sidebar';
import Topbar from '@/components/Topbar';
import Toast from '@/components/Toast';
import Dashboard from '@/pages/Dashboard';
import AddTransaction from '@/pages/AddTransaction';
import Transactions from '@/pages/Transactions';
import Budget from '@/pages/Budget';
import Analytics from '@/pages/Analytics';
import SavingsGoals from '@/pages/SavingsGoals';
import Settings from '@/pages/Settings';
import Login from '@/pages/Login';
import {
  clearSession,
  ensureFreshInstall,
  getSession,
  makeSampleTransactions,
  markSeeded,
  save,
  setSession,
  type Session,
} from '@/storage';

function Shell({ session, onLogout }: { session: Session; onLogout: () => void }) {
  const { setUserName } = useApp();
  const [page, setPage] = useState<string>(() => window.location.hash.replace('#', '') || 'dashboard');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // sync the signed-in user's name into the profile section
  useEffect(() => {
    setUserName(session.name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.name]);

  useEffect(() => {
    window.location.hash = page;
  }, [page]);

  useEffect(() => {
    const onHash = () => setPage(window.location.hash.replace('#', '') || 'dashboard');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const pages: Record<string, React.ReactNode> = {
    dashboard: <Dashboard setPage={setPage} />,
    add: <AddTransaction />,
    transactions: <Transactions />,
    budget: <Budget />,
    analytics: <Analytics />,
    goals: <SavingsGoals />,
    settings: <Settings />,
  };
  const current = pages[page] ?? pages.dashboard;

  return (
    <div className="flex min-h-screen">
      <Sidebar
        page={page}
        setPage={setPage}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenu={() => setMobileOpen(true)} onLogout={onLogout} />
        <main key={page} className="animate-fade-up flex-1 p-4 sm:p-6">
          {current}
        </main>
        <footer className="px-6 pb-5 text-center text-xs text-navy-300 dark:text-slate-600">
          ExpenseWise — Smart Expense Tracker · Signed in as {session.email}
        </footer>
      </div>
      <Toast />
    </div>
  );
}

export default function App() {
  const [session, setSessionState] = useState<Session | null>(() => getSession());

  // seed sample data once, on very first visit
  useState(() => {
    if (ensureFreshInstall()) {
      save('transactions', makeSampleTransactions());
      markSeeded();
    }
  });

  const handleLogin = (name: string, email: string) => {
    const s = { name, email };
    setSession({ name, email, passwordHash: '' });
    setSessionState(s);
  };

  const handleLogout = () => {
    clearSession();
    setSessionState(null);
  };

  return (
    <AppProvider>
      {session ? (
        <Shell key={session.email} session={session} onLogout={handleLogout} />
      ) : (
        <Login onLogin={handleLogin} />
      )}
    </AppProvider>
  );
}
