<script lang="ts">
  import { app } from '../lib/app.svelte';
  import Icon from './Icon.svelte';
  import logo from '../assets/wfrc-white.png';
</script>

<header class="nav">
  <div class="l">
    <img class="mark" src={logo} alt="Wasatch Front Regional Council" height="32" />
    <span class="brand">Environmental impact and resiliency</span>
    <span class="pill-draft">2027 RTP</span>
  </div>
  <div class="c">
    <button class="field-btn" aria-haspopup="dialog" aria-expanded={app.searchOpen} aria-label="Find a project" onclick={() => { app.exportOpen = false; app.searchOpen = !app.searchOpen; }}>
      <Icon name="search" /><span class="grow">Find a project</span><kbd>/</kbd>
    </button>
  </div>
  <div class="r">
    <button class="btn-ghost" onclick={() => (app.methodsOpen = true)}><Icon name="info" /><span>Methods</span></button>
    <button class="btn-solid" aria-haspopup="menu" aria-expanded={app.exportOpen} onclick={() => { app.searchOpen = false; app.exportOpen = !app.exportOpen; }}><Icon name="download" /><span>Export</span></button>
    <button class="btn-ghost icon-btn" aria-label={app.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onclick={() => (app.theme = app.theme === 'dark' ? 'light' : 'dark')}>
      <Icon name={app.theme === 'dark' ? 'sun' : 'moon'} size={19} />
    </button>
  </div>
</header>
