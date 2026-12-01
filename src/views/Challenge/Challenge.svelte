<script lang="ts">
  // Thử thách: picker (three index cards with records) → one game → outcome. docs/spec/modes.md §5.
  import { pairRounds, pairSources, quickCards, itemScores, MIN_PAIRS, type QuickCard, type Tile } from '../../core/challenge'
  import { withMindCards } from '../../core/mindcards'
  import type { QuizSet } from '../../core/types'
  import { parse } from '../../core/parse'
  import { PLAYABLE } from '../../play/registry'
  import { play } from '../../lib/sound'
  import { hasMath, loadRender } from '../../render/rich.svelte'
  import { getSet } from '../../state/library.svelte'
  import { flush, loadProgress, progress, recordSrs, saveSoon, type Best } from '../../state/progress.svelte'
  import { go } from '../../state/router.svelte'
  import Button from '../../ui/Button.svelte'
  import Chip from '../../ui/Chip.svelte'
  import IndexCard from '../../ui/IndexCard.svelte'
  import Mark from '../../ui/Mark.svelte'
  import SaveBar from '../Shared/SaveBar.svelte'
  import Pairs from './Pairs.svelte'
  import Speed from './Speed.svelte'
  import Survival from './Survival.svelte'
  import type { Answered } from './types'

  type Game = keyof Best

  let { id }: { id: string } = $props()

  let title = $state('')
  let missing = $state(false)
  let cards = $state<QuickCard[]>([])
  let pairs = $state<Tile[][]>([])
  let known = new Set<string>()
  let base: QuizSet | null = null
  let game = $state<Game | null>(null)
  let seconds = $state(90)
  let seed = $state(1)
  let out = $state<{ game: Game; value: number; record: boolean } | null>(null)

  const best = $derived(progress.setId === id ? progress.data.best ?? {} : {})

  $effect(() => {
    void (async () => {
      const rec = await getSet(id).catch(() => undefined)
      if (!rec) return void (missing = true)
      base = parse(rec.source).set
      const set = withMindCards(base)
      const render = loadRender(hasMath(rec.source))
      await loadProgress(id)
      await render
      title = base.title
      seed = (Math.random() * 2 ** 32) >>> 0
      cards = quickCards(base, seed)
      pairs = pairRounds(pairSources(base), seed)
      known = new Set(set.items.filter((it) => PLAYABLE.has(it.kind)).map((it) => it.id))
    })()
    return flush
  })

  function start(g: Game) {
    seed = (Math.random() * 2 ** 32) >>> 0
    if (g !== 'pairs') cards = quickCards(base!, seed)
    else pairs = pairRounds(pairSources(base!), seed)
    out = null
    game = g
  }

  function finish(g: Game, value: number, answers: Answered[] = []) {
    const prev = progress.data.best?.[g]
    const record = value > 0 && (prev === undefined || (g === 'pairs' ? value < prev : value > prev))
    if (record) progress.data.best = { ...progress.data.best, [g]: value }
    if (answers.length) recordSrs(itemScores(answers), known)
    saveSoon()
    play(record ? 'achievement' : 'complete')
    game = null
    out = { game: g, value, record }
  }

  const showPairs = $derived(pairs.length > 0)
  const secs = (ms: number) => (ms / 1000).toFixed(1).replace('.', ',')
  const fmt = (g: Game, v: number | undefined) => (v === undefined ? 'Chưa có' : g === 'pairs' ? `${secs(v)} s` : `${v}`)
  const names: Record<Game, string> = { survival: 'Sinh tồn', speed: 'Tốc độ', pairs: 'Ghép cặp' }
  const unit: Record<Game, string> = { survival: 'câu đúng liên tiếp', speed: 'điểm', pairs: 'tổng thời gian' }
</script>

