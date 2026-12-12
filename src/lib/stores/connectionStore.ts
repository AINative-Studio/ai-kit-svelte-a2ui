/**
 * connectionStore
 * Exposes the shared agent connection's status and last error, for
 * components that only need to show a connection indicator.
 */
import { derived, type Readable } from 'svelte/store'
import type { TransportStatus } from '@ainative/ai-kit-a2ui-core/transport'
import { getAgentContext } from './context'

export interface ConnectionState {
  status: TransportStatus
  error: Error | null
}

/** Reads the shared agent's connection status. Must be used within an agent context (see `A2UIAgentProvider`). */
export function connectionStore(): Readable<ConnectionState> {
  const agent = getAgentContext()
  return derived(agent, (state) => ({ status: state.status, error: state.error }))
}
