<script lang="ts">
  import { untrack } from 'svelte'
  import { componentStore } from '../../src/lib/stores/componentStore'

  let { path }: { path: string } = $props()
  const value = untrack(() => componentStore(path))
</script>

<div data-testid="value">{JSON.stringify($value)}</div>
