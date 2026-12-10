// Client-side validation: immediate feedback. The server re-checks everything.
import { msg, type UiText } from './messages'

export type Errors = Record<string, UiText>

// local@domain.tld: no spaces, no dot at the start/end of a part, no ".." (the server rejects these)
const EMAIL_RE = /^(?!\.)(?!.*\.\.)[^\s@]+(?<!\.)@(?!-)[^\s@.]+(\.[^\s@.]+)+$/
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/
const MONTH_RE = /^(\d{4})-(\d{2})$/
const MAX_MONEY = 9_999_999_999.99
const MIN_YEAR = 1900
const MAX_YEAR = 2100

/** Length in characters as the server counts them (an emoji is 1, not 2 UTF-16 units). */
const charLength = (s: string) => [...s].length

export const hasErrors = (e: Errors) => Object.keys(e).length > 0

function collect(entries: Record<string, UiText | undefined>): Errors {
  const out: Errors = {}
  for (const [k, v] of Object.entries(entries)) if (v) out[k] = v
  return out
}

export function validateName(v: string, max = 100): UiText | undefined {
  const s = v.trim()
  if (!s) return msg('v.required')
  if (charLength(s) > max) return msg('v.maxLen', { max })
}

export function validateEmail(v: string): UiText | undefined {
  const s = v.trim()
  if (!s) return msg('v.emailEmpty')
  if (s.length > 254) return msg('v.emailLong')
  if (!EMAIL_RE.test(s)) return msg('v.emailBad')
}

export function validatePassword(v: string): UiText | undefined {
  if (!v) return msg('v.passwordEmpty')
  if (v.length < 8) return msg('v.passwordShort')
  if (v.length > 128) return msg('v.maxLen', { max: 128 })
  // \p{L}: any letter, including ё and Kazakh letters (ә, ң, ү…)
  if (!/\p{L}/u.test(v) || !/\d/.test(v)) return msg('v.passwordWeak')
}

/** Accepts "1500", "1500.5", "1 500,50", "1,500.50", "1.500,50". Returns the value the API expects. */
export function normalizeAmount(v: string): string {
  const s = v.replace(/\s/g, '')
  // Both separators present: the last one is the decimal point, the other one separates thousands
  if (s.includes(',') && s.includes('.')) {
    const decimal = s.lastIndexOf(',') > s.lastIndexOf('.') ? ',' : '.'
    const thousands = decimal === ',' ? '.' : ','
    return s.split(thousands).join('').replace(decimal, '.')
  }
  return s.replace(',', '.')
}

export function validateAmount(v: string): UiText | undefined {
  const s = normalizeAmount(v)
  if (!s) return msg('v.amountEmpty')
  if (!/^-?\d+(\.\d+)?$/.test(s)) return msg('v.amountNaN')
  const n = Number(s)
  if (n <= 0) return msg('v.amountPositive')
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return msg('v.amountDecimals')
  if (n > MAX_MONEY) return msg('v.amountBig')
}

export function validateDate(v: string): UiText | undefined {
  if (!v) return msg('v.dateEmpty')
  const m = DATE_RE.exec(v)
  if (!m) return msg('v.dateBad')
  const [y, mo, d] = m.slice(1).map(Number)
  // new Date('2026-02-31') silently becomes 3 March, so compare the parts back
  const dt = new Date(Date.UTC(y, mo - 1, d))
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return msg('v.dateMissing')
  if (y < MIN_YEAR || y > MAX_YEAR) return msg('v.yearRange', { min: MIN_YEAR, max: MAX_YEAR })
}

export function validateMonth(v: string): UiText | undefined {
  const m = MONTH_RE.exec(v)
  if (!m) return msg('v.monthEmpty')
  const [y, mo] = m.slice(1).map(Number)
  if (mo < 1 || mo > 12 || y < MIN_YEAR || y > MAX_YEAR) return msg('v.monthBad')
}

export function validateNote(v: string, max = 200): UiText | undefined {
  if (charLength(v.trim()) > max) return msg('v.maxLen', { max })
}

export function validateCategoryId(v: string | number): UiText | undefined {
  const n = Number(v)
  if (!Number.isInteger(n) || n <= 0) return msg('v.categoryEmpty')
}

export function validateLogin(f: { email: string; password: string }): Errors {
  return collect({ email: validateEmail(f.email), password: f.password ? undefined : msg('v.passwordEmpty') })
}

export function validateRegister(f: { full_name: string; email: string; password: string; confirm: string }): Errors {
  return collect({
    full_name: validateName(f.full_name),
    email: validateEmail(f.email),
    password: validatePassword(f.password),
    confirm: f.confirm === f.password ? undefined : msg('v.passwordsMismatch'),
  })
}

export function validateTransaction(f: { category_id: string; amount: string; transaction_date: string; note: string }): Errors {
  return collect({
    category_id: validateCategoryId(f.category_id),
    amount: validateAmount(f.amount),
    transaction_date: validateDate(f.transaction_date),
    note: validateNote(f.note),
  })
}

export function validateBudget(f: { category_id: string; month: string; monthly_limit: string }): Errors {
  return collect({
    category_id: validateCategoryId(f.category_id),
    month: validateMonth(f.month),
    monthly_limit: validateAmount(f.monthly_limit),
  })
}

export function validateCategory(f: { category_name: string; description: string }): Errors {
  return collect({ category_name: validateName(f.category_name, 50), description: validateNote(f.description) })
}

export function validateProfile(f: { full_name: string; email: string }): Errors {
  return collect({ full_name: validateName(f.full_name), email: validateEmail(f.email) })
}

export function validatePasswordChange(f: { current: string; next: string; confirm: string }): Errors {
  return collect({
    current: f.current ? undefined : msg('v.currentPasswordEmpty'),
    next: validatePassword(f.next) ?? (f.next === f.current ? msg('v.passwordSame') : undefined),
    confirm: f.confirm === f.next ? undefined : msg('v.passwordsMismatch'),
  })
}

export function validateDayOfMonth(v: string): UiText | undefined {
  const n = Number(v)
  if (!v || !Number.isInteger(n) || n < 1 || n > 28) return msg('v.dayRange')
}

export function validateRecurring(f: { category_id: string; amount: string; day_of_month: string; note: string }): Errors {
  return collect({
    category_id: validateCategoryId(f.category_id),
    amount: validateAmount(f.amount),
    day_of_month: validateDayOfMonth(f.day_of_month),
    note: validateNote(f.note),
  })
}
