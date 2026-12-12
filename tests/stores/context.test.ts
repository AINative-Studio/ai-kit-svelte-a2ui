/**
 * A2UIAgentProvider / componentStore / actionStore / connectionStore
 * TDD: RED phase - Write failing tests first
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/svelte'
import ConnectionHost from '../fixtures/ConnectionHost.svelte'
import ComponentStateHost from '../fixtures/ComponentStateHost.svelte'
import ActionHost from '../fixtures/ActionHost.svelte'
import OrphanProbe from '../fixtures/OrphanProbe.svelte'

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

async function createSurfaceWithDataModel(dataModel: Record<string, unknown>) {
  await waitUntilOpen()
  lastWebSocketInstance!.onmessage!(
    new MessageEvent('message', {
      data: JSON.stringify({ type: 'createSurface', surfaceId: 'surface-1', components: [], dataModel }),
    })
  )
}

describe('connectionStore', () => {
  beforeEach(() => {
    lastWebSocketInstance = null
  })

  it('reflects the shared connection status', async () => {
    render(ConnectionHost)
    expect(screen.getByTestId('status').textContent).toBe('connecting')

    await waitUntilOpen()
    await waitFor(() => expect(screen.getByTestId('status').textContent).toBe('connected'))
  })
})

describe('componentStore', () => {
  beforeEach(() => {
    lastWebSocketInstance = null
  })

  it('returns the current value at a JSON Pointer path', async () => {
    render(ComponentStateHost, { props: { path: '/user/name' } })
    await createSurfaceWithDataModel({ user: { name: 'Ada' } })

    await waitFor(() => expect(screen.getByTestId('value').textContent).toBe('"Ada"'))
  })

  it('updates when updateDataModel changes the bound path', async () => {
    render(ComponentStateHost, { props: { path: '/user/name' } })
    await createSurfaceWithDataModel({ user: { name: 'Ada' } })
    await waitFor(() => expect(screen.getByTestId('value').textContent).toBe('"Ada"'))

    lastWebSocketInstance!.onmessage!(
      new MessageEvent('message', {
        data: JSON.stringify({
          type: 'updateDataModel',
          surfaceId: 'surface-1',
          updates: [{ path: '/user/name', operation: 'set', value: 'Grace' }],
        }),
      })
    )

    await waitFor(() => expect(screen.getByTestId('value').textContent).toBe('"Grace"'))
  })
})

describe('actionStore', () => {
  beforeEach(() => {
    lastWebSocketInstance = null
  })

  it('sends a userAction message for the active surface when invoked', async () => {
    render(ActionHost, { props: { action: 'submit' } })
    await createSurfaceWithDataModel({})

    await screen.getByTestId('send').click()

    expect(lastWebSocketInstance!.sent).toHaveLength(1)
    const sent = JSON.parse(lastWebSocketInstance!.sent[0])
    expect(sent).toMatchObject({
      type: 'userAction',
      surfaceId: 'surface-1',
      action: 'submit',
      context: { componentId: 'button-1' },
    })
  })
})

describe('A2UIAgentProvider context', () => {
  it('throws when a store is used outside an A2UIAgentProvider', () => {
    expect(() => render(OrphanProbe)).toThrow(
      'This store must be used within an agent context (see A2UIAgentProvider)'
    )
  })
})
