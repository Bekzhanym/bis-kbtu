import { tt, type Key } from './i18nCore'

// These are the outgoing operation types recognized by the statement parser.
const operationKeys: Record<string, Key> = {
  покупка: 'kaspi.purchase',
  платеж: 'kaspi.payment',
  платёж: 'kaspi.payment',
  оплата: 'kaspi.payment',
  перевод: 'kaspi.transfer',
  снятие: 'kaspi.cash',
  разное: 'kaspi.other',
}

export function kaspiOperationLabel(operation: string): string {
  const name = operation.toLowerCase()
  return Object.hasOwn(operationKeys, name) ? tt(operationKeys[name]) : operation
}
