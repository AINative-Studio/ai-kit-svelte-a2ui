/**
 * agentStore
 * Owns a WebSocket connection to an A2UI agent: connection status, the
 * current surface's components and data model, sending actions, and
 * auto-reconnecting after an unexpected disconnect.
 *
 * Built on Svelte 5 runes internally, but exposed as a readable store
 * (subscribe-only) so `$agentStore` works the same as any other Svelte
 * store, and so existing code written against the store contract
 * doesn't need runes itself.
 */
import { readable, type Readable } from 'svelte/store'
import type { A2UIComponent, A2UIMessage } from '@ainative/ai-kit-a2ui-core/types'
import { A2UITransport, type TransportStatus } from '@ainative/ai-kit-a2ui-core/transport'
import { JSONPointer } from '@ainative/ai-kit-a2ui-core/json-pointer'

export interface AgentStoreOptions {
  /** Delay before attempting to reconnect after a disconnect, in ms. Default 1000. */
  reconnectDelayMs?: number
}

export interface AgentState {
  status: TransportStatus
  error: Error | null
  surfaceId: string | null
  components: A2UIComponent[]
  dataModel: Record<string, unknown>
}

export interface AgentStore extends Readable<AgentState> {
  /** Sends a userAction message for the active surface. No-op if disconnected or no surface. */
  sendAction: (action: string, context?: Record<string, unknown>) => void
  /** Closes the connection and stops any pending reconnect. */
  disconnect: () => void
}

const INITIAL_STATE: AgentState = {
  status: 'connecting',
  error: null,
  surfaceId: null,
  components: [],
  dataModel: {},
}

/**
 * Connects to an A2UI agent over WebSocket and exposes its live surface
 * state as a Svelte store. Reconnects automatically (with
 * `reconnectDelayMs` backoff) if the connection drops for any reason
 * other than the store being disconnected.
 */
export function agentStore(agentUrl: string, options: AgentStoreOptions = {}): AgentStore {
  const { reconnectDelayMs = 1000 } = options

  let state: AgentState = { ...INITIAL_STATE }
  let notify: (() => void) | undefined
  let transport: A2UITransport | undefined
  let reconnectTimer: ReturnType<typeof setTimeout> | undefined
  let stopped = false

  function setState(patch: Partial<AgentState>) {
    state = { ...state, ...patch }
    notify?.()
  }

  function connect(url: string) {
    const t = new A2UITransport(url)
    transport = t

    t.on<TransportStatus>('statusChange', (status) => {
      setState({ status })

      if (status === 'disconnected' && !stopped) {
        reconnectTimer = setTimeout(() => connect(url), reconnectDelayMs)
      }
    })

    t.on('error', (err: Error) => {
      setState({ error: err })
    })

    t.on('createSurface', (message: A2UIMessage) => {
      if (message.type === 'createSurface') {
        setState({
          surfaceId: message.surfaceId,
          components: message.components,
          dataModel: message.dataModel || {},
        })
      }
    })

    t.on('updateComponents', (message: A2UIMessage) => {
      if (message.type === 'updateComponents') {
        const updated = [...state.components]
        message.updates.forEach((update) => {
          const index = updated.findIndex((c) => c.id === update.id)
          if (update.operation === 'add' && update.component) {
            updated.push(update.component)
          } else if (update.operation === 'update' && update.component && index >= 0) {
            updated[index] = update.component
          } else if (update.operation === 'remove' && index >= 0) {
            updated.splice(index, 1)
          }
        })
        setState({ components: updated })
      }
    })

    t.on('updateDataModel', (message: A2UIMessage) => {
      if (message.type === 'updateDataModel') {
        const next = structuredClone(state.dataModel)
        for (const update of message.updates) {
          if (update.operation === 'remove') {
            JSONPointer.remove(next, update.path)
          } else {
            JSONPointer.set(next, update.path, update.value)
          }
        }
        setState({ dataModel: next })
      }
    })

    t.on('deleteSurface', (message: A2UIMessage) => {
      if (message.type === 'deleteSurface') {
        setState({ surfaceId: null, components: [], dataModel: {} })
      }
    })

    t.connect().catch((err) => {
      setState({ error: err as Error })
    })
  }

  function disconnect() {
    stopped = true
    if (reconnectTimer) clearTimeout(reconnectTimer)
    transport?.disconnect()
    transport = undefined
  }

  const { subscribe } = readable<AgentState>(INITIAL_STATE, (set) => {
    notify = () => set(state)
    stopped = false
    connect(agentUrl)

    return () => {
      disconnect()
      notify = undefined
    }
  })

  function sendAction(action: string, context: Record<string, unknown> = {}) {
    if (!transport || !transport.isConnected || !state.surfaceId) return

    transport.send({
      type: 'userAction',
      surfaceId: state.surfaceId,
      action,
      context,
      dataModel: state.dataModel,
    })
  }

  return { subscribe, sendAction, disconnect }
}
