<script lang="ts">
  /**
   * A2UIAgentProvider
   * Shares one agentStore connection across a subtree via Svelte's
   * context API, so componentStore/actionStore/connectionStore can all
   * read from the same agent without each opening its own WebSocket.
   */
  import { onMount, onDestroy, untrack, type Snippet } from 'svelte'
  import { agentStore, type AgentStoreOptions } from '../stores/agentStore'
  import { setAgentContext } from '../stores/context'

  let {
    agentUrl,
    reconnectDelayMs,
    children,
  }: { agentUrl: string; children?: Snippet } & AgentStoreOptions = $props()

  // agentUrl/reconnectDelayMs are read once to create the store - the
  // store's own identity doesn't change if these props change later, so
  // this is an intentional one-time snapshot, not a missed reactive read.
  const agent = untrack(() => agentStore(agentUrl, { reconnectDelayMs }))
  setAgentContext(agent)

  // agentStore is a lazy readable - it only connects once subscribed.
  // Subscribing (and therefore opening the WebSocket) must happen
  // inside onMount, not at the top level: svelte/server's render()
  // runs top-level script code but never calls onMount, so a
  // top-level subscribe would open (and then, in onDestroy, tear
  // down) a real connection during SSR, where there is no browser
  // WebSocket to open one with in the first place.
  let unsubscribe: (() => void) | undefined
  onMount(() => {
    unsubscribe = agent.subscribe(() => {})
  })
  onDestroy(() => unsubscribe?.())
</script>

{@render children?.()}
