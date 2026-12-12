<script lang="ts">
  import { toastState } from '../lib/ui.svelte';
</script>
<div class="toast" role="status" hidden={!toastState.show}>{toastState.text}</div>
