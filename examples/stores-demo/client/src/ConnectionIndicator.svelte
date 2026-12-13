<script lang="ts">
  /**
   * A thin indicator component: it only needs the connection's status,
   * not the data model or sendAction, so it reads nothing but
   * connectionStore - no WebSocket of its own, no unused props.
   */
  import { connectionStore } from '@ainative/ai-kit-svelte-a2ui'

  const connection = connectionStore()
</script>

<p>Connection: {$connection.status}</p>
