<script lang="ts">
  /**
   * Pattern 2: A2UIAgentProvider + composable stores.
   *
   * One shared WebSocket, two independent children each reading only
   * the slice of state they need via componentStore/actionStore/
   * connectionStore - compare to DirectUsageDemo, which opens its own
   * connection and reads the whole data model itself.
   */
  import { A2UIAgentProvider } from '@ainative/ai-kit-svelte-a2ui'
  import ConnectionIndicator from './ConnectionIndicator.svelte'
  import OrderStatusCard from './OrderStatusCard.svelte'
</script>

<section>
  <h2>Pattern 2: A2UIAgentProvider + stores</h2>
  <A2UIAgentProvider agentUrl="ws://localhost:8771">
    {#snippet children()}
      <ConnectionIndicator />
      <OrderStatusCard />
    {/snippet}
  </A2UIAgentProvider>
</section>