{#if missing}
  <section class="wrap"><p>Không tìm thấy bộ này.</p><Button icon="back" onclick={() => go('/')}>Thư viện</Button></section>
{:else if title}
  <section class="wrap">
    <SaveBar {id} />
    {#if !game}<h1>{title}</h1>{/if}

    {#if game === 'survival'}
      <Survival {cards} {seed} onend={(v, a) => finish('survival', v, a)} />
      <Button variant="quiet" icon="close" onclick={() => (game = null)}>Dừng</Button>
    {:else if game === 'speed'}
      <Speed {cards} {seed} {seconds} onend={(v, a) => finish('speed', v, a)} />
      <Button variant="quiet" icon="close" onclick={() => (game = null)}>Dừng</Button>
    {:else if game === 'pairs'}
      <Pairs rounds={pairs} onend={(ms) => finish('pairs', ms)} />
      <Button variant="quiet" icon="close" onclick={() => (game = null)}>Dừng</Button>
    {:else if out}
      <IndexCard>
        <div class="out">
          <p class="name">{names[out.game]}</p>
          <p class="big num"><Mark strong on={out.record} delay={200}>{out.game === 'pairs' ? `${secs(out.value)} s` : out.value}</Mark></p>
          <p class="unit">{unit[out.game]}{out.record ? ' · kỷ lục mới' : ''}</p>
          {#if !out.record && best[out.game] !== undefined}<p class="rec num">Kỷ lục: {fmt(out.game, best[out.game])}</p>{/if}
          <div class="acts">
            <Button variant="primary" icon="retry" onclick={() => start(out!.game)}>Chơi lại</Button>
            <Button icon="back" onclick={() => (out = null)}>Chọn trò khác</Button>
          </div>
        </div>
      </IndexCard>
    {:else}
      <p class="lead">Chọn một trò chơi nhanh. Câu trả lời vẫn được tính vào lịch ôn.</p>
      {#if cards.length >= 4}
        <IndexCard tabs={[{ label: 'Sinh tồn' }]}>
          <div class="pick">
            <p>Trả lời liên tiếp, sai ba lần là dừng.</p>
            <p class="rec num">Kỷ lục: {fmt('survival', best.survival)}</p>
            <Button variant="primary" icon="next" onclick={() => start('survival')}>Chơi</Button>
          </div>
        </IndexCard>
        <IndexCard tabs={[{ label: 'Tốc độ' }]}>
          <div class="pick">
            <p>Càng nhiều câu đúng càng tốt, ba câu liên tiếp nhân đôi điểm.</p>
            <div class="chips" role="group" aria-label="Thời gian">
              {#each [60, 90, 120] as s (s)}<Chip on={seconds === s} onclick={() => (seconds = s)}>{s} giây</Chip>{/each}
            </div>
            <p class="rec num">Kỷ lục: {fmt('speed', best.speed)}</p>
            <Button variant="primary" icon="clock" onclick={() => start('speed')}>Chơi</Button>
          </div>
        </IndexCard>
      {/if}
      {#if showPairs}
        <IndexCard tabs={[{ label: 'Ghép cặp' }]}>
          <div class="pick">
            <p>Chạm hai ô để ghép, nhanh nhất có thể.</p>
            <p class="rec num">Kỷ lục: {fmt('pairs', best.pairs)}</p>
            <Button variant="primary" icon="copy" onclick={() => start('pairs')}>Chơi</Button>
          </div>
        </IndexCard>
      {/if}
      <div class="home"><Button variant="quiet" icon="back" onclick={() => go('/')}>Thư viện</Button></div>
    {/if}
  </section>
{/if}

<style>
  .wrap {
    display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-content: start; max-width: 640px; margin: 0 auto;
    padding: 8px max(16px, var(--safe-r)) calc(32px + var(--safe-b)) max(16px, var(--safe-l));
  }
  .wrap > :global(*) { min-width: 0; }
  h1 { font-size: var(--fs-md); color: var(--muted); overflow-wrap: anywhere; }
  .lead { color: var(--muted); font-size: var(--fs-sm); }
  .pick, .out { display: grid; grid-template-columns: minmax(0, 1fr); gap: 10px; justify-items: start; }
  .pick p { overflow-wrap: anywhere; }
  .rec { font-size: var(--fs-sm); color: var(--muted); }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .name { font-size: var(--fs-sm); font-weight: 600; color: var(--muted); }
  .big { font-size: 3.5rem; font-weight: 600; line-height: 1; letter-spacing: -0.02em; }
  .unit { color: var(--muted); }
  .acts { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 6px; }
  .home { margin-left: -12px; }
</style>
