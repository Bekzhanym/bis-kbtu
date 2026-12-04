import { describe, expect, it } from 'vitest'
import type { AppNotification } from '../api/types'
import { translate } from './i18nCore'
import { fill, notificationText, unreadLabel } from './notifications'

const note = (kind: AppNotification['kind']): AppNotification => ({
  notification_id: 1, kind, name: 'Netflix', amount: '2990.00', event_date: '2030-03-28', is_read: false,
  created_at: '2030-03-28 08:00:00',
})

describe('notification text (24B032166)', () => {
  it('fills placeholders and keeps unknown ones', () => {
    expect(fill('Hi {name}, {x}', { name: 'Dana' })).toBe('Hi Dana, {x}')
  })

  it.each(['payment_charged', 'payment_upcoming', 'payment_skipped'] as const)('%s mentions the payment name', (kind) => {
    for (const lang of ['ru', 'kk', 'en'] as const) {
      const text = notificationText(note(kind), (k) => translate(lang, k))
      expect(text).toContain('Netflix')
      expect(text).not.toContain('{')
    }
  })

  it('caps the unread counter', () => {
    expect(unreadLabel(3)).toBe('3')
    expect(unreadLabel(250)).toBe('99+')
  })
})
