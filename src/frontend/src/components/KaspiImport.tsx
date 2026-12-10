import { useState } from 'react'
import { api } from '../api/client'
import type { Category, ImportRow } from '../api/types'
import { categoryLabel } from '../lib/categories'
import { errorText, msg, type UiText } from '../lib/messages'
import { kaspiOperationLabel } from '../lib/kaspiOperation'
import { dateLabel, kzt } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { Alert } from './Field'
import { useToast } from './Feedback'

type Row = ImportRow & { key: number }

/** Upload a Kaspi Gold PDF statement, check the rows, import the ticked ones in one go. */
export function KaspiImport({ categories, onDone }: { categories: Category[]; onDone: () => void }) {
  const toast = useToast()
  const { t } = useI18n()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [income, setIncome] = useState(0)
  const [error, setError] = useState<UiText | null>(null)
  const [busy, setBusy] = useState(false)
  const active = categories.filter((c) => c.is_active)

  async function upload(file: File | undefined) {
    if (!file) return
    setError(null)
    if (file.size > 5 * 1024 * 1024) return setError(msg('err.fileTooBig'))
    setBusy(true)
    try {
      const res = await api.importKaspi(file)
      setRows(res.rows.map((r, key) => ({ ...r, key })))
      setIncome(res.skipped_income)
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  const update = (key: number, patch: Partial<Row>) =>
    setRows((all) => all?.map((r) => (r.key === key ? { ...r, ...patch } : r)) ?? null)

  const chosen = rows?.filter((r) => r.selected) ?? []
  const missingCategory = chosen.filter((r) => !r.category_id).length

  async function save() {
    if (missingCategory) return setError(msg('kaspi.missingCategory', { n: missingCategory }))
    setBusy(true)
    try {
      const saved = await api.confirmImport(chosen.map((r) => ({
        category_id: r.category_id!, amount: r.amount, transaction_date: r.transaction_date,
        note: r.details || null,
      })))
      toast(msg('kaspi.imported', { n: saved.length }))
      setRows(null)
      onDone()
    } catch (e) {
      setError(errorText(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="form-stack import-box">
      <p className="muted small">
        {t('kaspi.help')}
      </p>
      {error && <Alert>{error}</Alert>}
      <label className="btn btn-ghost file-btn">
        {busy && !rows ? t('kaspi.reading') : t('kaspi.choose')}
        <input type="file" accept="application/pdf,.pdf" hidden disabled={busy}
          onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = '' }} />
      </label>

      {rows && (
        <>
          <p className="small">
            {t('kaspi.found')}: <b>{rows.length}</b>{income > 0 && `, ${t('kaspi.skippedIncome', { n: income })}`}.
            {' '}{t('kaspi.selected')}: <b>{chosen.length}</b> · {kzt(chosen.reduce((s, r) => s + Number(r.amount), 0))}.
          </p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th /><th>{t('common.date')}</th><th>{t('common.description')}</th><th>{t('common.category')}</th><th className="num">{t('common.amount')}</th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key} className={r.selected ? '' : 'row-muted'}>
                    <td><input type="checkbox" className="check" checked={r.selected}
                      aria-label={t('kaspi.importRow', { name: r.details || kaspiOperationLabel(r.operation) })} onChange={(e) => update(r.key, { selected: e.target.checked })} /></td>
                    <td>{dateLabel(r.transaction_date)}</td>
                    <td>
                      {r.details || kaspiOperationLabel(r.operation)}
                      {r.details && <span className="muted small"> · {kaspiOperationLabel(r.operation)}</span>}
                      {r.duplicate && <span className="badge badge-bad"> {t('kaspi.duplicate')}</span>}
                    </td>
                    <td>
                      <select aria-label={t('common.category')} value={r.category_id ?? ''} onChange={(e) => update(r.key, { category_id: e.target.value ? Number(e.target.value) : null })}>
                        <option value="">{t('common.choose')}</option>
                        {active.map((c) => <option key={c.category_id} value={c.category_id}>{categoryLabel(c)}</option>)}
                      </select>
                    </td>
                    <td className="num">{kzt(r.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" disabled={busy || chosen.length === 0} onClick={save}>
              {busy ? t('kaspi.importing') : t('kaspi.importN', { n: chosen.length })}
            </button>
            <button className="btn btn-ghost" onClick={() => setRows(null)}>{t('common.cancel')}</button>
          </div>
        </>
      )}
    </div>
  )
}
