<script lang="ts">
  // "Chọn cách học": radio list from the mode registry.
  import { modeHint, type ModeInfo, type StudyMode } from '../../modes/registry'
  import { play } from '../../lib/sound'
  import Icon from '../../ui/Icon.svelte'
  import Mark from '../../ui/Mark.svelte'

  let { modes, info, value = $bindable() }: { modes: StudyMode[]; info: ModeInfo; value: string } = $props()
</script>

<div class="list" role="radiogroup" aria-label="Chọn cách học">
  {#each modes as m (m.id)}
    {@const on = value === m.id}
    <button class="row press" class:on role="radio" aria-checked={on} onclick={() => { play('select'); value = m.id }}>
      <Icon name={m.icon} />
      <span class="txt">
        <span class="label"><Mark {on}>{m.label}</Mark></span>
        <span class="hint">{modeHint(m, info)}</span>
      </span>
      <span class="dot" aria-hidden="true"></span>
    </button>
  {/each}
</div>

<style>
  .list { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .row {
    display: grid; grid-template-columns: 20px minmax(0, 1fr) 16px; align-items: center; gap: 12px; min-height: 56px; padding: 8px 14px;
    text-align: left; color: var(--ink); border: 1px solid var(--line); border-radius: var(--r-card); background: var(--surface);
    transition: background-color var(--t-std) var(--ease-out), box-shadow var(--t-std) var(--ease-out);
  }
  .row.on { background: var(--raised); box-shadow: 3px 3px 0 -1px var(--line); border-color: var(--muted); }
  .txt { display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; }
  .label { font-weight: 600; overflow-wrap: anywhere; }
  .hint { font-size: var(--fs-sm); color: var(--muted); }
  .dot { width: 14px; height: 14px; border-radius: 50%; border: 1.5px solid var(--muted); justify-self: end; }
  .on .dot { border-color: var(--ink); background: radial-gradient(var(--ink) 0 38%, transparent 42%); }
</style>
