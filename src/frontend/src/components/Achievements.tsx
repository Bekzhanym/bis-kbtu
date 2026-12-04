import type { MonthCompare, MonthlyReport, Transaction } from '../api/types'
import { computeBadges, healthScore, levelFor } from '../lib/achievements'
import { useI18n } from '../lib/i18n'

/** Score ring + level + badge grid. Locked badges show how close the user is. */
export function Achievements({ report, compare, mine }: {
  report: MonthlyReport
  compare: MonthCompare | null
  mine: Transaction[]
}) {
  const { t } = useI18n()
  const badges = computeBadges(report, compare, mine)
  const score = healthScore(report, badges)
  const { level, next } = levelFor(score)
  const earned = badges.filter((b) => b.earned).length

  return (
    <section className="section">
      <div className="card-head">
        <h2>{t('ach.title')}</h2>
        <span className="muted small">{t('ach.count', { n: earned, total: badges.length })}</span>
      </div>
      <div className="score-row">
        <div className="score-ring" style={{ ['--p' as string]: `${score}%` }} role="img" aria-label={t('ach.scoreAria', { score })}>
          <span><b>{score}</b><small>{t('ach.of100')}</small></span>
        </div>
        <div>
          <p className="level"><span aria-hidden>{level.icon}</span> {level.name}</p>
          <p className="muted small">
            {next ? t('ach.toNext', { level: next.name, n: next.min - score }) : t('ach.max')}
          </p>
          <p className="muted small">{t('ach.rules')}</p>
        </div>
      </div>
      <ul className="badges">
        {badges.map((b) => (
          <li key={b.id} className={b.earned ? 'badge-card earned' : 'badge-card'} title={b.description}>
            <span className="badge-icon" aria-hidden>{b.icon}</span>
            <b>{b.title}</b>
            <span className="muted small">{b.description}</span>
            {b.earned ? <span className="badge badge-ok">{t('ach.earned')}{b.hint ? ` · ${b.hint}` : ''}</span> : (
              <>
                <div className="bar"><div className="bar-fill" style={{ width: `${Math.round(b.progress * 100)}%` }} /></div>
                {b.hint && <span className="muted small">{b.hint}</span>}
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
