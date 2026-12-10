import type {
  Budget, Category, PersonalBudget, ImportPreview, MonthCompare, MonthlyReport, NotificationList, NotificationSettings, Recurring, RecurringInput, Role, TelegramStatus, TokenResponse, Transaction, TransactionInput, User,
} from './types'
import type { Key, Lang } from '../lib/i18nCore'
import { ApiError, msg, showText, type UiText } from '../lib/messages'

export { ApiError } from '../lib/messages'

const TOKEN_KEY = 'fbt_token'
const REFRESH_KEY = 'fbt_refresh'

function read(key: string): string | null {
  try { return localStorage.getItem(key) } catch { return null }
}
function write(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch { /* storage unavailable */ }
}

// access token: short-lived, sent with every request
// refresh token: long-lived, used only to get a new access token
export const tokenStore = {
  get: () => read(TOKEN_KEY),
  getRefresh: () => read(REFRESH_KEY),
  set(access: string, refresh?: string) {
    write(TOKEN_KEY, access)
    if (refresh) write(REFRESH_KEY, refresh)
  },
  clear() {
    write(TOKEN_KEY, null)
    write(REFRESH_KEY, null)
  },
}

// Server messages -> translated UI text
const MESSAGES: Record<string, Key> = {
  'Budget not found': 'err.missingRecord',
  'Category not found': 'err.missingRecord',
  'Notification not found': 'err.missingRecord',
  'Recurring expense not found': 'err.missingRecord',
  'Transaction not found': 'err.missingRecord',
  'User not found': 'err.missingRecord',
  'Category does not exist': 'err.categoryInactive',
  'Forbidden': 'err.forbidden',
  'Value error, month_start must be the first day of a month': 'err.monthStart',
  'Invalid email or password': 'err.badLogin',
  'Email already registered': 'err.emailTaken',
  'Not authenticated': 'err.session',
  'Admin role required': 'err.adminOnly',
  'Current password is incorrect': 'err.wrongPassword',
  'Category does not exist or is inactive': 'err.categoryInactive',
  'Category already exists': 'err.categoryExists',
  'This category already has a limit for that month': 'err.limitExists',
  'You can only change your own expenses': 'err.ownOnly',
  'Only admins can see all family expenses': 'err.allAdminOnly',
  'The household must keep at least one admin': 'err.lastAdmin',
  'Database constraint violated': 'err.constraint',
  'Invalid refresh token': 'err.session',
  'Telegram bot is not configured': 'err.tgNotConfigured',
  'Telegram is not linked': 'err.tgNotLinked',
  'Not a PDF file': 'err.notPdf',
  'AI assistant is not configured': 'err.aiNotConfigured',
  'AI assistant is temporarily unavailable': 'err.aiUnavailable',
  'Too many questions, try again later': 'err.aiRate',
  'Could not read the PDF': 'err.pdfUnreadable',
  'File is larger than 5 MB': 'err.fileTooBig',
  'No Kaspi expenses found in this file': 'err.noKaspi',
  'Value error, Expense date cannot be in the future': 'err.futureDate',
  'Value error, Password must contain letters and digits': 'v.passwordWeak',
  'You already have a personal limit for this category and month': 'err.myLimitExists',
  'Personal limit not found': 'err.myLimitMissing',
}
function known(detail: unknown): UiText | undefined {
  if (typeof detail === 'string' && Object.hasOwn(MESSAGES, detail)) return msg(MESSAGES[detail])
}

type ValidationIssue = {
  type?: string
  msg?: string
  loc?: (string | number)[]
  ctx?: { max_length?: number; min_length?: number }
}

function validationMessage(issue: ValidationIssue): UiText {
  const translated = known(issue.msg)
  if (translated) return translated
  const field = Array.isArray(issue.loc) ? issue.loc.at(-1) : undefined
  if (issue.type === 'missing') return msg('v.required')
  if (issue.type === 'string_too_long' && typeof issue.ctx?.max_length === 'number') {
    return msg('v.maxLen', { max: issue.ctx.max_length })
  }
  if (issue.type === 'string_too_short' && typeof issue.ctx?.min_length === 'number') {
    return msg('err.minLen', { min: issue.ctx.min_length })
  }
  if (field === 'email') return msg('v.emailBad')
  if (field === 'day_of_month') return msg('v.dayRange')
  if (field === 'transaction_date') return msg('v.dateBad')
  if (field === 'month_start' || field === 'month') return msg('v.monthBad')
  if (field === 'amount' || field === 'monthly_limit') {
    if (issue.type === 'greater_than') return msg('v.amountPositive')
    if (issue.type === 'decimal_max_places') return msg('v.amountDecimals')
    if (issue.type === 'decimal_max_digits' || issue.type === 'decimal_whole_digits') return msg('v.amountBig')
    return msg('v.amountNaN')
  }
  return msg('err.invalid')
}

