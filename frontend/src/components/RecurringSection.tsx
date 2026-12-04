import { useState, type FormEvent } from 'react'
import { api } from '../api/client'
import type { Category } from '../api/types'
import { categoryIcon } from '../lib/categories'
import { kzt } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { useLoad } from '../lib/useLoad'
import { hasErrors, normalizeAmount, validateRecurring, type Errors } from '../lib/validation'
import { Field, MoneyInput } from './Field'
import { EmptyState, useToast } from './Feedback'

const EMPTY = { category_id: '', amount: '', day_of_month: '1', note: '' }

/** Monthly payments (subscriptions, rent, internet). The server turns them into expenses on their day. */
export function RecurringSection({ categories, onChanged }: { categories: Category[]; onChanged: () => void }) {
  const list = useLoad(() => api.recurring(), [])
  const toast = useToast()
  const { t } = useI18n()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState<Errors>({})
  const [open, setOpen] = useState(false)
  const rows = list.data ?? []
  const monthly = rows.filter((r) => r.is_active).reduce((s, r) => s + Number(r.amount), 0)

  const set = (k: keyof typeof EMPTY) => (e: { target: { value: string } }) => {
    setForm({ ...form, [k]: e.target.value })
    if (errors[k]) setErrors({ ...errors, [k]: '' })
  }

  async function run(action: () => Promise<unknown>, done: string) {
    try {
      await action()
      toast(done)
      await list.reload()
      onChanged() // today's payment may already have been created
    } catch (e) {
      toast((e as Error).message, { kind: 'error' })
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const errs = validateRecurring(form)
    setErrors(errs)
    if (hasErrors(errs)) return
    await run(() => api.createRecurring({
      category_id: Number(form.category_id), amount: normalizeAmount(form.amount),
      day_of_month: Number(form.day_of_month), note: form.note.trim() || null,
    }), t('rec.added'))
    setForm(EMPTY)
    setOpen(false)
  }

  return (
    <section className="section">
      <div className="card-head">
        <h2>{t('rec.title')}</h2>
        <button className={`btn btn-sm ${open ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setOpen(!open)}>{t('rec.add')}</button>
      </div>
      <p className="muted small">
        {t('rec.help')}
        {monthly > 0 && <> {t('rec.total')} <b>{kzt(monthly)}</b>.</>}
      </p>

      {open && (
        <form className="form-grid" onSubmit={submit} noValidate>
          <Field label={t('common.category')} error={errors.category_id}>
            <select value={form.category_id} onChange={set('category_id')}>
              <option value="">{t('common.choose')}</option>
              {categories.filter((c) => c.is_active).map((c) => <option key={c.category_id} value={c.category_id}>{c.category_name}</option>)}
            </select>
          </Field>
          <Field label={t('common.amount')} error={errors.amount}>
            <MoneyInput placeholder="2990" value={form.amount} onChange={set('amount')} />
          </Field>
          <Field label={t('rec.day')} error={errors.day_of_month} hint={t('rec.dayHint')}>
            <input type="number" min={1} max={28} value={form.day_of_month} onChange={set('day_of_month')} />
          </Field>
          <Field label={t('common.name')} error={errors.note}>
            <input maxLength={220} placeholder={t('rec.placeholder')} value={form.note} onChange={set('note')} />
          </Field>
          <div className="form-actions">
            <button className="btn btn-primary">{t('common.save')}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>{t('common.cancel')}</button>
          </div>
        </form>
      )}

      {!list.loading && rows.length === 0 && !open && (
        <EmptyState icon="🔁" title={t('rec.emptyTitle')} text={t('rec.emptyText')} />
      )}
      <ul className="list">
        {rows.map((r) => (
          <li key={r.recurring_id} className={r.is_active ? '' : 'row-muted'}>
            <span className="cat-badge" aria-hidden>{categoryIcon(r.category_name)}</span>
            <div className="grow">
              <b>{r.note ?? r.category_name}</b>
              <span className="muted small">{r.category_name} · {t('rec.every', { day: r.day_of_month })}{r.is_active ? '' : ` · ${t('rec.paused')}`}</span>
            </div>
            <span className="amount">{kzt(r.amount)}</span>
            <button className="btn btn-ghost btn-sm" onClick={() => run(
              () => api.updateRecurring(r.recurring_id, { is_active: !r.is_active }),
              r.is_active ? t('rec.pausedToast') : t('rec.resumedToast'))}>
              {r.is_active ? t('rec.pause') : t('common.enable')}
            </button>
            <button className="btn btn-danger btn-sm" onClick={() => run(
              () => api.deleteRecurring(r.recurring_id), t('rec.deleted'))}>{t('common.delete')}</button>
          </li>
        ))}
      </ul>
    </section>
  )
}
