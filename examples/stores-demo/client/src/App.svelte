<script lang="ts">
  import DirectUsageDemo from './DirectUsageDemo.svelte'
  import ProviderUsageDemo from './ProviderUsageDemo.svelte'
</script>

<h1>Svelte store patterns - A2UI demo</h1>
<p>
  Both sections below connect to the same agent independently and show the
  same order status, demonstrating two ways to use this package's stores.
</p>

<DirectUsageDemo />
<ProviderUsageDemo />
