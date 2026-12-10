import type { Category } from '../api/types'
import { getCurrentLang, translate, type Lang } from './i18nCore'
import { finance } from './locales/finance'

// Only positively identified demo records have translated labels. Legacy clients and
// databases may omit the marker, in which case their original text is displayed.
const seedKeys = {
  1: ['category.food', 'category.foodDesc'],
  2: ['category.transport', 'category.transportDesc'],
  3: ['category.entertainment', 'category.entertainmentDesc'],
} as const

type NamedCategory = Pick<Category, 'category_id' | 'category_name' | 'is_seed_category'>

function matchingSeed(category: NamedCategory) {
  const keys = seedKeys[category.category_id as keyof typeof seedKeys]
  return category.is_seed_category && keys && category.category_name === finance.en[keys[0]] ? keys : undefined
}

export function categoryLabel(category: NamedCategory, lang: Lang = getCurrentLang()): string {
  const keys = matchingSeed(category)
  return keys ? translate(lang, keys[0]) : category.category_name
}

export function categoryDescription(category: Category, lang: Lang = getCurrentLang()): string | null {
  const keys = matchingSeed(category)
  return keys && category.description === finance.en[keys[1]]
    ? translate(lang, keys[1]) : category.description
}

// Icons make categories recognisable at a glance. Unknown categories get a neutral icon.
const ICONS: [RegExp, string][] = [
  [/food|еда|продукт|grocer|кафе|restaurant/i, '🛒'],
  [/transport|транспорт|taxi|такси|fuel|бензин/i, '🚌'],
  [/entertain|развлеч|кино|movie|game/i, '🎬'],
  [/health|здоров|аптек|medic/i, '💊'],
  [/educat|образов|учеб|course/i, '📚'],
  [/home|дом|rent|аренд|util|коммун/i, '🏠'],
  [/cloth|одежд/i, '👕'],
  [/gift|подар/i, '🎁'],
  [/travel|путеш/i, '✈️'],
  [/kid|child|дет/i, '🧸'],
]

export function categoryIcon(name: string): string {
  return ICONS.find(([re]) => re.test(name))?.[1] ?? '💳'
}
