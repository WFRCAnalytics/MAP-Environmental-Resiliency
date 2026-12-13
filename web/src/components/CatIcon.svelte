<script lang="ts">
  // A category's Lucide icon on a chip in its ColorBrewer color; the glyph is white or dark, whichever contrasts more
  import { CAT_COL, catInk } from '../lib/constants';
  import Icon from './Icon.svelte';
  let { code, size = 28 }: { code: string; size?: number } = $props();
</script>

<span class="cchip" style="width:{size}px;height:{size}px;background:{CAT_COL[code]};color:{catInk(CAT_COL[code])}"><Icon name={code} size={Math.round(size * 0.6)} /></span>
