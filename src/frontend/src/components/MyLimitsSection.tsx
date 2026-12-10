import { useState, type FormEvent } from 'react'
import { api } from '../api/client'
import type { Category, PersonalBudget } from '../api/types'
import { categoryIcon, categoryLabel } from '../lib/categories'
import { kzt, monthStart } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { msg, errorText } from '../lib/messages'
import type { Key } from '../lib/i18nCore'
import { useLoad } from '../lib/useLoad'
import { hasErrors, normalizeAmount, validateAmount, validateBudget, type Errors } from '../lib/validation'
import { Field, MoneyInput } from './Field'
import { EmptyState, useToast } from './Feedback'

const EMPTY = { category_id: '', monthly_limit: '' }

/** Personal limits: any member sets their own monthly limit per category. */
export function MyLimitsSection({ month, categories, onChanged }: {
  month: string
  categories: Category[]
  onChanged: () => void
}) {
  const list = useLoad(() => api.myBudgets(monthStart(month)), [month])
  const toast = useToast()
  const { t } = useI18n()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState<Errors>({})
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<{ id: number; value: string } | null>(null)
  const rows = list.data ?? []
  const used = new Set(rows.map((b) => b.category_id))
  const free = categories.filter((c) => c.is_active && !used.has(c.category_id))

  async function run(action: () => Promise<unknown>, done: Key): Promise<boolean> {
    try {
      await action()
      toast(msg(done))
      await list.reload()
      onChanged()
      return true
    } catch (e) {
      toast(errorText(e), { kind: 'error' })
      return false
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const errs = validateBudget({ ...form, month })
    setErrors(errs)
    if (hasErrors(errs)) return
    const ok = await run(() => api.createMyBudget({
      category_id: Number(form.category_id), month_start: monthStart(month),
      monthly_limit: normalizeAmount(form.monthly_limit),
    }), 'my.added')
    if (ok) { setForm(EMPTY); setOpen(false) }
  }

  async function saveEdit(b: PersonalBudget) {
    if (!editing) return
    const err = validateAmount(editing.value)
    if (err) return toast(err, { kind: 'error' })
    if (await run(() => api.updateMyBudget(b.personal_budget_id, normalizeAmount(editing.value)), 'my.updated')) {
      setEditing(null)
    }
  }

  function remove(b: PersonalBudget) {
    if (!confirm(t('my.confirmDelete', { cat: categoryLabel(b) }))) return
    void run(() => api.deleteMyBudget(b.personal_budget_id), 'my.deleted')
  }

  return (
    <section className="section">
      <div className="card-head">
        <h2>{t('my.title')}</h2>
        {free.length > 0 && (
          <button className={`btn btn-sm ${open ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setOpen(!open)}>{t('my.add')}</button>
        )}
      </div>
      <p className="muted small">
        {t('my.help')}
      </p>

      {open && (
        <form className="form-grid" onSubmit={submit} noValidate>
          <Field label={t('common.category')} error={errors.category_id}>
            <select value={form.category_id} onChange={(e) => { setForm({ ...form, category_id: e.target.value }); setErrors({ ...errors, category_id: '' }) }}>
              <option value="">{t('common.choose')}</option>
              {free.map((c) => <option key={c.category_id} value={c.category_id}>{categoryLabel(c)}</option>)}
            </select>
          </Field>
          <Field label={t('my.limitLabel')} error={errors.monthly_limit}>
            <MoneyInput placeholder="30000" value={form.monthly_limit}
              onChange={(e) => { setForm({ ...form, monthly_limit: e.target.value }); setErrors({ ...errors, monthly_limit: '' }) }} />
          </Field>
          <div className="form-actions">
            <button className="btn btn-primary">{t('common.save')}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>{t('common.cancel')}</button>
          </div>
        </form>
      )}

      {!list.loading && rows.length === 0 && !open && (
        <EmptyState icon="🎯" title={t('my.emptyTitle')}
          text={t('my.emptyText')} />
      )}

      <div className="bars top-gap">
        {rows.map((b) => {
          const pct = Math.min(100, (Number(b.spent) / Number(b.monthly_limit)) * 100)
          const isEditing = editing?.id === b.personal_budget_id
          return (
            <div key={b.personal_budget_id}>
              <div className="bar-label">
                <b><span className="cat-icon" aria-hidden>{categoryIcon(b.category_name)}</span>{categoryLabel(b)}</b>
                {isEditing ? (
                  <span className="actions">
                    <input className="inline-input" inputMode="decimal" value={editing.value} aria-label={t('my.limitLabel')} autoFocus
                      onChange={(e) => setEditing({ id: b.personal_budget_id, value: e.target.value })}
                      onKeyDown={(e) => { if (e.key === 'Enter') void saveEdit(b); if (e.key === 'Escape') setEditing(null) }} />
                    <button className="btn btn-primary btn-sm" onClick={() => void saveEdit(b)}>{t('common.save')}</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>{t('common.cancel')}</button>
                  </span>
                ) : (
                  <span className="muted">
                    {t('common.spentOf', { spent: kzt(b.spent), limit: kzt(b.monthly_limit) })}
                    {b.over_limit
                      ? <> · <b className="text-bad">{t('common.overBy', { amount: kzt(-Number(b.remaining)) })}</b></>
                      : <> · {t('common.left', { amount: kzt(b.remaining) })}</>}
                    {' '}
                    <button className="btn btn-ghost btn-sm" onClick={() => setEditing({ id: b.personal_budget_id, value: b.monthly_limit })}>{t('common.edit')}</button>
                    <button className="btn btn-danger btn-sm" onClick={() => remove(b)}>{t('common.delete')}</button>
                  </span>
                )}
              </div>
              <div className="bar"><div className={`bar-fill ${b.over_limit ? 'bad' : pct > 80 ? 'warn' : ''}`} style={{ width: `${pct}%` }} /></div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
