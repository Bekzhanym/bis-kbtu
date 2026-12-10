import { tt, type Key, type Vars } from './i18nCore'

// Store the translation recipe while a form, error or toast is on screen.
export type LocalizedText = { render: () => string }
export type UiText = string | LocalizedText

export function msg(key: Key, vars?: Vars | (() => Vars)): LocalizedText {
  return { render: () => tt(key, typeof vars === 'function' ? vars() : vars) }
}

export function showText(text: UiText): string {
  return typeof text === 'string' ? text : text.render()
}

export class ApiError extends Error {
  readonly status: number
  readonly text: UiText

  constructor(status: number, text: UiText) {
    super(showText(text))
    this.status = status
    this.text = text
  }
}

export function errorText(error: unknown): UiText {
  return error instanceof ApiError ? error.text : msg('err.unexpected')
}
