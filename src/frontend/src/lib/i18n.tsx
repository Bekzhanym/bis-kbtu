// React side of i18n: provider, hook and the language switcher.
import { createContext, Fragment, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { LANGS, getCurrentLang, setCurrentLang, translate, type Key, type Lang, type Vars } from './i18nCore'

type T = (key: Key, vars?: Vars) => string
/** Like t(), but values may be elements, e.g. tn('dash.overLimit', { cat: <b>Food</b> }). */
type TN = (key: Key, vars: Record<string, ReactNode>) => ReactNode
type I18n = { lang: Lang; setLang: (l: Lang) => void; t: T; tn: TN }

function interleave(text: string, vars: Record<string, ReactNode>): ReactNode {
  return text.split(/\{(\w+)\}/g).map((part, i) => <Fragment key={i}>{i % 2 ? vars[part] ?? `{${part}}` : part}</Fragment>)
}

const I18nContext = createContext<I18n>({
  lang: 'ru', setLang: () => {}, t: (k, v) => translate('ru', k, v), tn: (k, v) => interleave(translate('ru', k), v),
})

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(getCurrentLang)
  useEffect(() => {
    document.documentElement.lang = lang
    document.title = translate(lang, 'app.title')
  }, [lang])
  const setLang = useCallback((l: Lang) => {
    setCurrentLang(l)
    setLangState(l)
  }, [])
  const t = useCallback<T>((key, vars) => translate(lang, key, vars), [lang])
  const tn = useCallback<TN>((key, vars) => interleave(translate(lang, key), vars), [lang])
  return <I18nContext.Provider value={{ lang, setLang, t, tn }}>{children}</I18nContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useI18n = () => useContext(I18nContext)

export function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n()
  return (
    <div className="lang-switch" role="group" aria-label={t('header.language')}>
      {LANGS.map((l) => (
        <button key={l.code} type="button" aria-pressed={lang === l.code} className={lang === l.code ? 'active' : ''}
          onClick={() => setLang(l.code)}>{l.label}</button>
      ))}
    </div>
  )
}
