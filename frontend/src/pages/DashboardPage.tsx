import { Link } from 'react-router-dom'
import { useI18n } from '../lib/i18n'
import { api } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { Alert, ProgressPanel } from '../components/Field'
import { MonthPicker } from '../components/MonthPicker'
import { Achievements } from '../components/Achievements'
import { EmptyState, Skeleton, useToast } from '../components/Feedback'
import { TransactionForm } from '../components/TransactionForm'
import { categoryIcon } from '../lib/categories'
import { dailyTotals } from '../lib/filters'
import { dateLabel, kzt, monthLabel, monthStart } from '../lib/format'
import { useLoad } from '../lib/useLoad'
import { useMonth } from '../lib/useMonth'
import { MyLimitsSection } from '../components/MyLimitsSection'

export function DashboardPage() {
  const { t } = useI18n()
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
    : cmp.diff_pct === null ? 'нет данных'
    : `${cmp.diff_pct > 0 ? '+' : ''}${cmp.diff_pct}%`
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
              Лимит по категории <b>{c.category_name}</b> превышен на {kzt(-Number(c.remaining))}
            </Alert>
          ))}

          {myOver.map((c) => (
            <Alert kind="warning" key={`my-${c.category_id}`}>
              Ваш личный лимит по категории <b>{c.category_name}</b> превышен на {kzt(-Number(c.my_remaining))}
            </Alert>
          ))}

          <section className="section">
            <h2>Добавить расход</h2>
            {categories.data && (
              <TransactionForm categories={categories.data} existing={recent.data ?? []} report={r} onSubmit={async (data) => {
                await api.createTransaction(data)
                await Promise.all([report.reload(), recent.reload(), compare.reload()])
                toast('Расход добавлен')
              }} />
            )}
          </section>

          {!r && report.loading && <section className="section"><Skeleton rows={4} /></section>}
          {r && (
            <section className="section">
              <div className="card-head">
                <h2>Лимиты по категориям</h2>
                <Link to={`/report?month=${month}`}>Полный отчёт</Link>
              </div>
              <div className="bars">
                {r.categories.map((c) => {
                  const pct = c.monthly_limit ? Math.min(100, (Number(c.spent) / Number(c.monthly_limit)) * 100) : 0
                  return (
                    <div key={c.category_id}>
                      <div className="bar-label"><b><span className="cat-icon" aria-hidden>{categoryIcon(c.category_name)}</span>{c.category_name}</b>
                        <span className="muted">{kzt(c.spent)} из {c.monthly_limit ? kzt(c.monthly_limit) : 'без лимита'}</span>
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
              <h2>Структура расходов семьи</h2>
              <div className="share-bar" role="img" aria-label="Доли категорий в расходах">
                {shares.map((c, i) => (
                  <div key={c.category_id} className={`share-${i % 5}`} style={{ width: `${c.pct}%` }} title={`${c.category_name}: ${Math.round(c.pct)}%`} />
                ))}
              </div>
              <ul className="legend">
                {shares.map((c, i) => (
                  <li key={c.category_id}><span className={`dot share-${i % 5}`} />{categoryIcon(c.category_name)} {c.category_name} <b>{Math.round(c.pct)}%</b></li>
                ))}
              </ul>
            </section>
          )}

          <section className="section">
            <h2>Мои расходы по дням</h2>
            <div className="day-chart" role="img" aria-label={`Расходы по дням, ${monthLabel(month)}`}>
              {days.map((v, i) => (
                <div key={i} className="day-col" title={`${i + 1}: ${kzt(v)}`}>
                  <div className="day-bar" style={{ height: `${(v / peak) * 100}%` }} />
                </div>
              ))}
            </div>
            <div className="day-axis muted small"><span>1</span><span>{days.length}</span></div>
          </section>

          <section className="section">
            <div className="card-head">
              <h2>Мои расходы за месяц</h2>
              <Link to={`/transactions?month=${month}`}>Все расходы</Link>
            </div>
            {recent.loading && !recent.data && <Skeleton rows={3} />}
            {recent.data?.length === 0 && (
              <EmptyState icon="🧾" title="В этом месяце у вас пока нет расходов"
                text="Добавьте расход в форме выше или посмотрите прошлые месяцы стрелками вверху страницы." />
            )}
            <ul className="list">
              {recent.data?.slice(0, 6).map((t) => (
                <li key={t.transaction_id}>
                  <span className="cat-badge" aria-hidden>{categoryIcon(t.category_name)}</span>
                  <div className="grow">
                    <b>{t.category_name}</b>
                    <span className="muted small">{dateLabel(t.transaction_date)}{t.note ? ` · ${t.note}` : ''}</span>
                  </div>
                  <span className="amount">{kzt(t.amount)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <ProgressPanel title="Ваш бюджет" sub="(за месяц)" rows={[
          { label: 'Потрачено семьёй', value: kzt(r?.total_spent) },
          { label: 'Мои расходы', value: kzt(r?.my_spent) },
          { label: 'Сумма лимитов', value: kzt(r?.total_limit) },
          { label: 'К прошлому месяцу', value: cmpText, bad: (cmp?.diff_pct ?? 0) > 0 },
          { label: 'Остаток', value: r ? kzt(remaining) : '—', strong: true, bad: remaining < 0 },
        ]} />
      </div>
    </>
  )
}
