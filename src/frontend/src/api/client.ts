import type {
  Budget, Category, PersonalBudget, ImportPreview, MonthCompare, MonthlyReport, NotificationList, NotificationSettings, Recurring, RecurringInput, Role, TelegramStatus, TokenResponse, Transaction, TransactionInput, User,
} from './types'
import { tt, type Key } from '../lib/i18nCore'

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

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// Server messages -> translated UI text
const MESSAGES: Record<string, Key> = {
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
const known = (msg: string): string | undefined => (MESSAGES[msg] ? tt(MESSAGES[msg]) : undefined)

function messageFrom(detail: unknown, fallback: string): string {
  if (typeof detail === 'string') return known(detail) ?? detail
  if (Array.isArray(detail)) {
    return detail.map((d) => known(d.msg) ?? `${(d.loc ?? []).slice(1).join('.')}: ${d.msg}`).join('; ')
  }
  return fallback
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
    throw new ApiError(0, tt('err.offline'))
  }

  if (res.status === 401 && token) {
    // Access token expired: get a new one with the refresh token and repeat the request once
    if (!retried && await refreshTokens()) return request<T>(path, opts, true)
    tokenStore.clear()
    window.dispatchEvent(new Event('auth:logout'))
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    const fallback = res.status >= 500 || res.status === 502 ? tt('err.offline') : res.statusText
    throw new ApiError(res.status, messageFrom(data.detail, fallback))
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
  updateCategory: (id: number, data: Partial<Omit<Category, 'category_id'>>) =>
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
  ask: (question: string) => request<{ answer: string }>('/api/assistant', { method: 'POST', body: { question } }),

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
