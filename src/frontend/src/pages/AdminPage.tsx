import { useState, type FormEvent } from 'react'
import { useI18n } from '../lib/i18n'
import { errorText, msg as message, type UiText } from '../lib/messages'
import { api } from '../api/client'
import type { Budget, Category } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { Alert, Field, MoneyInput } from '../components/Field'
import { MonthPicker } from '../components/MonthPicker'
import { categoryLabel, categoryDescription } from '../lib/categories'
import { kzt, monthStart } from '../lib/format'
import { useLoad } from '../lib/useLoad'
import { useMonth } from '../lib/useMonth'
import { hasErrors, normalizeAmount, validateAmount, validateBudget, validateCategory, type Errors } from '../lib/validation'

type Tab = 'categories' | 'budgets' | 'users'
type Msg = { kind: 'success' | 'error'; text: UiText } | null

export function AdminPage() {
  const { t } = useI18n()
  const [tab, setTab] = useState<Tab>('budgets')
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('admin.title')}</h1>
          <p className="muted">{t('admin.subtitle')}</p>
        </div>
      </div>
      <div className="tabs">
        <button className={tab === 'budgets' ? 'active' : ''} onClick={() => setTab('budgets')}>{t('admin.tabBudgets')}</button>
        <button className={tab === 'categories' ? 'active' : ''} onClick={() => setTab('categories')}>{t('admin.tabCategories')}</button>
        <button className={tab === 'users' ? 'active' : ''} onClick={() => setTab('users')}>{t('admin.tabUsers')}</button>
      </div>
      {tab === 'budgets' && <BudgetsTab />}
      {tab === 'categories' && <CategoriesTab />}
      {tab === 'users' && <UsersTab />}
    </>
  )
}

