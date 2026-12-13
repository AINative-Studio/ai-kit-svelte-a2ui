<script lang="ts">
  import { A2UIRenderer } from '@ainative/ai-kit-svelte-a2ui'
  import type { PageData } from './$types'

  let { data }: { data: PageData } = $props()
</script>

<svelte:head>
  <title>{data.post.title}</title>
</svelte:head>

<article>
  <h1>{data.post.title}</h1>
  <p>{data.post.body}</p>
</article>

<hr />

<!--
  Everything above this line is plain server-rendered HTML - view
  source shows the title and body with no WebSocket involved. The
  comment section below is agent-generated: the form fields, the
  existing comment list, and what happens on submit are all data the
  agent pushed over the A2UI protocol, not markup baked into this
  component.
-->
<A2UIRenderer
  agentUrl="ws://localhost:8770"
  onAction={(action, context) => console.log('[blog] action:', action, context)}
/>
