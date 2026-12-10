import { useState, type FormEvent } from 'react'
import { api } from '../api/client'
import type { Category, Recurring } from '../api/types'
import { categoryIcon, categoryLabel } from '../lib/categories'
import { dateLabel, kzt } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { errorText, msg } from '../lib/messages'
import type { Key } from '../lib/i18nCore'
import { useLoad } from '../lib/useLoad'
import { hasErrors, normalizeAmount, validateRecurring, type Errors } from '../lib/validation'
import { Alert, Field, MoneyInput } from './Field'
import { EmptyState, useToast } from './Feedback'

const EMPTY = { category_id: '', amount: '', day_of_month: '1', note: '' }

/** Monthly payments (subscriptions, rent, internet). The server turns them into expenses on their day
 *  and sends notifications about it (see the bell in the header and the profile settings). */
export function RecurringSection({ categories, onChanged }: { categories: Category[]; onChanged: () => void }) {
  const { t } = useI18n()
  const list = useLoad(() => api.recurring(), [])
  const toast = useToast()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState<Errors>({})
  const [open, setOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null) // null: the form adds a new payment
  const rows = list.data ?? []
  const monthly = rows.filter((r) => r.is_active).reduce((s, r) => s + Number(r.amount), 0)

  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => {
    setForm({ ...form, [k]: e.target.value })
    if (errors[k]) setErrors({ ...errors, [k]: '' })
  }

  /** Runs a request, shows the result and reloads. Returns false if the request failed. */
  async function run(action: () => Promise<unknown>, done: Key): Promise<boolean> {
    try {
      await action()
      toast(msg(done))
      await list.reload()
      onChanged() // today's payment may already have been created
      return true
    } catch (e) {
      toast(errorText(e), { kind: 'error' })
      return false
    }
  }

  function closeForm() {
    setForm(EMPTY)
    setErrors({})
    setEditingId(null)
    setOpen(false)
  }

  function startEdit(r: Recurring) {
    setForm({ category_id: String(r.category_id), amount: r.amount, day_of_month: String(r.day_of_month), note: r.note ?? '' })
    setErrors({})
    setEditingId(r.recurring_id)
    setOpen(true)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const errs = validateRecurring(form)
    setErrors(errs)
    if (hasErrors(errs)) return
    const data = {
      category_id: Number(form.category_id), amount: normalizeAmount(form.amount),
      day_of_month: Number(form.day_of_month), note: form.note.trim() || null,
    }
    const ok = editingId === null
      ? await run(() => api.createRecurring(data), 'rec.added')
      : await run(() => api.updateRecurring(editingId, data), 'rec.updated')
    if (ok) closeForm()
  }

  async function remove(r: Recurring) {
    if (!window.confirm(t('rec.confirmDelete'))) return
    await run(() => api.deleteRecurring(r.recurring_id), 'rec.deleted')
    if (editingId === r.recurring_id) closeForm()
  }

  // a disabled category stays in the list while editing a payment that already uses it
  const options = categories.filter((c) => c.is_active || String(c.category_id) === form.category_id)

  return (
    <section className="section">
      <div className="card-head">
        <h2>{t('rec.title')}</h2>
        <button className={`btn btn-sm ${open ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => (open ? closeForm() : setOpen(true))}>{t('rec.add')}</button>
      </div>
      <p className="muted small">
        {t('rec.hint')}
        {monthly > 0 && <> {t('rec.total')}: <b>{kzt(monthly)}</b>.</>}
      </p>

      {open && (
        <form className="form-grid" onSubmit={submit} noValidate>
          {editingId !== null && <h3 className="span-all">{t('rec.editTitle')}</h3>}
          <Field label={t('rec.category')} error={errors.category_id}>
            <select value={form.category_id} onChange={set('category_id')}>
              <option value="">{t('rec.choose')}</option>
              {options.map((c) => <option key={c.category_id} value={c.category_id}>{categoryLabel(c)}</option>)}
            </select>
          </Field>
          <Field label={t('rec.amount')} error={errors.amount}>
            <MoneyInput placeholder="2990" value={form.amount} onChange={set('amount')} />
          </Field>
          <Field label={t('rec.day')} error={errors.day_of_month} hint={t('rec.dayHint')}>
            <input type="number" min={1} max={28} value={form.day_of_month} onChange={set('day_of_month')} />
          </Field>
          <Field label={t('rec.name')} error={errors.note}>
            <input maxLength={220} placeholder={t('rec.namePlaceholder')} value={form.note} onChange={set('note')} />
          </Field>
          <div className="form-actions">
            <button className="btn btn-primary">{t('rec.save')}</button>
            <button type="button" className="btn btn-ghost" onClick={closeForm}>{t('rec.cancel')}</button>
          </div>
        </form>
      )}

      {!list.data && list.loading && <p className="muted small">{t('common.loading')}</p>}
      {list.error && <Alert>{list.error}</Alert>}
      {!list.loading && !list.error && rows.length === 0 && !open && (
        <EmptyState icon="🔁" title={t('rec.emptyTitle')} text={t('rec.emptyText')} />
      )}
      <ul className="list">
        {rows.map((r) => (
          <li key={r.recurring_id} className={`rec-row ${r.is_active ? '' : 'row-muted'}`}>
            <span className="cat-badge" aria-hidden>{categoryIcon(r.category_name)}</span>
            <div className="grow">
              <b>{r.note ?? categoryLabel(r)}</b>
              <span className="muted small">
                {categoryLabel(r)} · {t('rec.everyDay', { day: r.day_of_month })}{r.is_active ? '' : ` · ${t('rec.paused')}`}
              </span>
              {r.is_active && !r.category_active && <span className="rec-warn small">⚠️ {t('rec.categoryOff')}</span>}
              {r.is_active && r.category_active && r.next_payment_date && (
                <span className="muted small">
                  {r.charged_this_month && <span className="badge badge-ok">✓ {t('rec.chargedThisMonth')}</span>}{' '}
                  {t('rec.next', { date: dateLabel(r.next_payment_date) })}
                </span>
              )}
            </div>
            <span className="amount">{kzt(r.amount)}</span>
            <span className="rec-actions">
              <button className="btn btn-ghost btn-sm" onClick={() => startEdit(r)}>{t('rec.edit')}</button>
              <button className="btn btn-ghost btn-sm" onClick={() => run(
                () => api.updateRecurring(r.recurring_id, { is_active: !r.is_active }),
                r.is_active ? 'rec.toastPaused' : 'rec.toastResumed')}>
                {r.is_active ? t('rec.pause') : t('rec.resume')}
              </button>
              <button className="btn btn-danger btn-sm" onClick={() => remove(r)}>{t('rec.delete')}</button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
