import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api } from '../api/client'
import { Alert } from '../components/Field'
import { useI18n } from '../lib/i18n'
import type { Key } from '../lib/i18nCore'
import { useLoad } from '../lib/useLoad'

type Msg = { role: 'user' | 'assistant' | 'error'; text: string }

const SUGGESTIONS: Key[] = ['assistant.q1', 'assistant.q2', 'assistant.q3', 'assistant.q4']

/** Chat with the AI assistant. It sees only what you see in the app: family totals, limits and your own expenses. */
export function AssistantPage() {
  const { t } = useI18n()
  const status = useLoad(() => api.assistantStatus(), [])
  const [messages, setMessages] = useState<Msg[]>([])
  const [question, setQuestion] = useState('')
  const [busy, setBusy] = useState(false)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [messages, busy])

  async function send(text: string) {
    const q = text.trim()
    if (q.length < 2 || busy) return
    setMessages((m) => [...m, { role: 'user', text: q }])
    setQuestion('')
    setBusy(true)
    try {
      const res = await api.ask(q)
      setMessages((m) => [...m, { role: 'assistant', text: res.answer }])
    } catch (e) {
      setMessages((m) => [...m, { role: 'error', text: (e as Error).message }])
    } finally {
      setBusy(false)
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    void send(question)
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('nav.assistant')}</h1>
          <p className="muted">{t('assistant.subtitle')}</p>
        </div>
      </div>
      {status.data && !status.data.enabled && (
        <Alert kind="warning">{t('assistant.notConfigured')}</Alert>
      )}

      <section className="section chat">
        {messages.length === 0 && (
          <div className="chat-empty">
            <p className="muted">{t('assistant.prompt')}</p>
            <div className="chips">
              {SUGGESTIONS.map((k) => (
                <button key={k} className="chip" onClick={() => void send(t(k))} disabled={busy}>{t(k)}</button>
              ))}
            </div>
          </div>
        )}
        <div className="chat-log" aria-live="polite">
          {messages.map((m, i) => (
            <div key={i} className={`bubble bubble-${m.role}`}>{m.text}</div>
          ))}
          {busy && <div className="bubble bubble-assistant typing" aria-label={t('assistant.thinking')}><span /><span /><span /></div>}
          <div ref={end} />
        </div>
        <form className="chat-form" onSubmit={submit}>
          <input value={question} maxLength={500} placeholder={t('assistant.placeholder')}
            onChange={(e) => setQuestion(e.target.value)} aria-label={t('assistant.inputLabel')} />
          <button className="btn btn-primary" disabled={busy || question.trim().length < 2}>{t('assistant.ask')}</button>
        </form>
        <p className="muted small">{t('assistant.disclaimer')}</p>
      </section>
    </>
  )
}
