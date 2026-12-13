<script lang="ts">
  /**
   * Pattern 1: calling agentStore directly.
   *
   * This component owns its own WebSocket connection - no sharing, no
   * context. Reach for this when only one component on the page needs
   * the agent's state at all.
   */
  import { agentStore } from '@ainative/ai-kit-svelte-a2ui'

  const agent = agentStore('ws://localhost:8771')

  // The data model's shape is defined by whatever surface the agent
  // sends, so agentStore types it as Record<string, unknown> - a
  // direct consumer narrows it for the fields it knows about.
  let order = $derived($agent.dataModel.order as { status?: string; eta?: string } | undefined)
</script>

<section>
  <h2>Pattern 1: agentStore directly</h2>
  {#if $agent.status === 'connecting'}
    <p role="status">Connecting to agent...</p>
  {:else if $agent.status === 'error'}
    <p role="alert">Error: {$agent.error?.message}</p>
  {:else}
    <p>Status: {order?.status}</p>
    <p>ETA: {order?.eta}</p>
    <button onclick={() => agent.sendAction('refresh')}>Refresh status</button>
  {/if}
</section>
