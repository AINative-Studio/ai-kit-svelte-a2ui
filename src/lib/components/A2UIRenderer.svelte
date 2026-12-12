<script lang="ts">
  /**
   * A2UIRenderer
   * Main renderer for A2UI protocol in Svelte 5
   *
   * @example
   * ```svelte
   * <A2UIRenderer
   *   agentUrl="wss://agent.example.com"
   *   onAction={(action, context) => console.log(action, context)}
   * />
   * ```
   */
  import { onMount, onDestroy } from 'svelte'
  import type { A2UIComponent, A2UIMessage } from '@ainative/ai-kit-a2ui-core/types'
  import { A2UITransport, type TransportStatus } from '@ainative/ai-kit-a2ui-core/transport'
  import { JSONPointer } from '@ainative/ai-kit-a2ui-core/json-pointer'
  import ComponentMapper from './ComponentMapper.svelte'

  let {
    agentUrl,
    onAction,
  }: {
    agentUrl: string
    onAction?: (action: string, context: Record<string, unknown>) => void
  } = $props()

  let connectionState = $state<TransportStatus>('connecting')
  let surfaceId = $state<string | null>(null)
  let components = $state<A2UIComponent[]>([])
  let dataModel = $state<Record<string, unknown>>({})
  let error = $state<Error | null>(null)
  let transport: A2UITransport | null = null

  function connect(url: string) {
    const t = new A2UITransport(url)

    t.on<TransportStatus>('statusChange', (status) => {
      connectionState = status
    })

    t.on('error', (err: Error) => {
      error = err
      connectionState = 'error'
    })

    t.on('createSurface', (message: A2UIMessage) => {
      if (message.type === 'createSurface') {
        surfaceId = message.surfaceId
        components = message.components
        dataModel = message.dataModel || {}
      }
    })

    t.on('updateComponents', (message: A2UIMessage) => {
      if (message.type === 'updateComponents') {
        const updated = [...components]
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
        components = updated
      }
    })

    // JSONPointer.set/remove mutate their target - Svelte 5's $state
    // proxies are plain objects under the hood (not reactive Proxies in
    // the structuredClone-breaking sense Vue/Vue-reactivity has), but
    // cloning first still avoids mutating state Svelte hasn't scheduled
    // an update for yet.
    t.on('updateDataModel', (message: A2UIMessage) => {
      if (message.type === 'updateDataModel') {
        const next = structuredClone($state.snapshot(dataModel))
        for (const update of message.updates) {
          if (update.operation === 'remove') {
            JSONPointer.remove(next, update.path)
          } else {
            JSONPointer.set(next, update.path, update.value)
          }
        }
        dataModel = next
      }
    })

    t.on('deleteSurface', (message: A2UIMessage) => {
      if (message.type === 'deleteSurface') {
        surfaceId = null
        components = []
        dataModel = {}
      }
    })

    t.connect().catch((err) => {
      error = err as Error
      connectionState = 'error'
    })

    transport = t
  }

  function disconnect() {
    transport?.disconnect()
    transport = null
  }

  onMount(() => connect(agentUrl))
  onDestroy(() => disconnect())

  function handleAction(action: string, context: Record<string, unknown>) {
    onAction?.(action, context)

    if (transport && transport.isConnected && surfaceId) {
      try {
        transport.send({
          type: 'userAction',
          surfaceId,
          action,
          context,
          dataModel: $state.snapshot(dataModel),
        })
      } catch (err) {
        console.error('Failed to send user action:', err)
        error = err as Error
      }
    }
  }

  // Local two-way binding: an interactive component (e.g. a textfield
  // with no `action` of its own) reports its new value here, merged
  // into dataModel the same way an agent-pushed updateDataModel would
  // be - so the next userAction's dataModel snapshot reflects what's on
  // screen.
  function handleDataChange(path: string, value: unknown) {
    const next = structuredClone($state.snapshot(dataModel))
    JSONPointer.set(next, path, value)
    dataModel = next
  }

  const errorMessage = $derived(error?.message || 'Connection failed')

  // Flat id -> component lookup, as the A2UI protocol represents a
  // surface (component.children holds ids, not nested objects).
  const componentsById = $derived(
    Object.fromEntries(components.map((c) => [c.id, c])) as Record<string, A2UIComponent>
  )

  // Only render components that aren't referenced as someone else's
  // child, so a child isn't rendered once at the root and again inside
  // its parent.
  const rootComponents = $derived.by(() => {
    const childIds = new Set(components.flatMap((c) => c.children || []))
    return components.filter((c) => !childIds.has(c.id))
  })
</script>

{#if connectionState === 'connecting'}
  <div class="a2ui-renderer" role="status" aria-live="polite">Connecting to agent...</div>
{:else if connectionState === 'error'}
  <div class="a2ui-renderer" role="alert" aria-live="assertive">Error: {errorMessage}</div>
{:else if connectionState === 'disconnected'}
  <div class="a2ui-renderer" role="status" aria-live="polite">Disconnected from agent</div>
{:else}
  <div class="a2ui-renderer" role="main">
    {#each rootComponents as component (component.id)}
      <ComponentMapper
        {component}
        {componentsById}
        {dataModel}
        onAction={handleAction}
        onDataChange={handleDataChange}
      />
    {/each}
  </div>
{/if}
