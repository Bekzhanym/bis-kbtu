import { useState, type FormEvent } from 'react'
import { api } from '../api/client'
import type { NotificationSettings } from '../api/types'
import { useI18n } from '../lib/i18n'
import { errorText, msg } from '../lib/messages'
import { useLoad } from '../lib/useLoad'
import { Alert, Field } from './Field'
import { useToast } from './Feedback'

const REMIND_OPTIONS = [0, 1, 2, 3, 5, 7] as const

/** Profile card: what to tell the user about recurring payments. */
export function NotificationSettingsCard() {
  const { t } = useI18n()
  const toast = useToast()
  const saved = useLoad(() => api.notificationSettings(), [])
  const [edited, setEdited] = useState<NotificationSettings | null>(null)
  const s = edited ?? saved.data

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!s) return
    try {
      setEdited(await api.saveNotificationSettings(s))
      toast(msg('notif.settings.saved'))
    } catch (err) {
      toast(errorText(err), { kind: 'error' })
    }
  }

  return (
    <form className="section form-stack" onSubmit={save}>
      <h2>{t('notif.settings.title')}</h2>
      <p className="muted small">{t('notif.settings.hint')}</p>
      {!s && saved.loading && <p className="muted small">{t('common.loading')}</p>}
      {saved.error && <Alert>{saved.error}</Alert>}
      {s && (
        <>
          <label className="check-row">
            <input type="checkbox" className="check" checked={s.notify_charged}
              onChange={(e) => setEdited({ ...s, notify_charged: e.target.checked })} />
            <span>{t('notif.settings.charged')}</span>
          </label>
          <Field label={t('notif.settings.remind')}>
            <select value={s.remind_days} onChange={(e) => setEdited({ ...s, remind_days: Number(e.target.value) })}>
              {REMIND_OPTIONS.map((d) => <option key={d} value={d}>{t(`notif.remind.${d}`)}</option>)}
            </select>
          </Field>
          <button className="btn btn-primary">{t('notif.settings.save')}</button>
        </>
      )}
    </form>
  )
}
