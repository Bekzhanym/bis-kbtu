// Dictionaries and helpers (no React). Missing keys fall back to Russian.
import { en } from './locales/en'
import { kk } from './locales/kk'
import { ru, type Key } from './locales/ru'

export { ru, type Key }
export type Lang = 'ru' | 'kk' | 'en'
export type Vars = Record<string, string | number>
export const LANGS: { code: Lang; label: string; locale: string }[] = [
  { code: 'ru', label: 'Рус', locale: 'ru-RU' },
  { code: 'kk', label: 'Қаз', locale: 'kk-KZ' },
  { code: 'en', label: 'Eng', locale: 'en-GB' },
]

export const DICTS: Record<Lang, Partial<Record<Key, string>>> = { ru, kk, en }
const STORAGE_KEY = 'fbt_lang'

function initialLang(): Lang {
  if (typeof window === 'undefined') return 'ru' // tests and other non-browser code
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved === 'ru' || saved === 'kk' || saved === 'en') return saved
  } catch { /* storage unavailable */ }
  const nav = navigator.language.slice(0, 2)
  return nav === 'kk' ? 'kk' : nav === 'en' ? 'en' : 'ru'
}

// Current language for code outside React (validation, warnings, API errors, month names)
let currentLang: Lang = initialLang()
export const getCurrentLang = () => currentLang
export function setCurrentLang(l: Lang) {
  currentLang = l
  try { localStorage.setItem(STORAGE_KEY, l) } catch { /* storage unavailable */ }
}
export const currentLocale = () => LANGS.find((l) => l.code === currentLang)!.locale

/** Fills {name} placeholders. */
export function fill(text: string, vars?: Vars): string {
  return vars ? text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : text
}

export function translate(lang: Lang, key: Key, vars?: Vars): string {
  return fill(DICTS[lang][key] ?? ru[key], vars)
}

/** Translation in the current language, for code outside React components. */
export const tt = (key: Key, vars?: Vars) => translate(currentLang, key, vars)
