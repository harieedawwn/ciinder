<script lang="ts">
  // Library search (≥ 8 sets) and subject chips (≥ 2 subjects).
  import Chip from '../../ui/Chip.svelte'

  let { query = $bindable(''), subject = $bindable(''), subjects, searchable }: { query: string; subject: string; subjects: string[]; searchable: boolean } = $props()
</script>

{#if searchable || subjects.length > 1}
  <div class="filters">
    {#if searchable}<input type="search" bind:value={query} placeholder="Tìm bộ câu hỏi" aria-label="Tìm bộ câu hỏi" />{/if}
    {#if subjects.length > 1}
      <div class="chips">
        <Chip on={!subject} onclick={() => (subject = '')}>Tất cả</Chip>
        {#each subjects as s (s)}<Chip on={subject === s} onclick={() => (subject = subject === s ? '' : s)}>{s}</Chip>{/each}
      </div>
    {/if}
  </div>
{/if}

<style>
  .filters { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; margin-bottom: 24px; }
  input { min-height: 44px; padding: 0 14px; border-radius: var(--r-ctl); border: 1px solid var(--line); background: var(--raised); font-size: var(--fs-md); max-width: 420px; width: 100%; }
  input:focus-visible { outline: 2px solid var(--accent); border-color: transparent; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; min-width: 0; }
</style>
