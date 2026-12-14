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
    <button class="btn-ghost" aria-label="Insights" title="Insights" aria-pressed={app.insightsOpen} onclick={() => (app.insightsOpen = !app.insightsOpen)}><Icon name="chart" /><span>Insights</span></button>
    <button class="btn-ghost" aria-label="Methods" title="Methods" onclick={() => (app.methodsOpen = true)}><Icon name="info" /><span>Methods</span></button>
    <button class="btn-solid" aria-label="Export" title="Export" aria-haspopup="menu" aria-expanded={app.exportOpen} onclick={() => { app.searchOpen = false; app.exportOpen = !app.exportOpen; }}><Icon name="download" /><span>Export</span></button>
    <button class="btn-ghost icon-btn" aria-label={app.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} onclick={() => { app.theme = app.theme === 'dark' ? 'light' : 'dark'; localStorage.setItem('theme-choice', app.theme); }}>
      <Icon name={app.theme === 'dark' ? 'sun' : 'moon'} size={19} />
    </button>
    <!-- the outline GitHub mark Lucide used to ship, as in the Community Profiles app (Lucide no longer has brand icons) -->
    <a class="btn-ghost icon-btn" href="https://github.com/WFRCAnalytics/MAP-Environmental-Resiliency" target="_blank" rel="noopener" aria-label="Source code on GitHub" title="Source code on GitHub">
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/></svg>
    </a>
  </div>
</header>
