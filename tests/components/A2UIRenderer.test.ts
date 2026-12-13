/**
 * A2UIRenderer.svelte Tests
 * TDD: RED phase - Write failing tests first
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/svelte'
import A2UIRenderer from '../../src/lib/components/A2UIRenderer.svelte'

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

describe('A2UIRenderer.svelte', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    lastWebSocketInstance = null
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('Basic Rendering', () => {
    it('renders without crashing', () => {
      render(A2UIRenderer, { props: { agentUrl: 'wss://test.example.com' } })
    })

    it('shows loading state initially', () => {
      render(A2UIRenderer, { props: { agentUrl: 'wss://test.example.com' } })
      expect(screen.getByText(/connecting/i)).toBeInTheDocument()
    })
  })

  describe('Component Rendering from Agent', () => {
    it('renders components from createSurface message', async () => {
      render(A2UIRenderer, { props: { agentUrl: 'wss://test.example.com' } })

      await waitFor(() => expect(lastWebSocketInstance?.readyState).toBe(MockWebSocket.OPEN))

      lastWebSocketInstance!.onmessage!(
        new MessageEvent('message', {
          data: JSON.stringify({
            type: 'createSurface',
            surfaceId: 'surface-1',
            components: [{ id: 'text-1', type: 'text', properties: { value: 'Hello World' } }],
            dataModel: {},
          }),
        })
      )

      await waitFor(() => expect(screen.getByText('Hello World')).toBeInTheDocument())
    })

    it('renders multiple components', async () => {
      render(A2UIRenderer, { props: { agentUrl: 'wss://test.example.com' } })
      await waitFor(() => expect(lastWebSocketInstance?.readyState).toBe(MockWebSocket.OPEN))

      lastWebSocketInstance!.onmessage!(
        new MessageEvent('message', {
          data: JSON.stringify({
            type: 'createSurface',
            surfaceId: 'surface-1',
            components: [
              { id: 'text-1', type: 'text', properties: { value: 'First' } },
              { id: 'text-2', type: 'text', properties: { value: 'Second' } },
            ],
            dataModel: {},
          }),
        })
      )

      await waitFor(() => {
        expect(screen.getByText('First')).toBeInTheDocument()
        expect(screen.getByText('Second')).toBeInTheDocument()
      })
    })
  })

  describe('Data Model Updates', () => {
    it('updates bound text without replacing the component list', async () => {
      render(A2UIRenderer, { props: { agentUrl: 'wss://test.example.com' } })
      await waitFor(() => expect(lastWebSocketInstance?.readyState).toBe(MockWebSocket.OPEN))

      lastWebSocketInstance!.onmessage!(
        new MessageEvent('message', {
          data: JSON.stringify({
            type: 'createSurface',
            surfaceId: 'order',
            components: [{ id: 'status-1', type: 'text', properties: { value: '/order/status' } }],
            dataModel: { order: { status: 'In the oven' } },
          }),
        })
      )
      await waitFor(() => expect(screen.getByText('In the oven')).toBeInTheDocument())

      lastWebSocketInstance!.onmessage!(
        new MessageEvent('message', {
          data: JSON.stringify({
            type: 'updateDataModel',
            surfaceId: 'order',
            updates: [{ path: '/order/status', operation: 'set', value: 'Out for delivery' }],
          }),
        })
      )

      await waitFor(() => expect(screen.getByText('Out for delivery')).toBeInTheDocument())
      expect(screen.queryByText('In the oven')).not.toBeInTheDocument()
    })
  })

  describe('User Action surfaceId', () => {
    it('sends userAction with the real surfaceId from createSurface', async () => {
      render(A2UIRenderer, { props: { agentUrl: 'wss://test.example.com' } })
      await waitFor(() => expect(lastWebSocketInstance?.readyState).toBe(MockWebSocket.OPEN))

      lastWebSocketInstance!.onmessage!(
        new MessageEvent('message', {
          data: JSON.stringify({
            type: 'createSurface',
            surfaceId: 'order-0427',
            components: [
              { id: 'cancel-btn', type: 'button', properties: { label: 'Cancel', action: 'cancel-order' } },
            ],
            dataModel: {},
          }),
        })
      )
      await waitFor(() => expect(screen.getByRole('button')).toBeInTheDocument())

      screen.getByRole('button').click()

      await waitFor(() => {
        expect(lastWebSocketInstance!.sent).toHaveLength(1)
      })
      expect(lastWebSocketInstance!.sent[0]).toContain('"surfaceId":"order-0427"')
    })
  })

  describe('Local two-way data binding', () => {
    it('includes locally-typed textfield input in the next userAction dataModel', async () => {
      render(A2UIRenderer, { props: { agentUrl: 'wss://test.example.com' } })
      await waitFor(() => expect(lastWebSocketInstance?.readyState).toBe(MockWebSocket.OPEN))

      lastWebSocketInstance!.onmessage!(
        new MessageEvent('message', {
          data: JSON.stringify({
            type: 'createSurface',
            surfaceId: 'order-form',
            components: [
              { id: 'name-field', type: 'textfield', properties: { label: 'Name', value: '/form/name' } },
              { id: 'submit-btn', type: 'button', properties: { label: 'Submit', action: 'submit' } },
            ],
            dataModel: { form: { name: '' } },
          }),
        })
      )
      await waitFor(() => expect(screen.getByLabelText('Name')).toBeInTheDocument())

      const input = screen.getByLabelText('Name') as HTMLInputElement
      input.value = 'Ada Lovelace'
      input.dispatchEvent(new Event('input', { bubbles: true }))

      screen.getByRole('button', { name: /submit/i }).click()

      await waitFor(() => {
        expect(lastWebSocketInstance!.sent).toHaveLength(1)
      })
      expect(lastWebSocketInstance!.sent[0]).toContain('"name":"Ada Lovelace"')
    })
  })

  describe('updateComponents', () => {
    it('adds, updates, and removes components from the surface', async () => {
      render(A2UIRenderer, { props: { agentUrl: 'wss://test.example.com' } })
      await waitFor(() => expect(lastWebSocketInstance?.readyState).toBe(MockWebSocket.OPEN))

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
      await waitFor(() => expect(screen.getByText('A')).toBeInTheDocument())

      lastWebSocketInstance!.onmessage!(
        new MessageEvent('message', {
          data: JSON.stringify({
            type: 'updateComponents',
            surfaceId: 'surface-1',
            updates: [
              { id: 'b', operation: 'add', component: { id: 'b', type: 'text', properties: { value: 'B' } } },
              {
                id: 'a',
                operation: 'update',
                component: { id: 'a', type: 'text', properties: { value: 'A2' } },
              },
            ],
          }),
        })
      )
      await waitFor(() => {
        expect(screen.getByText('A2')).toBeInTheDocument()
        expect(screen.getByText('B')).toBeInTheDocument()
      })

      lastWebSocketInstance!.onmessage!(
        new MessageEvent('message', {
          data: JSON.stringify({
            type: 'updateComponents',
            surfaceId: 'surface-1',
            updates: [{ id: 'b', operation: 'remove' }],
          }),
        })
      )
      await waitFor(() => expect(screen.queryByText('B')).not.toBeInTheDocument())
    })
  })

  describe('deleteSurface', () => {
    it('clears the surface and shows the connecting state again', async () => {
      render(A2UIRenderer, { props: { agentUrl: 'wss://test.example.com' } })
      await waitFor(() => expect(lastWebSocketInstance?.readyState).toBe(MockWebSocket.OPEN))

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
      await waitFor(() => expect(screen.getByText('A')).toBeInTheDocument())

      lastWebSocketInstance!.onmessage!(
        new MessageEvent('message', { data: JSON.stringify({ type: 'deleteSurface', surfaceId: 'surface-1' }) })
      )
      await waitFor(() => expect(screen.queryByText('A')).not.toBeInTheDocument())
    })
  })

  describe('updateDataModel remove', () => {
    it('removes a key from the data model', async () => {
      render(A2UIRenderer, { props: { agentUrl: 'wss://test.example.com' } })
      await waitFor(() => expect(lastWebSocketInstance?.readyState).toBe(MockWebSocket.OPEN))

      lastWebSocketInstance!.onmessage!(
        new MessageEvent('message', {
          data: JSON.stringify({
            type: 'createSurface',
            surfaceId: 'order',
            components: [{ id: 'status-1', type: 'text', properties: { value: '/order/status' } }],
            dataModel: { order: { status: 'pending' } },
          }),
        })
      )
      await waitFor(() => expect(screen.getByText('pending')).toBeInTheDocument())

      lastWebSocketInstance!.onmessage!(
        new MessageEvent('message', {
          data: JSON.stringify({
            type: 'updateDataModel',
            surfaceId: 'order',
            updates: [{ path: '/order/status', operation: 'remove' }],
          }),
        })
      )
      await waitFor(() => expect(screen.queryByText('pending')).not.toBeInTheDocument())
    })
  })

  describe('onAction prop', () => {
    it('does not throw when onAction is omitted and a button is clicked', async () => {
      render(A2UIRenderer, { props: { agentUrl: 'wss://test.example.com' } })
      await waitFor(() => expect(lastWebSocketInstance?.readyState).toBe(MockWebSocket.OPEN))

      lastWebSocketInstance!.onmessage!(
        new MessageEvent('message', {
          data: JSON.stringify({
            type: 'createSurface',
            surfaceId: 'surface-1',
            components: [{ id: 'btn-1', type: 'button', properties: { label: 'Go', action: 'go' } }],
            dataModel: {},
          }),
        })
      )
      await waitFor(() => expect(screen.getByRole('button')).toBeInTheDocument())

      expect(() => screen.getByRole('button').click()).not.toThrow()
    })

    it('forwards the action to onAction when one component has no action property', async () => {
      const seen: Array<[string, Record<string, unknown>]> = []
      render(A2UIRenderer, {
        props: {
          agentUrl: 'wss://test.example.com',
          onAction: (a, c) => seen.push([a, c]),
        },
      })
      await waitFor(() => expect(lastWebSocketInstance?.readyState).toBe(MockWebSocket.OPEN))

      lastWebSocketInstance!.onmessage!(
        new MessageEvent('message', {
          data: JSON.stringify({
            type: 'createSurface',
            surfaceId: 'surface-1',
            components: [{ id: 'btn-1', type: 'button', properties: { label: 'Go' } }],
            dataModel: {},
          }),
        })
      )
      await waitFor(() => expect(screen.getByRole('button')).toBeInTheDocument())

      screen.getByRole('button').click()
      await waitFor(() => expect(seen).toHaveLength(1))
      expect(seen[0][0]).toBe('click')
    })
  })

  describe('userAction send failure', () => {
    it('logs and swallows the error without crashing when sending a userAction throws', async () => {
      // Caught and logged (not surfaced as the connecting/error/disconnected
      // view), so the surface stays interactive - the user can retry the
      // action rather than being dropped into a full error screen for a
      // single failed send.
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      render(A2UIRenderer, { props: { agentUrl: 'wss://test.example.com' } })
      await waitFor(() => expect(lastWebSocketInstance?.readyState).toBe(MockWebSocket.OPEN))

      lastWebSocketInstance!.onmessage!(
        new MessageEvent('message', {
          data: JSON.stringify({
            type: 'createSurface',
            surfaceId: 'surface-1',
            components: [{ id: 'btn-1', type: 'button', properties: { label: 'Go', action: 'go' } }],
            dataModel: {},
          }),
        })
      )
      await waitFor(() => expect(screen.getByRole('button')).toBeInTheDocument())

      vi.spyOn(lastWebSocketInstance!, 'send').mockImplementation(() => {
        throw new Error('send failed')
      })

      expect(() => screen.getByRole('button').click()).not.toThrow()
      await waitFor(() => expect(consoleSpy).toHaveBeenCalledWith('Failed to send user action:', expect.any(Error)))
      expect(screen.getByRole('button')).toBeInTheDocument()

      consoleSpy.mockRestore()
    })
  })

  describe('Disconnected state', () => {
    it('shows a disconnected message when the transport status becomes disconnected', async () => {
      render(A2UIRenderer, { props: { agentUrl: 'wss://test.example.com' } })
      await waitFor(() => expect(lastWebSocketInstance?.readyState).toBe(MockWebSocket.OPEN))

      lastWebSocketInstance!.close()
      await waitFor(() => expect(screen.getByText(/disconnected/i)).toBeInTheDocument())
    })
  })

  describe('Error Handling', () => {
    it('shows error state on connection failure', async () => {
      class FailingWebSocket extends MockWebSocket {
        constructor(url: string) {
          super(url)
          setTimeout(() => {
            if (this.onerror) this.onerror(new Event('error'))
          }, 10)
        }
      }
      global.WebSocket = FailingWebSocket as any

      render(A2UIRenderer, { props: { agentUrl: 'wss://test.example.com' } })

      await waitFor(() => expect(screen.getByText(/error/i)).toBeInTheDocument())

      global.WebSocket = MockWebSocket as any
    })
  })

  describe('Cleanup', () => {
    it('disconnects on unmount', async () => {
      const { unmount } = render(A2UIRenderer, { props: { agentUrl: 'wss://test.example.com' } })
      await waitFor(() => expect(lastWebSocketInstance?.readyState).toBe(MockWebSocket.OPEN))

      const closeSpy = vi.spyOn(lastWebSocketInstance!, 'close')
      unmount()

      expect(closeSpy).toHaveBeenCalled()
    })
  })
})
