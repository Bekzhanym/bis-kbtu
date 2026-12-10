import { describe, expect, it } from 'vitest'
import { DICTS, translate, type Key } from './i18nCore'

describe('i18n (24B032166)', () => {
  it('translates into Kazakh and English', () => {
    expect(translate('kk', 'nav.transactions')).toBe('Шығындар')
    expect(translate('en', 'nav.transactions')).toBe('Expenses')
    expect(translate('ru', 'nav.transactions')).toBe('Расходы')
  })
})

describe('dictionaries are complete', () => {
  it.each(['kk', 'en'] as const)('%s has every key', (lang) => {
    expect(Object.keys(DICTS[lang]).sort()).toEqual(Object.keys(DICTS.ru).sort())
    for (const value of Object.values(DICTS[lang])) expect(value.trim()).not.toBe('')
  })
})

describe('placeholders', () => {
  const vars = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()
  it.each(['kk', 'en'] as const)('%s keeps the same {placeholders} as ru', (lang) => {
    const wrong = Object.entries(DICTS.ru).filter(([k, v]) => vars(DICTS[lang][k as keyof typeof DICTS.ru]!).join() !== vars(v).join())
    expect(wrong.map(([k]) => k)).toEqual([])
  })
  it('fills values in', () => {
    expect(translate('en', 'kaspi.importN', { n: 3 })).toBe('Import 3')
    expect(translate('kk', 'v.maxLen', { max: 50 })).toBe('50 таңбадан аспауы керек')
  })
})

describe('safe dictionary lookups', () => {
  it('returns an unknown key even with interpolation and prototype names', () => {
    expect(translate('en', 'absent.key' as Key, { n: 1 })).toBe('absent.key')
    expect(translate('kk', 'constructor' as Key)).toBe('constructor')
  })
})
