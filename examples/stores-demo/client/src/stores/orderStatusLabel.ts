/**
 * A custom store built on top of the library's componentStore, the
 * pattern for layering domain logic on the library's reactive
 * primitives instead of resolving JSON Pointers by hand everywhere a
 * formatted value is needed.
 */
import { derived, type Readable } from 'svelte/store'
import { componentStore } from '@ainative/ai-kit-svelte-a2ui'

const STATUS_EMOJI: Record<string, string> = {
  preparing: '👨‍🍳',
  'out for delivery': '🚚',
  delivered: '✅',
}

function titleCase(value: string): string {
  return value.replace(/\b\w/g, (c) => c.toUpperCase())
}

/**
 * Readable store of the order status formatted for display (emoji +
 * title case). Must be used within an agent context (see
 * A2UIAgentProvider), the same as componentStore itself.
 */
export function orderStatusLabel(): Readable<string> {
  const status = componentStore('/order/status')
  return derived(status, (value) => {
    const raw = typeof value === 'string' ? value : ''
    const emoji = STATUS_EMOJI[raw] ?? ''
    return `${emoji} ${titleCase(raw)}`.trim()
  })
}
