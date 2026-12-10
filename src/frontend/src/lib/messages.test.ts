import { afterEach, describe, expect, it } from 'vitest'
import { apiMessage } from '../api/client'
import { dateLabel, kzt, monthLabel, percent } from './format'
import { getCurrentLang, setCurrentLang, tt } from './i18nCore'
import { ApiError, errorText, showText } from './messages'
import { validateEmail } from './validation'

const original = getCurrentLang()
afterEach(() => setCurrentLang(original))

describe('feedback on a live form', () => {
  it('translates the same validation and server errors each time they are displayed', () => {
    const invalidEmail = validateEmail('broken')!
    const error = new ApiError(401, apiMessage('Invalid email or password', 401))
    const issues = apiMessage([
      { type: 'string_too_long', loc: ['body', 'note'], ctx: { max_length: 200 } },
      { type: 'greater_than', loc: ['body', 'items', 0, 'amount'] },
    ], 422)
    for (const lang of ['en', 'kk', 'ru'] as const) {
      setCurrentLang(lang)
      expect(showText(invalidEmail)).toBe(tt('v.emailBad'))
      expect(showText(errorText(error))).toBe(tt('err.badLogin'))
      expect(showText(issues)).toBe(tt('v.maxLen', { max: 200 }) + ' ' + tt('v.amountPositive'))
      expect(showText(apiMessage('Unrecognized server text', 500))).toBe(tt('err.unavailable'))
      expect(showText(apiMessage([null, {}], 422))).toBe(tt('err.invalid'))
    }
  })
})

describe('display formats', () => {
  it.each([
    ['en', '12,345.67', 'October', 'Oct', '+12.5'],
    ['ru', '12 345,67', 'Октябр', 'окт', '+12,5'],
    ['kk', '12 345,67', 'қазан', 'қаз', '+12,5'],
  ] as const)('%s formats the same KZT amount, date and percentage', (lang, amount, month, day, change) => {
    setCurrentLang(lang)
    expect(kzt(12345.67).replace(/\s/g, ' ')).toContain(amount)
    expect(kzt(12345.67)).toContain('₸')
    expect(monthLabel('2026-10')).toContain(month)
    expect(dateLabel('2026-10-05')).toContain(day)
    expect(percent(12.5, true)).toContain(change)
  })
})
