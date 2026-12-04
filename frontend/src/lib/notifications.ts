import type { AppNotification, NotificationKind } from '../api/types'
import { dateLabel, kzt } from './format'
import type { Key } from './i18nCore'

const TEXT_KEY: Record<NotificationKind, Key> = {
  payment_charged: 'notif.charged',
  payment_upcoming: 'notif.upcoming',
  payment_skipped: 'notif.skipped',
}

/** "Hello {name}" + { name: 'Dana' } -> "Hello Dana". Unknown placeholders stay as they are. */
export function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => vars[key] ?? whole)
}

export function notificationText(n: AppNotification, t: (key: Key) => string): string {
  return fill(t(TEXT_KEY[n.kind]), { name: n.name, amount: kzt(n.amount), date: dateLabel(n.event_date) })
}

/** Text for the red counter on the bell. */
export const unreadLabel = (count: number): string => (count > 99 ? '99+' : String(count))
