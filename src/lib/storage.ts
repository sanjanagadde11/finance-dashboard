// Everything stays in the browser's localStorage. No server, no account.

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export function save<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage full or unavailable: the app still works for this session.
  }
}

export const KEYS = {
  transactions: 'fd.transactions',
  budgets: 'fd.budgets',
  rules: 'fd.rules',
  accounts: 'fd.accounts',
}
