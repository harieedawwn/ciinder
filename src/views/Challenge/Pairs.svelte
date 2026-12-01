<script lang="ts">
  // Ghép cặp: tap two tiles; a match is highlighted and fades, a miss shakes. Result = total time.
  import type { Tile } from '../../core/challenge'
  import { buzz } from '../../lib/haptics'
  import { play } from '../../lib/sound'
  import Rich from '../../render/Rich.svelte'
  import Mark from '../../ui/Mark.svelte'

  let { rounds, onend }: { rounds: Tile[][]; onend: (ms: number) => void } = $props()

  let round = $state(0)
  let first = $state<number | null>(null)
  let gone = $state<number[]>([])
  let shake = $state<number[]>([])
  let busy = false
  let elapsed = 0
  let startedAt = Date.now()
  let now = $state(Date.now())
  const tiles = $derived(rounds[round])

  $effect(() => {
    const t = setInterval(() => (now = Date.now()), 250)
    return () => clearInterval(t)
  })

  function tap(i: number) {
    if (busy || gone.includes(i) || first === i) return
    if (first === null) {
      first = i
      play('select')
      return
    }
    const a = first
    first = null
    if (tiles[a].pair === tiles[i].pair) {
      play('check')
      buzz('good')
      gone = [...gone, a, i]
      if (gone.length === tiles.length) {
        busy = true
        setTimeout(next, 520)
      }
    } else {
      play('error')
      buzz('bad')
      shake = [a, i]
      busy = true
      setTimeout(() => {
        shake = []
        busy = false
      }, 380)
    }
  }

  function next() {
    elapsed += Date.now() - startedAt
    if (round + 1 >= rounds.length) return onend(elapsed)
    round++
    gone = []
    startedAt = Date.now()
    busy = false
  }
</script>

<section class="game">
  <header class="bar">
    <p class="rd num">Lượt {round + 1}/{rounds.length}</p>
    <p class="time num">{Math.floor((elapsed + now - startedAt) / 1000)} s</p>
  </header>
  <div class="grid">
    {#each tiles as t, i (round + ':' + i)}
      <button class="tile press" class:sel={first === i} class:gone={gone.includes(i)} class:shake={shake.includes(i)} disabled={gone.includes(i)} onclick={() => tap(i)}>
        <span class="t"><Mark on={gone.includes(i)} strong><Rich inline src={t.text} /></Mark></span>
      </button>
    {/each}
  </div>
</section>

<style>
  .game { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .bar { display: flex; justify-content: space-between; font-size: var(--fs-sm); color: var(--muted); font-weight: 600; }
  .grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .tile {
    min-height: 64px; min-width: 0; padding: 6px 8px; display: grid; place-items: center; text-align: center; color: var(--ink);
    border: 1px solid var(--line); border-radius: var(--r-ctl); background: var(--surface); font-size: var(--fs-sm); line-height: 1.35;
    transition: background-color var(--t-std) var(--ease-out), border-color var(--t-std) var(--ease-out), opacity 420ms var(--ease-out);
  }
  .t { min-width: 0; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 4; line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
  .sel { background: var(--accent-soft); border-color: var(--accent); }
  .gone { opacity: 0; pointer-events: none; }
  .shake { border-color: var(--bad); background: var(--bad-soft); animation: shake 360ms var(--ease-out); }
  @keyframes shake { 20% { transform: translateX(-6px) } 40% { transform: translateX(6px) } 60% { transform: translateX(-4px) } 80% { transform: translateX(3px) } }
  :global([data-motion='reduce']) .shake { animation: none; }
  :global([data-motion='reduce']) .tile { transition: none; }
  @media (orientation: landscape) and (max-height: 520px) { .grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } .tile { min-height: 56px; } }
</style>
