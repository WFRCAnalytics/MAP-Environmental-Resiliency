<script lang="ts">
  import logo from '../assets/wfrc-white.png';
  import Icon from './Icon.svelte';
  let { error = '' }: { error?: string } = $props();
</script>

<!-- the page as it will look, with placeholder blocks, so nothing jumps when the data arrives -->
<div class="app boot" aria-busy={!error}>
  <header class="nav">
    <div class="l">
      <img class="mark" src={logo} alt="Wasatch Front Regional Council" height="32" />
      <span class="brand">Environmental impact and resiliency</span>
    </div>
  </header>
  <div class="screen">
    <aside class="panel" aria-hidden="true">
      <div class="sk-block"><i class="sk w40"></i><i class="sk w90"></i><i class="sk w70"></i></div>
      {#each Array(6) as _}<div class="sk-row"><i class="sk w55"></i><i class="sk w100 thin"></i></div>{/each}
    </aside>
    <main class="boot-map">
      <div class="boot-card" role={error ? 'alert' : 'status'}>
        {#if error}
          <Icon name="info" size={26} />
          <h2>The map could not load</h2>
          <p>Some of the data files did not arrive. Check the connection and try again.</p>
          <code>{error}</code>
          <button class="btn-solid" onclick={() => location.reload()}>Try again</button>
        {:else}
          <span class="spin" aria-hidden="true"></span>
          <h2>Loading the map</h2>
          <p>Reading the projects and their distances to each layer. The first visit takes a few seconds.</p>
        {/if}
      </div>
    </main>
    <aside class="panel right" aria-hidden="true">
      <div class="sk-block"><i class="sk w40"></i><i class="sk w90"></i></div>
      {#each Array(6) as _}<div class="sk-row"><i class="sk w80"></i><i class="sk w100 thin"></i></div>{/each}
    </aside>
  </div>
</div>
