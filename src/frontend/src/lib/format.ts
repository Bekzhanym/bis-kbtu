import { currentLocale, getCurrentLang, LANGS, type Lang } from './i18nCore'

const money = new Map(LANGS.map(({ locale }) => [locale, new Intl.NumberFormat(locale, {
  style: 'currency', currency: 'KZT', currencyDisplay: 'narrowSymbol',
  minimumFractionDigits: 2, maximumFractionDigits: 2,
})]))

// Some WebKit builds accept kk-KZ but use root CLDR data ("2026 M10").
const kkMonths = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым',
  'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан']
const kkDatesAvailable = new Intl.DateTimeFormat('kk-KZ', { month: 'long' })
  .format(new Date(2020, 0, 1)).toLowerCase() === kkMonths[0]
const kkMoneyAvailable = money.get('kk-KZ')!.format(1234.5).replace(/\s/g, '') === '1234,50₸'

function kkNumber(value: number, options: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat('en-GB', options).formatToParts(value).map(({ type, value }) => {
    if (type === 'group') return '\u00a0'
    if (type === 'decimal') return ','
    return value
  }).join('')
}

export function kzt(value: string | number | null | undefined, lang = getCurrentLang()): string {
  if (value == null) return '—'
  if (lang === 'kk' && !kkMoneyAvailable) {
    return kkNumber(Number(value), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00a0₸'
  }
  return money.get(currentLocale(lang))!.format(Number(value))
}

export function currentMonth(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** "2026-10" -> "2026-10-01" */
export const monthStart = (month: string) => `${month}-01`

export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number)
  if (getCurrentLang() === 'kk' && !kkDatesAvailable) return `${y} ж. ${kkMonths[m - 1]}`
  const s = new Date(y, m - 1, 1).toLocaleDateString(currentLocale(), { month: 'long', year: 'numeric' })
  return s.charAt(0).toUpperCase() + s.slice(1)
}

export function dateLabel(iso: string, lang: Lang = getCurrentLang()): string {
  const date = new Date(iso + 'T00:00:00')
  if (lang === 'kk' && !kkDatesAvailable) {
    return `${date.getFullYear()} ж. ${date.getDate()} ${kkMonths[date.getMonth()]}`
  }
  return date.toLocaleDateString(currentLocale(lang), { day: 'numeric', month: 'short', year: 'numeric' })
}

/** API percentages are already scaled (12.5 means 12.5%). */
export function percent(value: number, signed = false): string {
  const options: Intl.NumberFormatOptions = {
    style: 'percent', maximumFractionDigits: 1, signDisplay: signed ? 'exceptZero' : 'auto',
  }
  if (getCurrentLang() === 'kk' && !kkMoneyAvailable) return kkNumber(value / 100, options)
  return new Intl.NumberFormat(currentLocale(), options).format(value / 100)
}
