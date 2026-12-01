<script lang="ts">
  // Sinh tồn: endless queue, three lives, result = consecutive correct answers.
  import { cardQueue, type QuickCard } from '../../core/challenge'
  import type { Answered } from './types'
  import QuickCardView from './QuickCard.svelte'

  let { cards, seed, onend }: { cards: QuickCard[]; seed: number; onend: (streak: number, answers: Answered[]) => void } = $props()

  const queue = cardQueue(cards, seed)
  let card = $state<QuickCard>(queue.next().value!)
  let lives = $state(3)
  let streak = $state(0)
  let best = 0
  const answers: Answered[] = []
  const run = $state({ n: 0 })

  function resolve(ok: boolean) {
    answers.push({ itemId: card.itemId, ok })
    if (ok) {
      streak++
      best = Math.max(best, streak)
    } else {
      streak = 0
      lives--
      if (lives <= 0) return onend(best, answers)
    }
    card = queue.next().value!
    run.n++
  }
</script>

<section class="game">
  <header class="bar">
    <p class="lives" role="img" aria-label="Còn {lives} trong 3 mạng">
      {#each [0, 1, 2] as i (i)}<span class="stamp" class:lost={i >= lives}></span>{/each}
    </p>
    <p class="score num">Liên tiếp <strong>{streak}</strong></p>
  </header>
  {#key run.n}<QuickCardView {card} onresolve={resolve} />{/key}
</section>

<style>
  .game { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
  .bar { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .lives { display: flex; gap: 8px; }
  .stamp { position: relative; width: 22px; height: 22px; border: 2px solid var(--ink); border-radius: 50%; box-shadow: inset 0 0 0 3px var(--surface), inset 0 0 0 9px var(--ink); }
  .stamp.lost { border-color: var(--muted); box-shadow: none; opacity: 0.6; }
  .stamp.lost::after { content: ''; position: absolute; left: -4px; right: -4px; top: 50%; height: 2px; background: var(--bad); transform: rotate(-35deg); }
  .score { font-size: var(--fs-sm); color: var(--muted); }
  .score strong { color: var(--ink); font-size: var(--fs-lg); }
</style>
