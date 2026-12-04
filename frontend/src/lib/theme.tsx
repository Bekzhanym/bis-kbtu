// React side of the theme: provider, hook and the toggle button in the header.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useI18n } from './i18n'
import {
  applyTheme, otherTheme, readSavedTheme, resolveTheme, saveTheme, systemPrefersDark, type Theme,
} from './themeCore'

type ThemeState = { theme: Theme; toggle: () => void }
const ThemeContext = createContext<ThemeState>({ theme: 'light', toggle: () => {} })

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => resolveTheme(readSavedTheme(), systemPrefersDark()))

  useEffect(() => { applyTheme(theme) }, [theme])

  // Until the user picks a theme themselves, follow the system setting live
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return undefined
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => {
      if (!readSavedTheme()) setTheme(e.matches ? 'dark' : 'light')
    }
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  const toggle = useCallback(() => {
    const next = otherTheme(theme)
    saveTheme(next)
    setTheme(next)
  }, [theme])

  return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => useContext(ThemeContext)

export function ThemeToggle() {
  const { theme, toggle } = useTheme()
  const { t } = useI18n()
  const label = theme === 'dark' ? t('theme.toLight') : t('theme.toDark')
  return (
    <button type="button" className="icon-btn" onClick={toggle} aria-label={label} title={label}>
      <span aria-hidden>{theme === 'dark' ? '☀️' : '🌙'}</span>
    </button>
  )
}
