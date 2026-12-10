import { Link } from 'react-router-dom'
import { useI18n } from '../lib/i18n'
import { api } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Alert, ProgressPanel } from '../components/Field'
import { MonthPicker } from '../components/MonthPicker'
import { Achievements } from '../components/Achievements'
import { EmptyState, Skeleton, useToast } from '../components/Feedback'
import { TransactionForm } from '../components/TransactionForm'
import { categoryIcon, categoryLabel } from '../lib/categories'
import { dailyTotals } from '../lib/filters'
import { dateLabel, kzt, monthLabel, monthStart, percent } from '../lib/format'
import { useLoad } from '../lib/useLoad'
import { msg } from '../lib/messages'
import { useMonth } from '../lib/useMonth'
import { MyLimitsSection } from '../components/MyLimitsSection'

export function DashboardPage() {
  const { t, tn } = useI18n()
  const { user } = useAuth()
  const toast = useToast()
  const [month, setMonth] = useMonth()
  const report = useLoad(() => api.monthlyReport(monthStart(month)), [month])
  const recent = useLoad(() => api.transactions({ month: monthStart(month) }), [month])
  const categories = useLoad(() => api.categories(), [])
  const compare = useLoad(() => api.compareMonths(monthStart(month)), [month])

  const r = report.data
  const over = r?.categories.filter((c) => c.over_limit) ?? []
  const myOver = r?.categories.filter((c) => c.my_over_limit) ?? []
  const remaining = r ? Number(r.total_limit) - Number(r.total_spent) : 0
  const days = dailyTotals(recent.data ?? [], month)
  const peak = Math.max(...days, 1)
  const cmp = compare.data
  const cmpText = !cmp ? '—'
    : cmp.diff_pct === null ? t('common.noData')
    : percent(cmp.diff_pct, true)
  // share of each category in the family total, largest first
  const shares = r && Number(r.total_spent) > 0
    ? r.categories.filter((c) => Number(c.spent) > 0)
      .map((c) => ({ ...c, pct: (Number(c.spent) / Number(r.total_spent)) * 100 }))
      .sort((a, b) => b.pct - a.pct)
    : []

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('dashboard.hello')}, {user?.full_name.split(' ')[0]}</h1>
          <p className="muted">{t('dashboard.subtitle')}</p>
        </div>
        <MonthPicker value={month} onChange={setMonth} />
      </div>

      <div className="with-aside">
        <div className="content">
          {report.error && <Alert>{report.error}</Alert>}
          {over.map((c) => (
            <Alert kind="warning" key={c.category_id}>
              {tn('dash.overLimit', { cat: <b>{categoryLabel(c)}</b>, amount: kzt(-Number(c.remaining)) })}
            </Alert>
          ))}

          {myOver.map((c) => (
            <Alert kind="warning" key={`my-${c.category_id}`}>
              {tn('dash.myOverLimit', { cat: <b>{categoryLabel(c)}</b>, amount: kzt(-Number(c.my_remaining)) })}
            </Alert>
          ))}

          <section className="section">
            <h2>{t('tx.addSubmit')}</h2>
            {categories.data && (
              <TransactionForm categories={categories.data} existing={recent.data ?? []} report={r} onSubmit={async (data) => {
                await api.createTransaction(data)
                await Promise.all([report.reload(), recent.reload(), compare.reload()])
                toast(msg('dash.added'))
              }} />
            )}
          </section>

          {!r && report.loading && <section className="section"><Skeleton rows={4} /></section>}
          {r && (
            <section className="section">
              <div className="card-head">
                <h2>{t('dash.limits')}</h2>
                <Link to={`/report?month=${month}`}>{t('dash.fullReport')}</Link>
              </div>
              <div className="bars">
                {r.categories.map((c) => {
                  const pct = c.monthly_limit ? Math.min(100, (Number(c.spent) / Number(c.monthly_limit)) * 100) : 0
                  return (
                    <div key={c.category_id}>
                      <div className="bar-label"><b><span className="cat-icon" aria-hidden>{categoryIcon(c.category_name)}</span>{categoryLabel(c)}</b>
                        <span className="muted">{c.monthly_limit
                          ? t('common.spentOf', { spent: kzt(c.spent), limit: kzt(c.monthly_limit) })
                          : `${kzt(c.spent)} · ${t('common.noLimit')}`}</span>
                      </div>
                      <div className="bar"><div className={`bar-fill ${c.over_limit ? 'bad' : pct > 80 ? 'warn' : ''}`} style={{ width: `${pct}%` }} /></div>
                    </div>
                  )
                })}
              </div>
            </section>
          )}
          {categories.data && (
            <MyLimitsSection month={month} categories={categories.data} onChanged={() => void report.reload()} />
          )}
          {r && recent.data && <Achievements report={r} compare={cmp ?? null} mine={recent.data} />}

          {shares.length > 0 && (
            <section className="section">
              <h2>{t('dash.structure')}</h2>
              <div className="share-bar" role="img" aria-label={t('dash.structureAria')}>
                {shares.map((c, i) => (
                  <div key={c.category_id} className={`share-${i % 5}`} style={{ width: `${c.pct}%` }} title={`${categoryLabel(c)}: ${percent(Math.round(c.pct))}`} />
                ))}
              </div>
              <ul className="legend">
                {shares.map((c, i) => (
                  <li key={c.category_id}><span className={`dot share-${i % 5}`} />{categoryIcon(c.category_name)} {categoryLabel(c)} <b>{percent(Math.round(c.pct))}</b></li>
                ))}
              </ul>
            </section>
          )}

          <section className="section">
            <h2>{t('dash.byDay')}</h2>
            <div className="day-chart" role="img" aria-label={t('dash.byDayAria', { month: monthLabel(month) })}>
              {days.map((v, i) => (
                <div key={i} className="day-col" title={`${dateLabel(`${month}-${String(i + 1).padStart(2, '0')}`)}: ${kzt(v)}`}>
                  <div className="day-bar" style={{ height: `${(v / peak) * 100}%` }} />
                </div>
              ))}
            </div>
            <div className="day-axis muted small"><span>1</span><span>{days.length}</span></div>
          </section>

          <section className="section">
            <div className="card-head">
              <h2>{t('dash.myMonth')}</h2>
              <Link to={`/transactions?month=${month}`}>{t('dash.allExpenses')}</Link>
            </div>
            {recent.loading && !recent.data && <Skeleton rows={3} />}
            {recent.data?.length === 0 && (
              <EmptyState icon="🧾" title={t('dash.emptyTitle')}
                text={t('dash.emptyText')} />
            )}
            <ul className="list">
              {recent.data?.slice(0, 6).map((tx) => (
                <li key={tx.transaction_id}>
                  <span className="cat-badge" aria-hidden>{categoryIcon(tx.category_name)}</span>
                  <div className="grow">
                    <b>{categoryLabel(tx)}</b>
                    <span className="muted small">{dateLabel(tx.transaction_date)}{tx.note ? ` · ${tx.note}` : ''}</span>
                  </div>
                  <span className="amount">{kzt(tx.amount)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <ProgressPanel title={t('dash.panel')} sub={t('common.perMonth')} rows={[
          { label: t('dash.familySpent'), value: kzt(r?.total_spent) },
          { label: t('dash.mySpent'), value: kzt(r?.my_spent) },
          { label: t('common.limitSum'), value: kzt(r?.total_limit) },
          { label: t('dash.vsPrev'), value: cmpText, bad: (cmp?.diff_pct ?? 0) > 0 },
          { label: t('common.remaining'), value: r ? kzt(remaining) : '—', strong: true, bad: remaining < 0 },
        ]} />
      </div>
    </>
  )
}
