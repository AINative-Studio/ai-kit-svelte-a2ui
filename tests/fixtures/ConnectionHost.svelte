<script lang="ts">
  import A2UIAgentProvider from '../../src/lib/components/A2UIAgentProvider.svelte'
  import ConnectionProbe from './ConnectionProbe.svelte'
</script>

<A2UIAgentProvider agentUrl="wss://test.example.com">
  {#snippet children()}
    <ConnectionProbe />
  {/snippet}
</A2UIAgentProvider>
