<script lang="ts">
  /**
   * A2UIAgentProvider
   * Shares one agentStore connection across a subtree via Svelte's
   * context API, so componentStore/actionStore/connectionStore can all
   * read from the same agent without each opening its own WebSocket.
   */
  import { onDestroy, untrack, type Snippet } from 'svelte'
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
  // Subscribe here unconditionally so the connection starts as soon as
  // this provider mounts, the same as the Vue composable's onMounted
  // connect, rather than only on a descendant's first store read.
  const unsubscribe = agent.subscribe(() => {})
  onDestroy(unsubscribe)
</script>

{@render children?.()}