export function apiMessage(detail: unknown, status: number): UiText {
  if (Array.isArray(detail)) {
    const issues = detail.filter((item) => item !== null && typeof item === 'object').map(validationMessage)
    if (issues.length) return { render: () => [...new Set(issues.map(showText))].join(' ') }
  }
  const translated = known(detail)
  if (translated) return translated
  if (status === 401) return msg('err.session')
  if (status === 403) return msg('err.forbidden')
  if (status === 404) return msg('err.missingRecord')
  if (status === 422 || status === 400) return msg('err.invalid')
  return msg(status >= 500 ? 'err.unavailable' : 'err.unexpected')
}

type Options = { method?: string; body?: unknown; file?: Blob; query?: Record<string, string | number | undefined | null> }

// One refresh at a time: if several requests get 401 together, they all wait for the same call
let refreshing: Promise<boolean> | null = null

function refreshTokens(): Promise<boolean> {
  const refresh = tokenStore.getRefresh()
  if (!refresh) return Promise.resolve(false)
  refreshing ??= fetch('/api/auth/refresh', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: refresh }),
  })
    .then(async (res) => {
      if (!res.ok) return false
      const data = (await res.json()) as TokenResponse
      tokenStore.set(data.access_token, data.refresh_token)
      return true
    })
    .catch(() => false)
    .finally(() => { refreshing = null })
  return refreshing
}

