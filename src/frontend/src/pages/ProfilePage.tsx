import { useState, type FormEvent } from 'react'
import { useI18n } from '../lib/i18n'
import { errorText, msg as message, type UiText } from '../lib/messages'
import { api, tokenStore } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Alert, Field } from '../components/Field'
import { NotificationSettingsCard } from '../components/NotificationSettingsCard'
import { TelegramCard } from '../components/TelegramCard'
import { hasErrors, validatePasswordChange, validateProfile, type Errors } from '../lib/validation'

type Msg = { kind: 'success' | 'error'; text: UiText } | null

export function ProfilePage() {
  const { t } = useI18n()
  const { user, setUser } = useAuth()
  const [profile, setProfile] = useState({ full_name: user?.full_name ?? '', email: user?.email ?? '' })
  const [pErrors, setPErrors] = useState<Errors>({})
  const [pMsg, setPMsg] = useState<Msg>(null)

  const [pwd, setPwd] = useState({ current: '', next: '', confirm: '' })
  const [wErrors, setWErrors] = useState<Errors>({})
  const [wMsg, setWMsg] = useState<Msg>(null)

  async function saveProfile(e: FormEvent) {
    e.preventDefault()
    setPMsg(null)
    const errs = validateProfile(profile)
    setPErrors(errs)
    if (hasErrors(errs)) return
    try {
      const u = await api.updateMe({ full_name: profile.full_name.trim(), email: profile.email.trim().toLowerCase() })
      setUser(u)
      setProfile({ full_name: u.full_name, email: u.email })
      setPMsg({ kind: 'success', text: message('profile.updated') })
    } catch (err) {
      setPMsg({ kind: 'error', text: errorText(err) })
    }
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault()
    setWMsg(null)
    const errs = validatePasswordChange(pwd)
    setWErrors(errs)
    if (hasErrors(errs)) return
    try {
      // Old sessions on other devices are logged out; this one gets new tokens
      const res = await api.changePassword(pwd.current, pwd.next)
      tokenStore.set(res.access_token, res.refresh_token)
      setPwd({ current: '', next: '', confirm: '' })
      setWMsg({ kind: 'success', text: message('profile.passwordChanged') })
    } catch (err) {
      setWMsg({ kind: 'error', text: errorText(err) })
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('profile.title')}</h1>
          <p className="muted">{t('profile.role')}: <span className={`badge badge-${user?.role}`}>{user?.role === 'admin' ? t('role.admin') : t('role.member')}</span></p>
        </div>
      </div>
      <div className="grid-2">
        <form className="section form-stack" onSubmit={saveProfile} noValidate>
          <h2>{t('profile.personal')}</h2>
          {pMsg && <Alert kind={pMsg.kind}>{pMsg.text}</Alert>}
          <Field label={t('register.name')} error={pErrors.full_name}>
            <input value={profile.full_name} onChange={(e) => setProfile({ ...profile, full_name: e.target.value })} />
          </Field>
          <Field label={t('common.email')} error={pErrors.email} hint={t('profile.emailHint')}>
            <input type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
          </Field>
          <button className="btn btn-primary">{t('common.save')}</button>
        </form>

        <form className="section form-stack" onSubmit={changePassword} noValidate>
          <h2>{t('profile.passwordTitle')}</h2>
          {wMsg && <Alert kind={wMsg.kind}>{wMsg.text}</Alert>}
          <Field label={t('profile.current')} error={wErrors.current}>
            <input type="password" autoComplete="current-password" value={pwd.current} onChange={(e) => setPwd({ ...pwd, current: e.target.value })} />
          </Field>
          <Field label={t('profile.new')} error={wErrors.next} hint={t('register.passwordHint')}>
            <input type="password" autoComplete="new-password" value={pwd.next} onChange={(e) => setPwd({ ...pwd, next: e.target.value })} />
          </Field>
          <Field label={t('profile.repeatNew')} error={wErrors.confirm}>
            <input type="password" autoComplete="new-password" value={pwd.confirm} onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })} />
          </Field>
          <button className="btn btn-primary">{t('profile.changePassword')}</button>
        </form>

        <NotificationSettingsCard />

        <TelegramCard />
      </div>
    </>
  )
}
