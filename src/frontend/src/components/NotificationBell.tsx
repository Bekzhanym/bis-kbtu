import { useEffect, useRef, useState } from 'react'
import { api } from '../api/client'
import type { AppNotification } from '../api/types'
import { useI18n } from '../lib/i18n'
import { errorText } from '../lib/messages'
import { notificationText, unreadLabel } from '../lib/notifications'
import { useLoad } from '../lib/useLoad'
import { Alert } from './Field'
import { useToast } from './Feedback'

const REFRESH_MS = 60_000
const ICON: Record<AppNotification['kind'], string> = { payment_charged: '🔁', payment_upcoming: '⏰', payment_skipped: '⚠️' }

/** Bell in the header: unread counter and a list of notifications about recurring payments. */
export function NotificationBell() {
  const { lang, t } = useI18n()
  const { data, error, reload: refresh } = useLoad(api.notifications, [])
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  // the server creates due payments and reminders while we ask, so polling is what makes them show up
  useEffect(() => {
    const timer = window.setInterval(() => void refresh(), REFRESH_MS)
    const onFocus = () => void refresh()
    window.addEventListener('focus', onFocus)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', onFocus)
    }
  }, [refresh])

  // close on a click outside or on Escape
  useEffect(() => {
    if (!open) return undefined
    const onDown = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  async function act(action: () => Promise<unknown>) {
    try {
      await action()
      await refresh()
    } catch (e) {
      toast(errorText(e), { kind: 'error' })
    }
  }

  const items = data?.items ?? []
  const unread = data?.unread_count ?? 0

  return (
    <div className="bell" ref={box}>
      <button type="button" className="icon-btn" aria-haspopup="true" aria-expanded={open}
        aria-label={`${t('notif.title')}${unread ? `: ${unread}` : ''}`} onClick={() => { setOpen(!open); if (!open) void refresh() }}>
        <span aria-hidden>🔔</span>
        {unread > 0 && <span className="bell-count">{unreadLabel(unread)}</span>}
      </button>
      {open && (
        <div className="bell-panel" role="dialog" aria-label={t('notif.title')}>
          <div className="bell-head">
            <b>{t('notif.title')}</b>
            <span className="bell-actions">
              {unread > 0 && <button type="button" className="link-btn" onClick={() => act(() => api.markAllNotificationsRead())}>{t('notif.markAll')}</button>}
              {items.length > 0 && <button type="button" className="link-btn" onClick={() => act(() => api.clearNotifications())}>{t('notif.clear')}</button>}
            </span>
          </div>
          {error && <Alert>{error}</Alert>}
          {!data && !error && <p className="muted small bell-empty">{t('common.loading')}</p>}
          {data && (items.length === 0 ? (
            <p className="muted small bell-empty">{t('notif.empty')}</p>
          ) : (
            <ul className="bell-list">
              {items.map((n) => (
                <li key={n.notification_id} className={n.is_read ? '' : 'unread'}>
                  <button type="button" onClick={() => { if (!n.is_read) void act(() => api.markNotificationRead(n.notification_id)) }}>
                    <span className="bell-icon" aria-hidden>{ICON[n.kind]}</span>
                    <span>{notificationText(n, lang)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ))}
        </div>
      )}
    </div>
  )
}
