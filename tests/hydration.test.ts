/**
 * Hydration Tests (#6)
 * Verifies the client's pre-onMount render matches what SSR produces
 * for the same props - the actual precondition a hydration mismatch
 * warning checks for.
 *
 * This only exercises the client render path: importing
 * @testing-library/svelte (client) and svelte/server's render() in the
 * same test file causes their component module resolution to collide
 * (both load the same .svelte file through the same Vite module graph,
 * and whichever resolves first wins for both) - confirmed by a crash
 * when both were combined here. The server-side half of this
 * comparison - that `renderToString(A2UIRenderer, ...).body` is
 * `<div class="a2ui-renderer" role="status" aria-live="polite">
 * Connecting to agent...</div>` - is covered separately in
 * ssr.test.ts, which exercises svelte/server's render() on its own
 * and is the source of the expected string compared against below.
 */
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/svelte'
import A2UIRenderer from '../src/lib/components/A2UIRenderer.svelte'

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
  constructor(public url: string) {}
  send(): void {}
  close(): void {}
}
global.WebSocket = MockWebSocket as any

describe('Hydration', () => {
  it('shows the same connecting-state markup the server renders, before onMount runs', () => {
    render(A2UIRenderer, { props: { agentUrl: 'wss://test.example.com' } })

    // onMount is scheduled, not synchronous, so this captures exactly
    // what a hydrating client sees before it fires - the same instant
    // the server's markup must match.
    const status = screen.getByRole('status')
    expect(status.className).toBe('a2ui-renderer')
    expect(status.getAttribute('aria-live')).toBe('polite')
    expect(status.textContent).toBe('Connecting to agent...')
  })
})
