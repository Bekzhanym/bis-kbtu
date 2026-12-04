import { useState } from 'react'
import { api } from '../api/client'
import { useI18n } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import { Alert } from './Field'
import { useToast } from './Feedback'

/** Profile card: connect a Telegram chat to get alerts when a category limit is close or exceeded. */
export function TelegramCard() {
  const status = useLoad(() => api.telegramStatus(), [])
  const toast = useToast()
  const { t } = useI18n()
  const [code, setCode] = useState<{ code: string; url: string | null } | null>(null)
  const s = status.data

  async function connect() {
    try {
      const res = await api.telegramLink()
      setCode(res)
      if (res.url) window.open(res.url, '_blank', 'noopener')
    } catch (e) {
      toast((e as Error).message, { kind: 'error' })
    }
  }

  async function sendExamples() {
    try {
      const res = await api.telegramTest()
      toast(t('tg.sent', { n: res.sent }))
    } catch (e) {
      toast((e as Error).message, { kind: 'error' })
    }
  }

  async function disconnect() {
    await api.telegramUnlink()
    setCode(null)
    toast(t('tg.disconnected'), { kind: 'info' })
    await status.reload()
  }

  return (
    <section className="section form-stack">
      <h2>{t('tg.title')}</h2>
      <p className="muted small">
        {t('tg.help')} {t('tg.groupHint')} <code>/start {t('tg.code')}</code>.
      </p>
      {status.error && <Alert>{status.error}</Alert>}
      {s && !s.enabled && <Alert kind="warning">{t('tg.notConfigured')}</Alert>}
      {s?.enabled && (s.linked ? (
        <div className="row-gap">
          <span className="badge badge-ok">{t('tg.connected')}</span>
          <button className="btn btn-primary btn-sm" onClick={sendExamples}>{t('tg.sendExamples')}</button>
          <button className="btn btn-ghost btn-sm" onClick={disconnect}>{t('tg.disconnect')}</button>
        </div>
      ) : (
        <>
          <button className="btn btn-primary" onClick={connect}>{t('tg.connect')}</button>
          {code && (
            <div className="tg-steps">
              <p>1. {code.url ? <a href={code.url} target="_blank" rel="noreferrer">{t('tg.openBot')}</a> : t('tg.openBot')} {t('tg.pressStart')} <b>Start</b>.</p>
              <p className="muted small">{t('tg.orSend')}{s.bot_username ? ` @${s.bot_username}` : ''}: <code>/start {code.code}</code> {t('tg.codeValid')}</p>
              <p>2. <button className="link" onClick={() => void status.reload()}>{t('tg.check')}</button></p>
            </div>
          )}
        </>
      ))}
    </section>
  )
}
