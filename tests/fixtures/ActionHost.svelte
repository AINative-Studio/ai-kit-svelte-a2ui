<script lang="ts">
  import A2UIAgentProvider from '../../src/lib/components/A2UIAgentProvider.svelte'
  import ActionProbe from './ActionProbe.svelte'

  let { action }: { action: string } = $props()
</script>

<A2UIAgentProvider agentUrl="wss://test.example.com">
  {#snippet children()}
    <ActionProbe {action} />
  {/snippet}
</A2UIAgentProvider>
