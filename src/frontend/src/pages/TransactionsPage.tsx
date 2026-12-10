import { useMemo, useState } from 'react'
import { useI18n } from '../lib/i18n'
import { api } from '../api/client'
import type { Transaction } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import { Alert, Field, MoneyInput } from '../components/Field'
import { EmptyState, Skeleton, useToast } from '../components/Feedback'
import { categoryIcon, categoryLabel } from '../lib/categories'
import { MonthPicker } from '../components/MonthPicker'
import { KaspiImport } from '../components/KaspiImport'
import { RecurringSection } from '../components/RecurringSection'
import { SplitForm } from '../components/SplitForm'
import { TransactionForm } from '../components/TransactionForm'
import { SORTS, matchesSearch, sortKey, sortTransactions, validateRange, type Sort } from '../lib/filters'
import { dateLabel, kzt, monthStart } from '../lib/format'
import { errorText, msg } from '../lib/messages'
import { useLoad } from '../lib/useLoad'
import { useMonth } from '../lib/useMonth'
import { normalizeAmount, validateAmount } from '../lib/validation'

type Mode = 'none' | 'add' | 'split' | 'import'

export function TransactionsPage() {
  const { t, lang } = useI18n()
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const [month, setMonth] = useMonth()
  const [scope, setScope] = useState<'mine' | 'all'>('mine')
  const [categoryId, setCategoryId] = useState('')
  const [minAmount, setMinAmount] = useState('')
  const [maxAmount, setMaxAmount] = useState('')
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<Sort>('date_desc')
  const [mode, setMode] = useState<Mode>('none')
  const [editing, setEditing] = useState<number | null>(null)
  const toast = useToast()

  const minError = minAmount && validateAmount(minAmount) ? t('v.positive') : undefined
  const maxError = (maxAmount && validateAmount(maxAmount) ? t('v.positive') : undefined)
    ?? (!minError ? validateRange(normalizeAmount(minAmount), normalizeAmount(maxAmount)) : undefined)
  const min = minAmount && !minError ? normalizeAmount(minAmount) : undefined
  const max = maxAmount && !maxError ? normalizeAmount(maxAmount) : undefined
  const categories = useLoad(() => api.categories(), [])
  const list = useLoad(
    () => api.transactions({
      scope, month: monthStart(month),
      category_id: categoryId ? Number(categoryId) : undefined,
      min_amount: min, max_amount: max,
    }),
    [scope, month, categoryId, min, max],
  )

  // search and sort run in the browser on the loaded month
  const rows = useMemo(
    () => sortTransactions((list.data ?? []).filter((tx) => matchesSearch(tx, search, lang)), sort),
    [list.data, search, sort, lang],
  )
  const filtered = Boolean(categoryId || minAmount || maxAmount || search || sort !== 'date_desc')
  function resetFilters() {
    setCategoryId(''); setMinAmount(''); setMaxAmount(''); setSearch(''); setSort('date_desc')
  }
  const total = rows.reduce((s, tx) => s + Number(tx.amount), 0)

  // No "are you sure?" dialog: delete at once and offer "Undo" for 8 seconds instead
  async function remove(tx: Transaction) {
    try {
      await api.deleteTransaction(tx.transaction_id)
      toast(msg('tx.deleted', () => ({ amount: kzt(tx.amount), cat: categoryLabel(tx) })), {
        ms: 8000,
        action: { label: msg('tx.undo'), onClick: () => void restore(tx) },
      })
      await list.reload()
    } catch (e) {
      toast(errorText(e), { kind: 'error' })
    }
  }

  async function restore(tx: Transaction) {
    try {
      await api.createTransaction({
        category_id: tx.category_id, amount: tx.amount, transaction_date: tx.transaction_date, note: tx.note,
      })
      toast(msg('tx.restored'), { kind: 'info' })
      await list.reload()
    } catch (e) {
      toast(errorText(e), { kind: 'error' })
    }
  }

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('transactions.title')}</h1>
          <p className="muted">{scope === 'mine' ? t('transactions.mine') : t('transactions.all')}</p>
        </div>
        <div className="row-gap">
          <button className={`btn ${mode === 'add' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setMode(mode === 'add' ? 'none' : 'add')}>{t('tx.add')}</button>
          <button className={`btn ${mode === 'split' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setMode(mode === 'split' ? 'none' : 'split')}>{t('tx.split')}</button>
          <button className={`btn ${mode === 'import' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setMode(mode === 'import' ? 'none' : 'import')}>{t('tx.import')}</button>
        </div>
      </div>

      {mode === 'add' && categories.data && (
        <section className="section">
          <h2>{t('tx.newTitle')}</h2>
          <TransactionForm categories={categories.data} existing={list.data ?? []} onCancel={() => setMode('none')} onSubmit={async (d) => {
            await api.createTransaction(d)
            toast(msg('tx.saved'))
            await list.reload()
          }} />
        </section>
      )}
      {mode === 'import' && categories.data && (
        <section className="section">
          <h2>{t('tx.importTitle')}</h2>
          <KaspiImport categories={categories.data} onDone={() => { setMode('none'); void list.reload() }} />
        </section>
      )}
      {mode === 'split' && categories.data && (
        <section className="section">
          <h2>{t('tx.splitTitle')}</h2>
          <p className="muted small">{t('tx.splitHelp')}</p>
          <SplitForm categories={categories.data} onSubmit={async (items) => {
            await api.createSplit(items)
            toast(msg('tx.splitSaved', { n: items.length }))
            setMode('none')
            await list.reload()
          }} />
        </section>
      )}

      <section className="section">
        <div className="filters">
          <MonthPicker value={month} onChange={setMonth} />
          <Field label={t('common.category')}>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
              <option value="">{t('tx.all')}</option>
              {categories.data?.map((c) => <option key={c.category_id} value={c.category_id}>{categoryLabel(c)}</option>)}
            </select>
          </Field>
          <Field label={t('tx.min')} error={minError}>
            <MoneyInput placeholder="10000" value={minAmount} onChange={(e) => setMinAmount(e.target.value)} />
          </Field>
          <Field label={t('tx.max')} error={maxError}>
            <MoneyInput placeholder="50000" value={maxAmount} onChange={(e) => setMaxAmount(e.target.value)} />
          </Field>
          <Field label={t('tx.search')}>
            <input type="search" placeholder={t('tx.searchPlaceholder')} value={search} onChange={(e) => setSearch(e.target.value)} />
          </Field>
          <Field label={t('tx.sort')}>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              {SORTS.map((s) => <option key={s} value={s}>{t(sortKey(s))}</option>)}
            </select>
          </Field>
          {isAdmin && (
            <Field label={t('tx.show')}>
              <select value={scope} onChange={(e) => setScope(e.target.value as 'mine' | 'all')}>
                <option value="mine">{t('tx.scopeMine')}</option>
                <option value="all">{t('tx.scopeAll')}</option>
              </select>
            </Field>
          )}
          {filtered && <button className="btn btn-ghost" onClick={resetFilters}>{t('tx.reset')}</button>}
        </div>

        {list.error && <Alert>{list.error}</Alert>}
        <div className="table-wrap">
          <table className="stack-mobile">
            <thead>
              <tr>
                <th>{t('common.date')}</th>
                {scope === 'all' && <th>{t('tx.who')}</th>}
                <th>{t('common.category')}</th>
                <th>{t('common.note')}</th>
                <th className="num">{t('common.amount')}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((tx) => editing === tx.transaction_id && categories.data ? (
                <tr key={tx.transaction_id}>
                  <td colSpan={scope === 'all' ? 6 : 5}>
                    <TransactionForm categories={categories.data} existing={list.data ?? []} initial={tx} submitLabel={t('common.save')}
                      onCancel={() => setEditing(null)}
                      onSubmit={async (d) => {
                        await api.updateTransaction(tx.transaction_id, d)
                        setEditing(null)
                        toast(msg('tx.changesSaved'))
                        await list.reload()
                      }} />
                  </td>
                </tr>
              ) : (
                <tr key={tx.transaction_id}>
                  <td data-label={t('common.date')}>{dateLabel(tx.transaction_date)}</td>
                  {scope === 'all' && <td data-label={t('tx.who')}>{tx.user_full_name}</td>}
                  <td data-label={t('common.category')} className="cell-title"><span className="cat-icon" aria-hidden>{categoryIcon(tx.category_name)}</span>{categoryLabel(tx)}</td>
                  <td data-label={t('common.note')} className={`muted ${tx.is_mine && !tx.note ? 'cell-empty' : ''}`}>{tx.is_mine ? tx.note ?? '' : <span role="img" aria-label={t('tx.privateNote')}>🔒</span>}</td>
                  <td data-label={t('common.amount')} className="num cell-amount">{kzt(tx.amount)}</td>
                  <td className="actions">
                    {tx.is_mine && (
                      <>
                        <button className="btn btn-ghost btn-sm" onClick={() => setEditing(tx.transaction_id)}>{t('common.edit')}</button>
                        <button className="btn btn-danger btn-sm" onClick={() => remove(tx)}>{t('common.delete')}</button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {list.loading && !list.data && (
                <tr><td colSpan={6}><Skeleton rows={4} /></td></tr>
              )}
              {!list.loading && rows.length === 0 && (
                <tr><td colSpan={6}>
                  {filtered ? (
                    <EmptyState icon="🔍" title={t('tx.notFound')} text={t('tx.notFoundText')}
                      action={<button className="btn btn-ghost btn-sm" onClick={resetFilters}>{t('tx.resetFilters')}</button>} />
                  ) : (
                    <EmptyState icon="🧾" title={t('tx.emptyTitle')} text={t('tx.emptyText')}
                      action={<button className="btn btn-primary btn-sm" onClick={() => setMode('add')}>{t('tx.addFirst')}</button>} />
                  )}
                </td></tr>
              )}
            </tbody>
            {rows.length > 0 && (
              <tfoot>
                <tr><td colSpan={scope === 'all' ? 4 : 3}>{t('tx.total', { n: rows.length })}</td><td className="num">{kzt(total)}</td><td /></tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>
      {categories.data && <RecurringSection categories={categories.data} onChanged={() => void list.reload()} />}
    </>
  )
}
