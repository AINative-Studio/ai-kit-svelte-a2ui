/**
 * Shares one agentStore connection across a component subtree via
 * Svelte's context API, so componentStore/actionStore/connectionStore
 * can all read from the same agent without each opening its own
 * WebSocket.
 */
import { getContext, setContext } from 'svelte'
import type { AgentStore } from './agentStore'

const A2UI_AGENT_CONTEXT_KEY = Symbol('a2ui-agent')

/** Shares `store` with this component's descendants. Call during component init. */
export function setAgentContext(store: AgentStore): void {
  setContext(A2UI_AGENT_CONTEXT_KEY, store)
}

/** Reads the nearest ancestor's shared agentStore. Throws outside one. */
export function getAgentContext(): AgentStore {
  const store = getContext<AgentStore | undefined>(A2UI_AGENT_CONTEXT_KEY)
  if (!store) {
    throw new Error('This store must be used within an agent context (see A2UIAgentProvider)')
  }
  return store
}
