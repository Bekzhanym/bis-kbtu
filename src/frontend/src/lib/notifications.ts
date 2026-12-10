import type { AppNotification, NotificationKind } from '../api/types'
import { dateLabel, kzt } from './format'
import { translate, type Key, type Lang } from './i18nCore'

const TEXT_KEY: Record<NotificationKind, Key> = {
  payment_charged: 'notif.charged',
  payment_upcoming: 'notif.upcoming',
  payment_skipped: 'notif.skipped',
}

export function notificationText(n: AppNotification, lang: Lang): string {
  return translate(lang, TEXT_KEY[n.kind], {
    name: n.name,
    amount: kzt(n.amount, lang),
    date: dateLabel(n.event_date, lang),
  })
}

/** Text for the red counter on the bell. */
export const unreadLabel = (count: number): string => (count > 99 ? '99+' : String(count))
