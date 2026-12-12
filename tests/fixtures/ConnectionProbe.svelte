<script lang="ts">
  import { connectionStore } from '../../src/lib/stores/connectionStore'

  const connection = connectionStore()
</script>

<div data-testid="status">{$connection.status}</div>
