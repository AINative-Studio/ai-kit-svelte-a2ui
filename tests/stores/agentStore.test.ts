/**
 * agentStore Tests
 * TDD: RED phase - Write failing tests first
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { get } from 'svelte/store'
import { agentStore } from '../../src/lib/stores/agentStore'

let lastWebSocketInstance: MockWebSocket | null = null

class MockWebSocket {
  static CONNECTING = 0
  static OPEN = 1
  static CLOSING = 2
  static CLOSED = 3

  readyState = MockWebSocket.CONNECTING
  onopen: ((event: Event) => void) | null = null
  onclose: ((event: CloseEvent) => void) | null = null
  onerror: ((event: Event) => void) | null = null
  onmessage: ((event: MessageEvent) => void) | null = null
  sent: string[] = []

  constructor(public url: string) {
    lastWebSocketInstance = this
    setTimeout(() => {
      this.readyState = MockWebSocket.OPEN
      if (this.onopen) this.onopen(new Event('open'))
    }, 10)
  }

  send(data: string): void {
    if (this.readyState !== MockWebSocket.OPEN) {
      throw new Error('WebSocket is not open')
    }
    this.sent.push(data)
  }

  close(): void {
    this.readyState = MockWebSocket.CLOSED
    if (this.onclose) this.onclose(new CloseEvent('close'))
  }
}

class MockCloseEvent extends Event {
  constructor(type: string) {
    super(type)
  }
}
global.CloseEvent = MockCloseEvent as any
global.WebSocket = MockWebSocket as any

async function waitUntilOpen() {
  await new Promise((resolve) => setTimeout(resolve, 15))
}

describe('agentStore', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    lastWebSocketInstance = null
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('starts in a connecting state and transitions to connected', async () => {
    const store = agentStore('wss://test.example.com')
    const unsub = store.subscribe(() => {})
    expect(get(store).status).toBe('connecting')

    await waitUntilOpen()
    expect(get(store).status).toBe('connected')
    unsub()
  })

  it('applies a createSurface message to components and dataModel', async () => {
    const store = agentStore('wss://test.example.com')
    const unsub = store.subscribe(() => {})
    await waitUntilOpen()

    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'createSurface',
          surfaceId: 'surface-1',
          components: [{ id: 'text-1', type: 'text', properties: { value: 'Hello' } }],
          dataModel: { greeting: 'Hello' },
        }),
      })
    )

    const state = get(store)
    expect(state.components).toHaveLength(1)
    expect(state.dataModel).toEqual({ greeting: 'Hello' })
    expect(state.surfaceId).toBe('surface-1')
    unsub()
  })

  it('applies updateComponents add/update/remove operations', async () => {
    const store = agentStore('wss://test.example.com')
    const unsub = store.subscribe(() => {})
    await waitUntilOpen()

    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'createSurface',
          surfaceId: 'surface-1',
          components: [{ id: 'a', type: 'text', properties: { value: 'A' } }],
          dataModel: {},
        }),
      })
    )

    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'updateComponents',
          surfaceId: 'surface-1',
          updates: [
            { id: 'b', operation: 'add', component: { id: 'b', type: 'text', properties: { value: 'B' } } },
            { id: 'a', operation: 'update', component: { id: 'a', type: 'text', properties: { value: 'A2' } } },
          ],
        }),
      })
    )
    let state = get(store)
    expect(state.components).toHaveLength(2)
    expect(state.components.find((c) => c.id === 'a')?.properties?.['value']).toBe('A2')

    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'updateComponents',
          surfaceId: 'surface-1',
          updates: [{ id: 'b', operation: 'remove' }],
        }),
      })
    )
    state = get(store)
    expect(state.components).toHaveLength(1)
    unsub()
  })

  it('removes a data model key when updateDataModel operation is remove', async () => {
    const store = agentStore('wss://test.example.com')
    const unsub = store.subscribe(() => {})
    await waitUntilOpen()

    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'createSurface',
          surfaceId: 'surface-1',
          components: [],
          dataModel: { order: { status: 'pending' } },
        }),
      })
    )

    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'updateDataModel',
          surfaceId: 'surface-1',
          updates: [{ path: '/order/status', operation: 'remove' }],
        }),
      })
    )

    expect(get(store).dataModel).toEqual({ order: {} })
    unsub()
  })

  it('sets error when the transport emits an error', async () => {
    const store = agentStore('wss://test.example.com')
    const unsub = store.subscribe(() => {})
    await waitUntilOpen()

    lastWebSocketInstance!.onerror!(new Event('error'))

    expect(get(store).error).toBeInstanceOf(Error)
    unsub()
  })

  it('sets error when the initial connection attempt itself rejects', async () => {
    // Fired before the socket ever reaches OPEN, so this rejects
    // connect()'s own promise - distinct from an error on an
    // already-established connection (the case above).
    const store = agentStore('wss://test.example.com')
    const unsub = store.subscribe(() => {})

    lastWebSocketInstance!.onerror!(new Event('error'))
    await Promise.resolve()

    expect(get(store).error).toBeInstanceOf(Error)
    unsub()
  })

  it('reconnects automatically after an unexpected disconnect', async () => {
    const store = agentStore('wss://test.example.com', { reconnectDelayMs: 10 })
    const unsub = store.subscribe(() => {})
    await waitUntilOpen()

    const firstInstance = lastWebSocketInstance!
    firstInstance.close()

    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(lastWebSocketInstance).not.toBe(firstInstance)

    await waitUntilOpen()
    expect(get(store).status).toBe('connected')
    unsub()
  })

  it('disconnects and stops reconnecting when the last subscriber unsubscribes', async () => {
    const store = agentStore('wss://test.example.com', { reconnectDelayMs: 10 })
    const unsub = store.subscribe(() => {})
    await waitUntilOpen()

    const closeSpy = vi.spyOn(lastWebSocketInstance!, 'close')
    unsub()

    expect(closeSpy).toHaveBeenCalled()
  })

  it('sendAction sends a userAction message for the active surface', async () => {
    const store = agentStore('wss://test.example.com')
    const unsub = store.subscribe(() => {})
    await waitUntilOpen()

    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'createSurface',
          surfaceId: 'surface-1',
          components: [],
          dataModel: {},
        }),
      })
    )

    const sendSpy = vi.spyOn(lastWebSocketInstance!, 'send')
    store.sendAction('submit', { foo: 'bar' })

    expect(sendSpy).toHaveBeenCalledWith(expect.stringContaining('"type":"userAction"'))
    unsub()
  })

  it('sendAction is a no-op before a surface exists', async () => {
    const store = agentStore('wss://test.example.com')
    const unsub = store.subscribe(() => {})
    await waitUntilOpen()

    const sendSpy = vi.spyOn(lastWebSocketInstance!, 'send')
    store.sendAction('submit')

    expect(sendSpy).not.toHaveBeenCalled()
    unsub()
  })

  it('clears surfaceId, components, and dataModel on deleteSurface', async () => {
    const store = agentStore('wss://test.example.com')
    const unsub = store.subscribe(() => {})
    await waitUntilOpen()

    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'createSurface',
          surfaceId: 'surface-1',
          components: [{ id: 'a', type: 'text', properties: {} }],
          dataModel: { x: 1 },
        }),
      })
    )
    expect(get(store).surfaceId).toBe('surface-1')

    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', { data: JSON.stringify({ type: 'deleteSurface', surfaceId: 'surface-1' }) })
    )

    const state = get(store)
    expect(state.surfaceId).toBeNull()
    expect(state.components).toEqual([])
    expect(state.dataModel).toEqual({})
    unsub()
  })
})
