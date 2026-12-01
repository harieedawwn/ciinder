<script lang="ts">
  // One one-tap card: tap an option, see the right one (900 ms when wrong), then `onresolve`.
  import type { QuickCard } from '../../core/challenge'
  import { buzz } from '../../lib/haptics'
  import { play } from '../../lib/sound'
  import Rich from '../../render/Rich.svelte'
  import { LETTERS } from '../../play/registry'
  import IndexCard from '../../ui/IndexCard.svelte'

  let { card, onresolve, onpick }: { card: QuickCard; onresolve: (ok: boolean) => void; onpick?: (ok: boolean) => void } = $props()

  let picked = $state<number | null>(null)
  const done = $derived(picked !== null)

  function pick(i: number) {
    if (done) return
    picked = i
    const ok = i === card.correct
    play(ok ? 'check' : 'error')
    buzz(ok ? 'good' : 'bad')
    onpick?.(ok)
    setTimeout(() => onresolve(ok), ok ? 420 : 900)
  }
</script>

<IndexCard>
  <div class="card">
    <div class="prompt"><Rich src={card.prompt} /></div>
    <div class="opts" class:two={card.kind === 'tf'} role="group" aria-label="Đáp án">
      {#each card.options as text, i (i)}
        {@const right = done && i === card.correct}
        {@const wrong = done && picked === i && i !== card.correct}
        <button class="opt press" class:right class:wrong class:dim={done && !right && !wrong} disabled={done} onclick={() => pick(i)}>
          {#if card.kind !== 'tf'}<span class="ltr num" aria-hidden="true">{LETTERS[i]}</span>{/if}
          <span class="txt"><Rich inline src={text} /></span>
        </button>
      {/each}
    </div>
    <p class="live" role="status">{done ? (picked === card.correct ? 'Đúng' : 'Sai') : ''}</p>
  </div>
</IndexCard>

<style>
  .card { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
  .prompt { font-size: var(--fs-lg); font-weight: 500; line-height: 1.5; overflow-wrap: anywhere; min-width: 0; }
  .opts { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .opts.two { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .opt {
    display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 8px 14px; text-align: left; color: var(--ink);
    border: 1px solid var(--line); border-radius: var(--r-ctl); background: var(--surface); min-width: 0;
    transition: background-color var(--t-std) var(--ease-out), border-color var(--t-std) var(--ease-out), opacity var(--t-std) var(--ease-out);
  }
  .two .opt { justify-content: center; font-weight: 600; }
  .ltr { flex: none; font-weight: 600; color: var(--muted); }
  .txt { min-width: 0; overflow-wrap: anywhere; }
  .right { background: var(--good-soft); border-color: var(--good); }
  .wrong { background: var(--bad-soft); border-color: var(--bad); }
  .dim { opacity: 0.55; }
  .live { min-height: 1.2em; font-size: var(--fs-sm); font-weight: 600; color: var(--muted); }
</style>
