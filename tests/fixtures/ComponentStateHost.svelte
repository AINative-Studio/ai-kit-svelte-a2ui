<script lang="ts">
  import A2UIAgentProvider from '../../src/lib/components/A2UIAgentProvider.svelte'
  import ComponentStateProbe from './ComponentStateProbe.svelte'

  let { path }: { path: string } = $props()
</script>

<A2UIAgentProvider agentUrl="wss://test.example.com">
  {#snippet children()}
    <ComponentStateProbe {path} />
  {/snippet}
</A2UIAgentProvider>
