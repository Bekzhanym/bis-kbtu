import { api } from '../api/client'
import { useI18n } from '../lib/i18n'
import { Alert, ProgressPanel } from '../components/Field'
import { MonthPicker } from '../components/MonthPicker'
import { categoryLabel } from '../lib/categories'
import { kzt, monthLabel, monthStart, percent } from '../lib/format'
import { downloadMonthlyReport } from '../lib/reportCsv'
import { useLoad } from '../lib/useLoad'
import { useMonth } from '../lib/useMonth'

export function ReportPage() {
  const { t } = useI18n()
  const [month, setMonth] = useMonth()
  const report = useLoad(() => api.monthlyReport(monthStart(month)), [month])
  const compare = useLoad(() => api.compareMonths(monthStart(month)), [month])
  const r = report.data
  const cmp = compare.data
  const prevLabel = cmp ? monthLabel(cmp.prev_month_start.slice(0, 7)) : ''

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{t('report.title')}</h1>
          <p className="muted">{t('report.subtitle')}</p>
        </div>
        <MonthPicker value={month} onChange={setMonth} />
      </div>
      {report.error && <Alert>{report.error}</Alert>}

      {r && (
        <div className="with-aside">
        <div className="content">
          <section className="section">
            <div className="card-head">
              <h2>{t('report.byCategory')}</h2>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={report.loading || r.month_start !== monthStart(month)}
                onClick={() => downloadMonthlyReport(r)}
              >
                {t('report.csv')}
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>{t('common.category')}</th><th className="num">{t('common.spent')}</th><th className="num">{t('common.limit')}</th><th className="num">{t('common.remaining')}</th><th>{t('report.used')}</th></tr>
                </thead>
                <tbody>
                  {r.categories.map((c) => {
                    const pct = c.monthly_limit ? (Number(c.spent) / Number(c.monthly_limit)) * 100 : null
                    return (
                      <tr key={c.category_id} className={c.over_limit ? 'row-bad' : ''}>
                        <td>{categoryLabel(c)}</td>
                        <td className="num">{kzt(c.spent)}</td>
                        <td className="num">{kzt(c.monthly_limit)}</td>
                        <td className="num">{kzt(c.remaining)}</td>
                        <td>
                          {pct === null ? <span className="badge">{t('common.noLimit')}</span> : (
                            <div className="usage">
                              <div className="bar small-bar"><div className={`bar-fill ${c.over_limit ? 'bad' : pct > 80 ? 'warn' : ''}`} style={{ width: `${Math.min(100, pct)}%` }} /></div>
                              <span className={c.over_limit ? 'badge badge-bad' : 'badge badge-ok'}>{percent(Math.round(pct))}</span>
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="section">
            <h2>{t('report.compare')}</h2>
            {compare.error && <Alert>{compare.error}</Alert>}
            {cmp && (cmp.categories.length === 0 ? <p className="muted">{t('report.compareEmpty')}</p> : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>{t('common.category')}</th><th className="num">{prevLabel}</th><th className="num">{monthLabel(month)}</th><th className="num">{t('report.change')}</th></tr>
                  </thead>
                  <tbody>
                    {cmp.categories.map((c) => (
                      <tr key={c.category_id}>
                        <td>{categoryLabel(c)}</td>
                        <td className="num">{kzt(c.prev_spent)}</td>
                        <td className="num">{kzt(c.spent)}</td>
                        <td className="num"><Diff diff={c.diff} pct={c.diff_pct} /></td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td>{t('report.total')}</td>
                      <td className="num">{kzt(cmp.prev_total_spent)}</td>
                      <td className="num">{kzt(cmp.total_spent)}</td>
                      <td className="num"><Diff diff={cmp.diff} pct={cmp.diff_pct} /></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            ))}
          </section>

          <section className="section">
            <h2>{t('report.byMember')}</h2>
            {r.members.length === 0 ? <p className="muted">{t('report.noExpenses')}</p> : (
              <ul className="list">
                {r.members.map((m) => (
                  <li key={m.user_id}>
                    <b>{m.full_name}</b>
                    <span className="amount">{kzt(m.spent)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <ProgressPanel title={t('report.panel')} sub={t('common.perMonth')} rows={[
          { label: t('common.spent'), value: kzt(r.total_spent) },
          { label: t('common.limitSum'), value: kzt(r.total_limit) },
          { label: t('report.overCount'), value: String(r.categories.filter((c) => c.over_limit).length), bad: r.categories.some((c) => c.over_limit) },
          { label: t('common.remaining'), value: kzt(Number(r.total_limit) - Number(r.total_spent)), strong: true, bad: Number(r.total_spent) > Number(r.total_limit) },
        ]} />
        </div>
      )}
    </>
  )
}

/** Spending went up -> red, down -> green. */
function Diff({ diff, pct }: { diff: string; pct: number | null }) {
  const { t } = useI18n()
  const n = Number(diff)
  if (n === 0) return <span className="muted">{t('report.noChange')}</span>
  const sign = n > 0 ? '+' : '−'
  return (
    <span className={n > 0 ? 'diff-up' : 'diff-down'}>
      {sign}{kzt(Math.abs(n))}{pct !== null && ` (${percent(pct, true)})`}
    </span>
  )
}
