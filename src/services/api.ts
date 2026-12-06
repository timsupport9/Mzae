import { CURRENCY_OPTIONS, DEFAULT_CURRENCY, type CurrencyCode } from '../types';

const TOKEN_KEY = 'eh_token';
const REFRESH_KEY = 'eh_refresh';

export function getStoredTokens() {
  return {
    token: localStorage.getItem(TOKEN_KEY) || '',
    refresh: localStorage.getItem(REFRESH_KEY) || '',
  };
}

export function setStoredTokens(token: string, refresh?: string) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
}

export function clearStoredTokens() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

export async function api<T = any>(
  path: string,
  options: { method?: string; body?: any; headers?: Record<string, string> } = {}
): Promise<T> {
  const { token, refresh } = getStoredTokens();
  const headers: Record<string, string> = { ...(options.headers || {}) };
  if (token) headers.Authorization = `Bearer ${token}`;
  const isForm = options.body instanceof FormData;
  if (options.body !== undefined && !isForm && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const body =
    options.body !== undefined && !isForm && typeof options.body !== 'string'
      ? JSON.stringify(options.body)
      : options.body;

  let res = await fetch(`/api${path}`, {
    method: options.method || 'GET',
    headers,
    body,
  });

  if (res.status === 401 && refresh && path !== '/auth/refresh') {
    const r = await fetch('/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    });
    if (r.ok) {
      const next = await r.json();
      setStoredTokens(next.token, refresh);
      headers.Authorization = `Bearer ${next.token}`;
      res = await fetch(`/api${path}`, {
        method: options.method || 'GET',
        headers,
        body,
      });
    }
  }

  const ct = res.headers.get('content-type') || '';
  const payload = ct.includes('application/json') ? await res.json() : await res.text();
  if (!res.ok) {
    throw new Error(payload?.error || `Request failed (${res.status})`);
  }
  return payload as T;
}

export function downloadTextFile(filename: string, content: string, mime = 'text/csv;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const CURRENCY_KEY = 'eh_currency';

export function getActiveCurrency(): CurrencyCode {
  try {
    const saved = localStorage.getItem(CURRENCY_KEY) as CurrencyCode | null;
    if (saved && CURRENCY_OPTIONS.some((c) => c.code === saved)) {
      return saved;
    }
  } catch {
    // ignore storage failures
  }
  return DEFAULT_CURRENCY;
}

export function setActiveCurrency(code: CurrencyCode) {
  try {
    localStorage.setItem(CURRENCY_KEY, code);
  } catch {
    // ignore storage failures
  }
}

export function getCurrencyMeta(code?: CurrencyCode) {
  const target = code || getActiveCurrency();
  return CURRENCY_OPTIONS.find((c) => c.code === target) || CURRENCY_OPTIONS[0];
}

export function convertFromBaseUsd(value: number | string | undefined, currencyCode?: CurrencyCode): number {
  const raw = Number(value || 0);
  if (!Number.isFinite(raw)) return 0;
  const meta = getCurrencyMeta(currencyCode);
  const converted = raw * meta.rateFromUsd;
  return meta.decimals === 0 ? Math.round(converted) : Math.round(converted * 100) / 100;
}

export function getCurrencyPrefix(currencyCode?: CurrencyCode): string {
  const meta = getCurrencyMeta(currencyCode);
  return meta.code === 'USD' ? '$' : `${meta.symbol} `;
}

export function formatCurrency(value: number | string | undefined, currencyCode?: CurrencyCode) {
  const meta = getCurrencyMeta(currencyCode);
  const converted = convertFromBaseUsd(value, meta.code);
  const sign = converted < 0 ? '-' : '';
  const absVal = Math.abs(converted);
  const formatted = absVal.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: meta.decimals,
  });
  return meta.code === 'USD' ? `${sign}$${formatted}` : `${sign}${meta.symbol} ${formatted}`;
}

export function formatDate(value: string | undefined) {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}
