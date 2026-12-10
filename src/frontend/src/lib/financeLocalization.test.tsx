import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import type { Category, MonthlyReport, Transaction } from '../api/types'
import { SplitForm } from '../components/SplitForm'
import { TransactionForm } from '../components/TransactionForm'
import { categoryDescription, categoryLabel } from './categories'
import { matchesSearch } from './filters'
import { I18nProvider } from './i18n'
import { getCurrentLang, setCurrentLang } from './i18nCore'
import { kaspiOperationLabel } from './kaspiOperation'
import { monthlyReportCsv } from './reportCsv'

const food: Category = {
  category_id: 1, category_name: 'Food', is_active: true, is_seed_category: true,
  description: 'Groceries, supermarkets, and dining out',
}
const custom = { ...food, category_id: 9, category_name: 'Жолға', description: 'My own wording', is_seed_category: false }
const transaction: Transaction = {
  transaction_id: 1, category_id: 1, category_name: 'Food', is_seed_category: true, user_id: 1, user_full_name: 'Dana',
  transaction_date: '2026-10-02', amount: '1234.50', is_mine: false, note: 'Private memo',
}
const report: MonthlyReport = {
  month_start: '2026-10-01', total_spent: '1234.50', total_limit: '1500', my_spent: '0', members: [],
  categories: [food, custom].map(c => ({
    category_id: c.category_id, category_name: c.category_name, is_seed_category: c.is_seed_category,
    spent: '1234.50', monthly_limit: '1500', remaining: '265.50', over_limit: false,
  })),
}
const initial = getCurrentLang()
afterEach(() => setCurrentLang(initial))

describe('finance UI localization', () => {
  it.each([
    ['en', 'Food', 'Add expense', 'Receipt date', 'Category', 'Purchase'],
    ['ru', 'Питание', 'Добавить расход', 'Дата чека', 'Категория', 'Покупка'],
    ['kk', 'Тамақтану', 'Шығын қосу', 'Чек күні', 'Санат', 'Сатып алу'],
  ] as const)('%s renders the forms, filters, import and CSV in the selected language', (lang, label, save, date, header, purchase) => {
    setCurrentLang(lang)
    const forms = renderToStaticMarkup(<I18nProvider>
      <TransactionForm categories={[food, custom]} onSubmit={async () => {}} />
      <SplitForm categories={[food, custom]} onSubmit={async () => {}} />
    </I18nProvider>)
    for (const text of [label, save, date, custom.category_name]) expect(forms).toContain(text)
    expect(matchesSearch(transaction, label)).toBe(true)
    expect(matchesSearch(transaction, transaction.note!)).toBe(false)
    expect(kaspiOperationLabel('Покупка')).toBe(purchase)
    const csv = monthlyReportCsv(report)
    expect(csv).toMatch(new RegExp('^\uFEFF' + header + ','))
    expect(csv).toContain(`"${label}",1234.50,1500,265.50`)
    expect(csv).toContain('"Жолға",1234.50')
  })

  it('keeps custom names, descriptions and unknown operation text verbatim', () => {
    setCurrentLang('kk')
    expect(categoryLabel({ ...food, category_name: 'Food for school' })).toBe('Food for school')
    expect(categoryLabel({ ...food, category_id: 42 })).toBe('Food')
    expect(categoryLabel({ ...food, is_seed_category: false })).toBe('Food')
    expect(categoryLabel({ category_id: 1, category_name: 'Food' })).toBe('Food')
    expect(categoryDescription({ ...food, description: 'Family text' })).toBe('Family text')
    expect(categoryDescription(custom)).toBe('My own wording')
    expect(kaspiOperationLabel('Other bank code')).toBe('Other bank code')
  })
})
