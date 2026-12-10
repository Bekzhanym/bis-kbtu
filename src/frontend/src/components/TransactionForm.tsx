import { useState, type FormEvent } from 'react'
import type { Category, MonthlyReport, Transaction, TransactionInput } from '../api/types'
import { categoryLabel } from '../lib/categories'
import { errorText, msg, type UiText } from '../lib/messages'
import { today } from '../lib/format'
import { checkBeforeSave, isFutureDate } from '../lib/guards'
import { useI18n } from '../lib/i18n'
import { hasErrors, normalizeAmount, validateTransaction, type Errors } from '../lib/validation'
import { Alert, Field, MoneyInput } from './Field'

type Props = {
  categories: Category[]
  initial?: Transaction
  submitLabel?: string
  onSubmit: (data: TransactionInput) => Promise<void>
  onCancel?: () => void
  /** expenses already loaded on the page: used to catch duplicates and typos */
  existing?: Transaction[]
  /** report for the month: used to warn before a limit is exceeded */
  report?: MonthlyReport | null
}

export function TransactionForm({ categories, initial, submitLabel, onSubmit, onCancel, existing, report }: Props) {
  const { t } = useI18n()
  const active = categories.filter((c) => c.is_active || c.category_id === initial?.category_id)
  const [form, setForm] = useState({
    category_id: String(initial?.category_id ?? ''),
    amount: initial?.amount ?? '',
    transaction_date: initial?.transaction_date ?? today(),
    note: initial?.note ?? '',
  })
  const [errors, setErrors] = useState<Errors>({})
  const [serverError, setServerError] = useState<UiText | null>(null)
  const [saving, setSaving] = useState(false)
  // warnings the user has already seen; a second click on "save" means "yes, I'm sure"
  const [needsConfirmation, setNeedsConfirmation] = useState(false)

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => {
    setForm({ ...form, [k]: e.target.value })
    if (errors[k]) setErrors({ ...errors, [k]: '' })
    setNeedsConfirmation(false)
  }

  const toInput = (): TransactionInput => ({
    category_id: Number(form.category_id),
    amount: normalizeAmount(form.amount),
    transaction_date: form.transaction_date,
    note: form.note.trim() || null,
  })

  async function submit(e: FormEvent) {
    e.preventDefault()
    setServerError(null)
    const errs = validateTransaction(form)
    if (!errs.transaction_date && isFutureDate(form.transaction_date, today())) {
      errs.transaction_date = msg('v.dateFuture')
    }
    setErrors(errs)
    if (hasErrors(errs)) return
    const input = toInput()
    const confirmNeeded = checkBeforeSave(input, { existing, report, ignoreId: initial?.transaction_id })
      .filter((w) => w.kind === 'confirm')
    if (confirmNeeded.length && !needsConfirmation) {
      setNeedsConfirmation(true) // show the question, do not save yet
      return
    }
    setSaving(true)
    try {
      await onSubmit(input)
      setNeedsConfirmation(false)
      if (!initial) setForm({ ...form, amount: '', note: '' })
    } catch (err) {
      setServerError(errorText(err))
    } finally {
      setSaving(false)
    }
  }

  // limit preview updates while typing (only once the amount and category are valid)
  const pending = needsConfirmation ? checkBeforeSave(toInput(), { existing, report, ignoreId: initial?.transaction_id })
    .filter((w) => w.kind === 'confirm') : []
  const ready = form.category_id && !validateTransaction(form).amount
  const liveInfo = ready ? checkBeforeSave(toInput(), { report }).filter((w) => w.kind === 'info') : []

  return (
    <form className="form-grid" onSubmit={submit} noValidate>
      {serverError && <Alert>{serverError}</Alert>}
      <Field label={t('common.category')} error={errors.category_id}>
        <select value={form.category_id} onChange={set('category_id')}>
          <option value="">{t('common.choose')}</option>
          {active.map((c) => <option key={c.category_id} value={c.category_id}>{categoryLabel(c)}</option>)}
        </select>
      </Field>
      <Field label={t('common.amount')} error={errors.amount}>
        <MoneyInput placeholder="6000" value={form.amount} onChange={set('amount')} />
      </Field>
      <Field label={t('common.date')} error={errors.transaction_date}>
        <input type="date" max={today()} value={form.transaction_date} onChange={set('transaction_date')} />
      </Field>
      <Field label={t('common.note')} error={errors.note} hint={t('tx.noteHint')} className="span-2">
        <input maxLength={220} placeholder={t('tx.notePlaceholder')} value={form.note} onChange={set('note')} />
      </Field>
      {liveInfo.map((w) => <Alert kind="warning" key={w.text}>{w.text}</Alert>)}
      {pending.map((w) => <Alert kind="warning" key={w.text}><b>{t('tx.check')}</b> {w.text}</Alert>)}
      <div className="form-actions">
        <button className="btn btn-primary" disabled={saving}>
          {saving ? t('common.saving') : pending.length ? t('tx.confirmSave') : submitLabel ?? t('tx.addSubmit')}
        </button>
        {pending.length > 0 && <button type="button" className="btn btn-ghost" onClick={() => setNeedsConfirmation(false)}>{t('tx.fix')}</button>}
        {onCancel && <button type="button" className="btn btn-ghost" onClick={onCancel}>{t('common.cancel')}</button>}
      </div>
    </form>
  )
}
