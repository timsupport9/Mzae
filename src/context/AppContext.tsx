import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, clearStoredTokens, getActiveCurrency, getStoredTokens, setActiveCurrency, setStoredTokens } from '../services/api';
import type { CurrencyCode, ToastItem, User } from '../types';
import { EH_CONFIG } from '../types';

interface AppContextValue {
  user: User | null;
  loadingAuth: boolean;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  toasts: ToastItem[];
  notify: (message: string, tone?: ToastItem['tone']) => void;
  login: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  notifications: any[];
  reloadNotifications: () => Promise<void>;
  dataVersion: number;
  bumpData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('eh_theme');
    return saved === 'dark' ? 'dark' : 'light';
  });
  const [currency, setCurrencyState] = useState<CurrencyCode>(() => getActiveCurrency());
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [activeTab, setActiveTabState] = useState<string>(() => localStorage.getItem('eh_tab') || 'overview');
  const [notifications, setNotifications] = useState<any[]>([]);
  const [dataVersion, setDataVersion] = useState(0);

  const setCurrency = useCallback((code: CurrencyCode) => {
    setActiveCurrency(code);
    setCurrencyState(code);
  }, []);

  const notify = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const setActiveTab = useCallback((tab: string) => {
    setActiveTabState(tab);
    localStorage.setItem('eh_tab', tab);
  }, []);

  const bumpData = useCallback(() => {
    setDataVersion((v) => v + 1);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      localStorage.setItem('eh_theme', next);
      return next;
    });
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    const acc = user?.accommodations;
    document.documentElement.classList.toggle('eh-readable-mode', Boolean(acc?.dyslexia_font));
    document.documentElement.classList.toggle('eh-high-contrast', Boolean(acc?.high_contrast));
  }, [user?.accommodations]);

  const reloadNotifications = useCallback(async () => {
    if (!getStoredTokens().token) return;
    try {
      const res = await api<{ notifications: any[] }>('/common/notifications');
      setNotifications(res.notifications || []);
    } catch {
      // ignore background poll failures
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const { token } = getStoredTokens();
    if (!token) {
      setUser(null);
      setLoadingAuth(false);
      return;
    }
    try {
      const res = await api<{ user: User }>('/auth/me');
      setUser(res.user);
      await reloadNotifications();
    } catch {
      clearStoredTokens();
      setUser(null);
    } finally {
      setLoadingAuth(false);
    }
  }, [reloadNotifications]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    if (!user) return;
    const timer = window.setInterval(() => {
      reloadNotifications();
    }, EH_CONFIG.POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [user, reloadNotifications]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api<{ token: string; refresh: string; user: User }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    setStoredTokens(res.token, res.refresh);
    setUser(res.user);
    setActiveTab('overview');
    await reloadNotifications();
    return res.user;
  }, [reloadNotifications, setActiveTab]);

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
    clearStoredTokens();
    setUser(null);
    setNotifications([]);
  }, []);

  return (
    <AppContext.Provider
      value={{
        user,
        loadingAuth,
        theme,
        toggleTheme,
        currency,
        setCurrency,
        toasts,
        notify,
        login,
        logout,
        refreshUser,
        activeTab,
        setActiveTab,
        notifications,
        reloadNotifications,
        dataVersion,
        bumpData,
      }}
    >
      {children}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-[120] flex flex-col gap-2 max-w-sm">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`px-4 py-2.5 rounded-lg border text-sm font-medium shadow-sm ${
                t.tone === 'error'
                  ? 'bg-red-600 text-white border-red-700'
                  : t.tone === 'success'
                  ? 'bg-emerald-600 text-white border-emerald-700'
                  : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-800 dark:border-slate-200'
              }`}
            >
              {t.message}
            </div>
          ))}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
