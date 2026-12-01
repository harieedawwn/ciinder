<script lang="ts">
  // Tốc độ: fixed time, +1 per correct answer, ×2 once the streak reaches 3.
  import { cardQueue, speedPoints, type QuickCard } from '../../core/challenge'
  import { play } from '../../lib/sound'
  import Mark from '../../ui/Mark.svelte'
  import type { Answered } from './types'
  import QuickCardView from './QuickCard.svelte'

  let { cards, seed, seconds, onend }: { cards: QuickCard[]; seed: number; seconds: number; onend: (points: number, answers: Answered[]) => void } = $props()

  const queue = cardQueue(cards, seed)
  const endsAt = Date.now() + seconds * 1000
  let card = $state<QuickCard>(queue.next().value!)
  let points = $state(0)
  let streak = $state(0)
  let left = $state(seconds * 1000)
  let over = false
  const answers: Answered[] = []
  const run = $state({ n: 0 })
  const doubled = $derived(streak >= 3)

  $effect(() => {
    const t = setInterval(() => {
      left = Math.max(0, endsAt - Date.now())
      // The card in flight is allowed to finish its reveal; time only stops new cards.
      if (left <= 0) clearInterval(t)
    }, 100)
    return () => clearInterval(t)
  })

  function pick(ok: boolean) {
    if (ok) {
      streak++
      points += speedPoints(streak)
      if (streak === 3) play('streak')
    } else streak = 0
  }

  function resolve(ok: boolean) {
    if (over) return
    answers.push({ itemId: card.itemId, ok })
    if (Date.now() >= endsAt) {
      over = true
      return onend(points, answers)
    }
    card = queue.next().value!
    run.n++
  }
</script>

<section class="game">
  <div class="stroke" aria-hidden="true"><span style:transform="scaleX({left / (seconds * 1000)})"></span></div>
  <header class="bar">
    <p class="time num" role="timer">{Math.ceil(left / 1000)} s</p>
    {#if doubled}<span class="chip num"><Mark strong>×2</Mark></span>{/if}
    <p class="score num">Điểm <strong>{points}</strong></p>
  </header>
  {#key run.n}<QuickCardView {card} onpick={pick} onresolve={resolve} />{/key}
</section>

<style>
  .game { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
  .stroke { height: 4px; border-radius: 2px; background: var(--line); overflow: hidden; }
  .stroke span { display: block; height: 100%; background: var(--mark-strong); transform-origin: left center; }
  .bar { display: flex; align-items: center; gap: 12px; }
  .time { font-weight: 600; }
  .chip { font-weight: 600; font-size: var(--fs-sm); }
  .score { margin-left: auto; font-size: var(--fs-sm); color: var(--muted); }
  .score strong { color: var(--ink); font-size: var(--fs-lg); }
</style>
