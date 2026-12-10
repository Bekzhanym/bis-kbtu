import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api } from '../api/client'
import { Alert } from '../components/Field'
import { useI18n } from '../lib/i18n'
import { assistantQuestions, assistantTopics, type AssistantTopic } from '../lib/assistantQuestions'
import { errorText, msg, showText, type UiText } from '../lib/messages'
import { useLoad } from '../lib/useLoad'

type Msg = { role: 'user' | 'assistant' | 'error'; text: UiText }

export function AssistantPage() {
  const { lang, t } = useI18n()
  const [topic, setTopic] = useState<AssistantTopic>('overview')
  const topics = assistantQuestions[lang]
  const status = useLoad(() => api.assistantStatus(), [])
  const [messages, setMessages] = useState<Msg[]>([])
  const [question, setQuestion] = useState('')
  const [busy, setBusy] = useState(false)
  const end = useRef<HTMLDivElement>(null)

  const cannotSend = busy || status.loading || status.data?.enabled === false

  useEffect(() => {
    if (messages.length) end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages, busy])

  async function send(text: string) {
    const q = text.trim()
    if (q.length < 2 || cannotSend) return
    setMessages((m) => [...m, { role: 'user', text: q }])
    setBusy(true)
    try {
      const res = await api.ask(q, lang)
      const answer = res.notice === 'empty_answer' ? msg('assistant.noAnswer') : res.answer
      setMessages((m) => [...m, { role: 'assistant', text: answer }])
    } catch (e) {
      setMessages((m) => [...m, { role: 'error', text: errorText(e) }])
    } finally {
      setBusy(false)
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    if (question.trim().length < 2 || cannotSend) return
    void send(question)
    setQuestion('')
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('nav.assistant')}</h1>
          <p className="muted">{t('assistant.intro')}</p>
        </div>
      </div>
      {status.error && <Alert>{status.error}</Alert>}
      {status.loading && <p role="status">{t('common.loading')}</p>}
      {status.data && !status.data.enabled && (
        <Alert kind="warning">{t('assistant.disabled')}</Alert>
      )}

      <section className="section chat">
        <div className="chat-log" aria-live="polite">
          {messages.map((m, i) => (
            <div key={i} className={`bubble bubble-${m.role}`}>{showText(m.text)}</div>
          ))}
          {busy && <div className="bubble bubble-assistant typing" aria-label={t('assistant.thinking')}><span /><span /><span /></div>}
          <div ref={end} />
        </div>
        <div className="chat-suggestions">
          <h2>{t('assistant.suggestions')}</h2>
          <div className="tabs" role="group" aria-label={t('assistant.suggestions')}>
            {assistantTopics.map((id) => (
              <button key={id} type="button" aria-pressed={id === topic}
                className={id === topic ? 'active' : ''} onClick={() => setTopic(id)}>
                {topics[id].label}
              </button>
            ))}
          </div>
          <div className="chips" role="group" aria-label={topics[topic].label}>
            {topics[topic].questions.map((prompt) => (
              <button key={prompt} type="button" className="chip" disabled={cannotSend}
                onClick={() => void send(prompt)}>{prompt}</button>
            ))}
          </div>
        </div>
        <form className="chat-form" onSubmit={submit}>
          <input value={question} maxLength={500} placeholder={t('assistant.input')}
            onChange={(e) => setQuestion(e.target.value)} aria-label={t('assistant.input')} />
          <button className="btn btn-primary" disabled={cannotSend || question.trim().length < 2}>{t('assistant.send')}</button>
        </form>
        <p className="muted small">{t('assistant.check')}</p>
      </section>
    </>
  )
}
