<script lang="ts">
  // Lucide icons (@lucide/svelte); only the ones listed here are bundled
  import type { Component } from 'svelte';
  import ChevronRight from '@lucide/svelte/icons/chevron-right';
  import ChevronLeft from '@lucide/svelte/icons/chevron-left';
  import Eye from '@lucide/svelte/icons/eye';
  import EyeOff from '@lucide/svelte/icons/eye-off';
  import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
  import Sun from '@lucide/svelte/icons/sun';
  import Moon from '@lucide/svelte/icons/moon';
  import MapPin from '@lucide/svelte/icons/map-pin';
  import MousePointer2 from '@lucide/svelte/icons/mouse-pointer-2';
  import LayoutGrid from '@lucide/svelte/icons/layout-grid';
  import Road from '@lucide/svelte/icons/road';
  import Bus from '@lucide/svelte/icons/bus';
  import Bike from '@lucide/svelte/icons/bike';
  import Search from '@lucide/svelte/icons/search';
  import Info from '@lucide/svelte/icons/info';
  import Download from '@lucide/svelte/icons/download';
  import Image from '@lucide/svelte/icons/image';
  import FileText from '@lucide/svelte/icons/file-text';
  import Layers from '@lucide/svelte/icons/layers';
  import Check from '@lucide/svelte/icons/check';
  import ChevronDown from '@lucide/svelte/icons/chevron-down';
  import Table from '@lucide/svelte/icons/table-2';
  import Copy from '@lucide/svelte/icons/copy';
  import X from '@lucide/svelte/icons/x';
  import ChartColumn from '@lucide/svelte/icons/chart-column';
  import Wheat from '@lucide/svelte/icons/wheat';
  import Landmark from '@lucide/svelte/icons/landmark';
  import Users from '@lucide/svelte/icons/users';
  import Waves from '@lucide/svelte/icons/waves';
  import Activity from '@lucide/svelte/icons/activity';
  import Biohazard from '@lucide/svelte/icons/biohazard';
  import Bird from '@lucide/svelte/icons/bird';
  import Droplets from '@lucide/svelte/icons/droplets';
  import Trees from '@lucide/svelte/icons/trees';
  import Mountain from '@lucide/svelte/icons/mountain';
  import Focus from '@lucide/svelte/icons/focus';

  const ICONS: Record<string, Component<any>> = {
    chev: ChevronRight, back: ChevronLeft, eye: Eye, 'eye-off': EyeOff, reset: RotateCcw, sun: Sun, moon: Moon, pin: MapPin, focus: Focus,
    cursor: MousePointer2, all: LayoutGrid, grid: LayoutGrid, road: Road, bus: Bus, bike: Bike, search: Search, info: Info,
    download: Download, image: Image, file: FileText, chart: ChartColumn, layers: Layers, check: Check, table: Table, down: ChevronDown, copy: Copy, x: X,
    // one per category (CategoryRow, report headers)
    AF: Wheat, CH: Landmark, EJ: Users, FP: Waves, GH: Activity, HM: Biohazard, HY: Droplets, HW: Bird, OS: Trees, SS: Mountain,
  };
  let { name, size = 18 }: { name: string; size?: number } = $props();
  const Cmp = $derived(ICONS[name]);
</script>

<Cmp class="i" {size} strokeWidth={2} aria-hidden="true" />
