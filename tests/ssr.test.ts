// @vitest-environment node
/**
 * SSR Tests (#6)
 * Verifies components render on the server without attempting a real
 * WebSocket connection - svelte/server's render() runs top-level
 * script code but never calls onMount, so any connection logic must
 * be onMount-gated or it runs (and then is torn down) during SSR,
 * where there is no browser WebSocket implementation backing it.
 */
import { describe, it, expect, afterEach } from 'vitest'
import { render } from 'svelte/server'
import A2UIRenderer from '../src/lib/components/A2UIRenderer.svelte'
import A2UIAgentProvider from '../src/lib/components/A2UIAgentProvider.svelte'
import ComponentMapper from '../src/lib/components/ComponentMapper.svelte'

const OriginalWebSocket = globalThis.WebSocket

afterEach(() => {
  globalThis.WebSocket = OriginalWebSocket
})

function trackWebSocketConstruction() {
  let constructed = false
  class TrackedWebSocket {
    constructor() {
      constructed = true
    }
  }
  globalThis.WebSocket = TrackedWebSocket as unknown as typeof WebSocket
  return () => constructed
}

describe('SSR', () => {
  it('A2UIRenderer renders without crashing and without opening a WebSocket', () => {
    const wasConstructed = trackWebSocketConstruction()

    // render()'s return value exposes `body`/`head` as lazy getters - the
    // actual render pass (including any onDestroy teardown) only runs on
    // first access, so the assertion must access `.body` itself, not
    // just call render() and leave the result untouched.
    expect(() => render(A2UIRenderer, { props: { agentUrl: 'wss://test.example.com' } }).body).not.toThrow()
    expect(wasConstructed()).toBe(false)
  })

  it('A2UIRenderer produces the connecting-state HTML on the server', () => {
    // Exact markup, not just a substring - hydration.test.ts asserts
    // the client's pre-onMount render matches this same shape, and the
    // two must stay in lockstep for that comparison to mean anything.
    const { body } = render(A2UIRenderer, { props: { agentUrl: 'wss://test.example.com' } })
    expect(body).toContain(
      '<div class="a2ui-renderer" role="status" aria-live="polite">Connecting to agent...</div>'
    )
  })

  it('A2UIAgentProvider renders without crashing and without opening a WebSocket', () => {
    const wasConstructed = trackWebSocketConstruction()

    expect(() => render(A2UIAgentProvider, { props: { agentUrl: 'wss://test.example.com' } }).body).not.toThrow()
    expect(wasConstructed()).toBe(false)
  })

  it('ComponentMapper renders static component types without crashing', () => {
    const { body } = render(ComponentMapper, {
      props: {
        component: { id: 'text-1', type: 'text', properties: { value: 'Hello from the server' } },
        componentsById: {},
        dataModel: {},
        onAction: () => {},
      },
    })
    expect(body).toContain('Hello from the server')
  })
})
