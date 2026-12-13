<script lang="ts">
  /**
   * Reads one JSON Pointer path (componentStore), binds one action
   * (actionStore), and uses the custom orderStatusLabel store - all
   * sharing the connection A2UIAgentProvider set up, with no
   * component-local WebSocket of its own.
   */
  import { componentStore, actionStore } from '@ainative/ai-kit-svelte-a2ui'
  import { orderStatusLabel } from './stores/orderStatusLabel'

  const eta = componentStore('/order/eta')
  const statusLabel = orderStatusLabel()
  const refresh = actionStore('refresh')
</script>

<div>
  <p>{$statusLabel}</p>
  <p>ETA: {$eta}</p>
  <button onclick={() => refresh()}>Refresh status</button>
</div>