async function request<T>(path: string, opts: Options = {}, retried = false): Promise<T> {
  const { method = 'GET', body, file, query } = opts
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v))
  }
  const url = params.size ? `${path}?${params}` : path
  const token = tokenStore.get()
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (file) headers['Content-Type'] = file.type || 'application/octet-stream'
  if (token) headers.Authorization = `Bearer ${token}`

  let res: Response
  try {
    res = await fetch(url, { method, headers, body: file ?? (body === undefined ? undefined : JSON.stringify(body)) })
  } catch {
    throw new ApiError(0, msg('err.offline'))
  }

  if (res.status === 401 && token) {
    // Access token expired: get a new one with the refresh token and repeat the request once
    if (!retried && await refreshTokens()) return request<T>(path, opts, true)
    tokenStore.clear()
    window.dispatchEvent(new Event('auth:logout'))
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new ApiError(res.status, apiMessage(data?.detail, res.status))
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export const api = {
  // auth & profile
  login: (email: string, password: string) =>
    request<TokenResponse>('/api/auth/login', { method: 'POST', body: { email, password } }),
  register: (full_name: string, email: string, password: string) =>
    request<TokenResponse>('/api/auth/register', { method: 'POST', body: { full_name, email, password } }),
  me: () => request<User>('/api/auth/me'),
  updateMe: (data: { full_name?: string; email?: string }) =>
    request<User>('/api/auth/me', { method: 'PATCH', body: data }),
  changePassword: (current_password: string, new_password: string) =>
    request<TokenResponse>('/api/auth/change-password', { method: 'POST', body: { current_password, new_password } }),

  // users (admin)
  users: () => request<User[]>('/api/users'),
  setRole: (id: number, role: Role) => request<User>(`/api/users/${id}/role`, { method: 'PATCH', body: { role } }),

  // categories
  categories: () => request<Category[]>('/api/categories'),
  createCategory: (data: { category_name: string; description: string | null }) =>
    request<Category>('/api/categories', { method: 'POST', body: data }),
  updateCategory: (id: number, data: Partial<Omit<Category, 'category_id' | 'is_seed_category'>>) =>
    request<Category>(`/api/categories/${id}`, { method: 'PATCH', body: data }),

  // transactions
  transactions: (q: { scope?: 'mine' | 'all'; month?: string; category_id?: number; min_amount?: string; max_amount?: string } = {}) =>
    request<Transaction[]>('/api/transactions', { query: q }),
  createTransaction: (data: TransactionInput) =>
    request<Transaction>('/api/transactions', { method: 'POST', body: data }),
  createSplit: (items: TransactionInput[]) =>
    request<Transaction[]>('/api/transactions/split', { method: 'POST', body: { items } }),
  updateTransaction: (id: number, data: Partial<TransactionInput>) =>
    request<Transaction>(`/api/transactions/${id}`, { method: 'PATCH', body: data }),
  deleteTransaction: (id: number) => request<void>(`/api/transactions/${id}`, { method: 'DELETE' }),

  // AI assistant
  assistantStatus: () => request<{ enabled: boolean }>('/api/assistant/status'),
  ask: (question: string, language?: Lang) => request<{ answer: string; notice?: 'empty_answer' }>('/api/assistant', { method: 'POST', body: { question, language } }),

  // bank statement import: the PDF is sent as the request body
  importKaspi: (file: Blob) => request<ImportPreview>('/api/import/kaspi', { method: 'POST', file }),
  confirmImport: (items: TransactionInput[]) =>
    request<Transaction[]>('/api/import/confirm', { method: 'POST', body: { items } }),

  // recurring expenses
  recurring: () => request<Recurring[]>('/api/recurring'),
  createRecurring: (data: RecurringInput) => request<Recurring>('/api/recurring', { method: 'POST', body: data }),
  updateRecurring: (id: number, data: Partial<RecurringInput & { is_active: boolean }>) =>
    request<Recurring>(`/api/recurring/${id}`, { method: 'PATCH', body: data }),
  deleteRecurring: (id: number) => request<void>(`/api/recurring/${id}`, { method: 'DELETE' }),

  // notifications about recurring payments
  notifications: () => request<NotificationList>('/api/notifications'),
  markNotificationRead: (id: number) => request<void>(`/api/notifications/${id}/read`, { method: 'POST' }),
  markAllNotificationsRead: () => request<void>('/api/notifications/read-all', { method: 'POST' }),
  clearNotifications: () => request<void>('/api/notifications', { method: 'DELETE' }),
  notificationSettings: () => request<NotificationSettings>('/api/notifications/settings'),
  saveNotificationSettings: (data: NotificationSettings) =>
    request<NotificationSettings>('/api/notifications/settings', { method: 'PUT', body: data }),

  // budgets
  budgets: (month?: string) => request<Budget[]>('/api/budgets', { query: { month } }),
  createBudget: (data: { category_id: number; month_start: string; monthly_limit: string }) =>
    request<Budget>('/api/budgets', { method: 'POST', body: data }),
  updateBudget: (id: number, monthly_limit: string) =>
    request<Budget>(`/api/budgets/${id}`, { method: 'PATCH', body: { monthly_limit } }),
  deleteBudget: (id: number) => request<void>(`/api/budgets/${id}`, { method: 'DELETE' }),


  // personal limits
  myBudgets: (month?: string) => request<PersonalBudget[]>('/api/my-budgets', { query: { month } }),
  createMyBudget: (data: { category_id: number; month_start: string; monthly_limit: string }) =>
    request<PersonalBudget>('/api/my-budgets', { method: 'POST', body: data }),
  updateMyBudget: (id: number, monthly_limit: string) =>
    request<PersonalBudget>(`/api/my-budgets/${id}`, { method: 'PATCH', body: { monthly_limit } }),
  deleteMyBudget: (id: number) => request<void>(`/api/my-budgets/${id}`, { method: 'DELETE' }),
  
  // reports
  monthlyReport: (month: string) => request<MonthlyReport>('/api/reports/monthly', { query: { month } }),
  // telegram
  telegramStatus: () => request<TelegramStatus>('/api/telegram/status'),
  telegramLink: () => request<{ code: string; url: string | null; expires_in: number }>('/api/telegram/link', { method: 'POST' }),
  telegramUnlink: () => request<void>('/api/telegram/link', { method: 'DELETE' }),
  telegramTest: () => request<{ sent: number }>('/api/telegram/test', { method: 'POST' }),

  compareMonths: (month: string, withMonth?: string) =>
    request<MonthCompare>('/api/reports/compare', { query: { month, with: withMonth } }),
}
