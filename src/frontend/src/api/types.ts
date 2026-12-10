export type Role = 'admin' | 'member'

export type User = { user_id: number; full_name: string; email: string; role: Role }
export type TokenResponse = { access_token: string; refresh_token: string; token_type: string; user: User }

export type Category = {
  category_id: number
  category_name: string
  is_seed_category?: boolean
  description: string | null
  is_active: boolean
}

export type Transaction = {
  transaction_id: number
  user_id: number
  user_full_name: string
  category_id: number
  category_name: string
  is_seed_category?: boolean
  amount: string
  transaction_date: string
  note: string | null
  is_mine: boolean
}

export type TransactionInput = {
  category_id: number
  amount: string
  transaction_date: string
  note: string | null
}

export type Budget = {
  budget_id: number
  category_id: number
  category_name: string
  is_seed_category?: boolean
  month_start: string
  monthly_limit: string
}

export type PersonalBudget = {
  personal_budget_id: number
  category_id: number
  category_name: string
  is_seed_category?: boolean
  month_start: string
  monthly_limit: string
  spent: string
  remaining: string
  over_limit: boolean
}

export type CategoryReport = {
  category_id: number
  category_name: string
  is_seed_category?: boolean
  monthly_limit: string | null
  spent: string
  remaining: string | null
  over_limit: boolean

  my_spent?: string
  my_limit?: string | null
  my_remaining?: string | null
  my_over_limit?: boolean
}

export type MonthlyReport = {
  month_start: string
  total_spent: string
  total_limit: string
  my_spent: string
  my_total_limit?: string
  categories: CategoryReport[]
  members: { user_id: number; full_name: string; spent: string }[]
}

export type CategoryCompare = {
  category_id: number
  category_name: string
  is_seed_category?: boolean
  spent: string
  prev_spent: string
  diff: string
  diff_pct: number | null
}

export type MonthCompare = {
  month_start: string
  prev_month_start: string
  total_spent: string
  prev_total_spent: string
  diff: string
  diff_pct: number | null
  categories: CategoryCompare[]
}

export type TelegramStatus = { enabled: boolean; bot_username: string | null; linked: boolean }

export type Recurring = {
  recurring_id: number
  category_id: number
  category_name: string
  is_seed_category?: boolean
  amount: string
  day_of_month: number
  note: string | null
  is_active: boolean
  category_active: boolean
  charged_this_month: boolean
  /** ISO date of the next charge; null while the payment is paused */
  next_payment_date: string | null
}
export type RecurringInput = { category_id: number; amount: string; day_of_month: number; note: string | null }

export type ImportRow = {
  transaction_date: string
  amount: string
  operation: string
  details: string
  category_id: number | null
  selected: boolean
  duplicate: boolean
}
export type ImportPreview = { rows: ImportRow[]; skipped_income: number }

export type NotificationKind = 'payment_charged' | 'payment_upcoming' | 'payment_skipped'
export type AppNotification = {
  notification_id: number
  kind: NotificationKind
  name: string
  amount: string
  event_date: string
  is_read: boolean
  created_at: string
}
export type NotificationList = { items: AppNotification[]; unread_count: number }
export type NotificationSettings = { notify_charged: boolean; remind_days: number }
