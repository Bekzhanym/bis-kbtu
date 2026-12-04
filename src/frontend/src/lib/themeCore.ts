// Light/dark theme helpers (no React, so they are easy to test).
export type Theme = 'light' | 'dark'
export const THEME_KEY = 'fbt_theme'

/** A saved choice wins; without one the system setting decides. */
export function resolveTheme(saved: string | null, systemPrefersDark: boolean): Theme {
  if (saved === 'light' || saved === 'dark') return saved
  return systemPrefersDark ? 'dark' : 'light'
}

export const otherTheme = (t: Theme): Theme => (t === 'dark' ? 'light' : 'dark')

export function readSavedTheme(): string | null {
  try { return localStorage.getItem(THEME_KEY) } catch { return null }
}

export function saveTheme(t: Theme) {
  try { localStorage.setItem(THEME_KEY, t) } catch { /* storage unavailable */ }
}

export function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-color-scheme: dark)').matches
}

/** index.css switches all colours on :root[data-theme='dark'] */
export function applyTheme(t: Theme) {
  document.documentElement.setAttribute('data-theme', t)
}
