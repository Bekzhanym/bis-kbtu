import { useState, type FormEvent } from 'react'
import type { Category, TransactionInput } from '../api/types'
import { categoryLabel } from '../lib/categories'
import { errorText, showText, type UiText } from '../lib/messages'
import { kzt, today } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { normalizeAmount, validateAmount, validateCategoryId, validateDate, validateNote } from '../lib/validation'
import { Alert, Field, MoneyInput } from './Field'

type Row = { category_id: string; amount: string }
type Props = { categories: Category[]; onSubmit: (items: TransactionInput[]) => Promise<void> }

/** One receipt split into several categories. Saved atomically: all rows or none. */
export function SplitForm({ categories, onSubmit }: Props) {
  const { t } = useI18n()
  const active = categories.filter((c) => c.is_active)
  const [rows, setRows] = useState<Row[]>([{ category_id: '', amount: '' }, { category_id: '', amount: '' }])
  const [date, setDate] = useState(today())
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState<Record<string, UiText>>({})
  const [serverError, setServerError] = useState<UiText | null>(null)
  const [saving, setSaving] = useState(false)

  const total = rows.reduce((s, r) => s + (validateAmount(r.amount) ? 0 : Number(normalizeAmount(r.amount))), 0)
  const update = (i: number, k: keyof Row, v: string) => setRows(rows.map((r, j) => (j === i ? { ...r, [k]: v } : r)))

  async function submit(e: FormEvent) {
    e.preventDefault()
    setServerError(null)
    const errs: Record<string, UiText> = {}
    rows.forEach((r, i) => {
      const c = validateCategoryId(r.category_id)
      const a = validateAmount(r.amount)
      if (c) errs[`c${i}`] = c
      if (a) errs[`a${i}`] = a
    })
    const d = validateDate(date)
    const n = validateNote(note)
    if (d) errs.date = d
    if (n) errs.note = n
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      await onSubmit(rows.map((r) => ({
        category_id: Number(r.category_id), amount: normalizeAmount(r.amount),
        transaction_date: date, note: note.trim() || null,
      })))
      setRows([{ category_id: '', amount: '' }, { category_id: '', amount: '' }])
      setNote('')
    } catch (err) {
      setServerError(errorText(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="split-form">
      {serverError && <Alert>{showText(serverError)}. {t('split.notSaved')}</Alert>}
      {rows.map((r, i) => (
        <div className="split-row" key={i}>
          <Field label={t('split.partCategory', { n: i + 1 })} error={errors[`c${i}`]}>
            <select value={r.category_id} onChange={(e) => update(i, 'category_id', e.target.value)}>
              <option value="">{t('common.choose')}</option>
              {active.map((c) => <option key={c.category_id} value={c.category_id}>{categoryLabel(c)}</option>)}
            </select>
          </Field>
          <Field label={t('common.amount')} error={errors[`a${i}`]}>
            <MoneyInput value={r.amount} onChange={(e) => update(i, 'amount', e.target.value)} />
          </Field>
          {rows.length > 2 && (
            <button type="button" className="btn btn-ghost btn-sm split-remove"
              onClick={() => setRows(rows.filter((_, j) => j !== i))} aria-label={t('split.removePart')}>✕</button>
          )}
        </div>
      ))}
      <div className="form-grid">
        <Field label={t('split.date')} error={errors.date}>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label={t('common.note')} error={errors.note} className="span-2">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('split.notePlaceholder')} />
        </Field>
      </div>
      <div className="form-actions">
        {rows.length < 20 && (
          <button type="button" className="btn btn-ghost" onClick={() => setRows([...rows, { category_id: '', amount: '' }])}>
            {t('split.addPart')}
          </button>
        )}
        <span className="muted">{t('split.total')} <b>{kzt(total)}</b></span>
        <button className="btn btn-primary" disabled={saving}>{saving ? t('common.saving') : t('split.save')}</button>
      </div>
    </form>
  )
}
