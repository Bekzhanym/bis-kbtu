import { useState } from 'react'
import { api } from '../api/client'
import { useI18n } from '../lib/i18n'
import { errorText, msg } from '../lib/messages'
import { useLoad } from '../lib/useLoad'
import { Alert } from './Field'
import { useToast } from './Feedback'

/** Profile card: connect a Telegram chat to get alerts when a category limit is close or exceeded. */
export function TelegramCard() {
  const status = useLoad(() => api.telegramStatus(), [])
  const toast = useToast()
  const { t, tn } = useI18n()
  const [code, setCode] = useState<{ code: string; url: string | null } | null>(null)
  const s = status.data

  async function connect() {
    try {
      const res = await api.telegramLink()
      setCode(res)
      if (res.url) window.open(res.url, '_blank', 'noopener')
    } catch (e) {
      toast(errorText(e), { kind: 'error' })
    }
  }

  async function sendExamples() {
    try {
      const res = await api.telegramTest()
      toast(msg('tg.sent', { n: res.sent }))
    } catch (e) {
      toast(errorText(e), { kind: 'error' })
    }
  }

  async function disconnect() {
    try {
      await api.telegramUnlink()
      setCode(null)
      toast(msg('tg.disconnected'), { kind: 'info' })
      await status.reload()
    } catch (e) {
      toast(errorText(e), { kind: 'error' })
    }
  }

  return (
    <section className="section form-stack">
      <h2>{t('tg.title')}</h2>
      <p className="muted small">
        {t('tg.help')} {tn('tg.groupCommand', { command: <code>/start {t('tg.code')}</code> })}
      </p>
      {!s && status.loading && <p className="muted small">{t('common.loading')}</p>}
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
              <p>1. {tn('tg.startStep', {
                openBot: code.url ? <a href={code.url} target="_blank" rel="noreferrer">{t('tg.openBot')}</a> : t('tg.openBot'),
                start: <b>{t('tg.startButton')}</b>,
              })}</p>
              <p className="muted small">{tn('tg.codeStep', {
                command: <code>/start {code.code}</code>,
                username: s.bot_username ? ` (@${s.bot_username})` : '',
              })}</p>
              <p>2. <button className="link" onClick={() => void status.reload()}>{t('tg.check')}</button></p>
            </div>
          )}
        </>
      ))}
    </section>
  )
}
