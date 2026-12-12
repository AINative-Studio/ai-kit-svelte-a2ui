<script lang="ts">
  import { untrack } from 'svelte'
  import { actionStore } from '../../src/lib/stores/actionStore'

  let { action }: { action: string } = $props()
  const send = untrack(() => actionStore(action))
</script>

<button data-testid="send" onclick={() => send({ componentId: 'button-1' })}>Send</button>