function BudgetsTab() {
  const { t } = useI18n()
  const [month, setMonth] = useMonth()
  const budgets = useLoad(() => api.budgets(monthStart(month)), [month])
  const categories = useLoad(() => api.categories(), [])
  const [form, setForm] = useState({ category_id: '', monthly_limit: '' })
  const [errors, setErrors] = useState<Errors>({})
  const [msg, setMsg] = useState<Msg>(null)
  const [editing, setEditing] = useState<{ id: number; value: string } | null>(null)

  const used = new Set(budgets.data?.map((b) => b.category_id))
  const free = categories.data?.filter((c) => c.is_active && !used.has(c.category_id)) ?? []

  async function add(e: FormEvent) {
    e.preventDefault()
    setMsg(null)
    const errs = validateBudget({ ...form, month })
    setErrors(errs)
    if (hasErrors(errs)) return
    try {
      await api.createBudget({ category_id: Number(form.category_id), month_start: monthStart(month), monthly_limit: normalizeAmount(form.monthly_limit) })
      setForm({ category_id: '', monthly_limit: '' })
      setMsg({ kind: 'success', text: message('admin.limitAdded') })
      await budgets.reload()
    } catch (err) {
      setMsg({ kind: 'error', text: errorText(err) })
    }
  }

  async function saveEdit(b: Budget) {
    if (!editing) return
    const err = validateAmount(editing.value)
    if (err) return setMsg({ kind: 'error', text: err })
    try {
      await api.updateBudget(b.budget_id, normalizeAmount(editing.value))
      setEditing(null)
      setMsg({ kind: 'success', text: message('admin.limitUpdated') })
      await budgets.reload()
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) })
    }
  }

  async function remove(b: Budget) {
    if (!confirm(t('admin.confirmDelete', { cat: categoryLabel(b) }))) return
    try {
      await api.deleteBudget(b.budget_id)
      await budgets.reload()
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) })
    }
  }

  return (
    <section className="section">
      <div className="card-head">
        <h2>{t('admin.monthlyLimits')}</h2>
        <MonthPicker value={month} onChange={setMonth} />
      </div>
      {!budgets.data && budgets.loading && <p className="muted small">{t('common.loading')}</p>}
      {(budgets.error || categories.error) && <Alert>{budgets.error || categories.error}</Alert>}
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>{t('common.category')}</th><th className="num">{t('common.limit')}</th><th /></tr></thead>
          <tbody>
            {budgets.data?.map((b) => (
              <tr key={b.budget_id}>
                <td>{categoryLabel(b)}</td>
                <td className="num">
                  {editing?.id === b.budget_id ? (
                    <input className="inline-input" inputMode="decimal" value={editing.value} autoFocus aria-label={t('admin.limitPerMonth')}
                      onChange={(e) => setEditing({ id: b.budget_id, value: e.target.value })}
                      onKeyDown={(e) => { if (e.key === 'Enter') saveEdit(b); if (e.key === 'Escape') setEditing(null) }} />
                  ) : kzt(b.monthly_limit)}
                </td>
                <td className="actions">
                  {editing?.id === b.budget_id ? (
                    <>
                      <button className="btn btn-primary btn-sm" onClick={() => saveEdit(b)}>{t('common.save')}</button>
                      <button className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>{t('common.cancel')}</button>
                    </>
                  ) : (
                    <>
                      <button className="btn btn-ghost btn-sm" onClick={() => setEditing({ id: b.budget_id, value: b.monthly_limit })}>{t('common.edit')}</button>
                      <button className="btn btn-danger btn-sm" onClick={() => remove(b)}>{t('common.delete')}</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {budgets.data?.length === 0 && <tr><td colSpan={3} className="muted center">{t('admin.noLimits')}</td></tr>}
          </tbody>
        </table>
      </div>

      {free.length > 0 && (
        <form className="form-grid top-gap" onSubmit={add} noValidate>
          <Field label={t('common.category')} error={errors.category_id}>
            <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
              <option value="">{t('common.choose')}</option>
              {free.map((c) => <option key={c.category_id} value={c.category_id}>{categoryLabel(c)}</option>)}
            </select>
          </Field>
          <Field label={t('admin.limitPerMonth')} error={errors.monthly_limit}>
            <MoneyInput value={form.monthly_limit} onChange={(e) => setForm({ ...form, monthly_limit: e.target.value })} />
          </Field>
          <div className="form-actions"><button className="btn btn-primary">{t('admin.addLimit')}</button></div>
        </form>
      )}
    </section>
  )
}

function CategoriesTab() {
  const { t } = useI18n()
  const categories = useLoad(() => api.categories(), [])
  const [form, setForm] = useState({ category_name: '', description: '' })
  const [errors, setErrors] = useState<Errors>({})
  const [msg, setMsg] = useState<Msg>(null)

  async function add(e: FormEvent) {
    e.preventDefault()
    setMsg(null)
    const errs = validateCategory(form)
    setErrors(errs)
    if (hasErrors(errs)) return
    try {
      await api.createCategory({ category_name: form.category_name.trim(), description: form.description.trim() || null })
      setForm({ category_name: '', description: '' })
      setMsg({ kind: 'success', text: message('admin.categoryAdded') })
      await categories.reload()
    } catch (err) {
      setMsg({ kind: 'error', text: errorText(err) })
    }
  }

  async function toggle(c: Category) {
    try {
      await api.updateCategory(c.category_id, { is_active: !c.is_active })
      await categories.reload()
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) })
    }
  }

  return (
    <section className="section">
      <h2>{t('admin.categories')}</h2>
      <p className="muted small">{t('admin.categoriesHelp')}</p>
      {!categories.data && categories.loading && <p className="muted small">{t('common.loading')}</p>}
      {categories.error && <Alert>{categories.error}</Alert>}
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>{t('common.name')}</th><th>{t('common.description')}</th><th>{t('admin.status')}</th><th /></tr></thead>
          <tbody>
            {categories.data?.map((c) => (
              <tr key={c.category_id} className={c.is_active ? '' : 'row-muted'}>
                <td>{categoryLabel(c)}</td>
                <td className="muted">{categoryDescription(c)}</td>
                <td>{c.is_active ? <span className="badge badge-ok">{t('admin.active')}</span> : <span className="badge">{t('admin.inactive')}</span>}</td>
                <td className="actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => toggle(c)}>{c.is_active ? t('admin.disable') : t('common.enable')}</button>
                </td>
              </tr>
            ))}
            {categories.data?.length === 0 && <tr><td colSpan={4} className="muted center">{t('common.noData')}</td></tr>}
          </tbody>
        </table>
      </div>
      <form className="form-grid top-gap" onSubmit={add} noValidate>
        <Field label={t('common.name')} error={errors.category_name}>
          <input value={form.category_name} onChange={(e) => setForm({ ...form, category_name: e.target.value })} />
        </Field>
        <Field label={t('common.description')} error={errors.description} className="span-2">
          <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </Field>
        <div className="form-actions"><button className="btn btn-primary">{t('admin.addCategory')}</button></div>
      </form>
    </section>
  )
}

function UsersTab() {
  const { t } = useI18n()
  const { user: me } = useAuth()
  const users = useLoad(() => api.users(), [])
  const [msg, setMsg] = useState<Msg>(null)

  async function toggleRole(id: number, role: 'admin' | 'member') {
    setMsg(null)
    try {
      await api.setRole(id, role === 'admin' ? 'member' : 'admin')
      await users.reload()
    } catch (e) {
      setMsg({ kind: 'error', text: errorText(e) })
    }
  }

  return (
    <section className="section">
      <h2>{t('admin.members')}</h2>
      <p className="muted small">{t('admin.membersHelp')}</p>
      {!users.data && users.loading && <p className="muted small">{t('common.loading')}</p>}
      {users.error && <Alert>{users.error}</Alert>}
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <div className="table-wrap">
        <table>
          <thead><tr><th>{t('admin.colName')}</th><th>{t('common.email')}</th><th>{t('profile.role')}</th><th /></tr></thead>
          <tbody>
            {users.data?.map((u) => (
              <tr key={u.user_id}>
                <td>{u.full_name}{u.user_id === me?.user_id && <span className="muted"> {t('admin.you')}</span>}</td>
                <td className="muted">{u.email}</td>
                <td><span className={`badge badge-${u.role}`}>{u.role === 'admin' ? t('role.admin') : t('role.member')}</span></td>
                <td className="actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => toggleRole(u.user_id, u.role)}>
                    {u.role === 'admin' ? t('admin.makeMember') : t('admin.makeAdmin')}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
