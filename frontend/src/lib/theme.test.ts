import { describe, expect, it } from 'vitest'
import { otherTheme, resolveTheme } from './themeCore'

describe('theme', () => {
  it('a saved choice wins over the system setting', () => {
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
  })

  it('without a saved choice the system setting decides', () => {
    expect(resolveTheme(null, true)).toBe('dark')
    expect(resolveTheme(null, false)).toBe('light')
  })

  it('ignores a broken saved value', () => {
    expect(resolveTheme('purple', false)).toBe('light')
    expect(resolveTheme('', true)).toBe('dark')
  })

  it('toggles between the two themes', () => {
    expect(otherTheme('light')).toBe('dark')
    expect(otherTheme('dark')).toBe('light')
  })
})
