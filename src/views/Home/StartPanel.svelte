<script lang="ts">
  // Mode choice + start/resume buttons for one set; used by the library sheet and the standalone player.
  import type { Snippet } from 'svelte'
  import { kindCounts, sectionCounts, selectItems, STUDY_KINDS } from '../../core/attempt'
  import { availableModes, MODES } from '../../modes/registry'
  import type { QuizSet } from '../../core/types'
  import { PLAYABLE } from '../../play/registry'
  import { parse } from '../../core/parse'
  import { getSet, touchSet } from '../../state/library.svelte'
  import { loadProgress } from '../../state/progress.svelte'
  import { go } from '../../state/router.svelte'
  import { setPrint, type Print } from './print'
  import { startOptions } from '../../state/session.svelte'
  import Button from '../../ui/Button.svelte'
  import Fingerprint from '../../ui/Fingerprint.svelte'
  import ContentList from './ContentList.svelte'
  import ModeList from './ModeList.svelte'
  import StartOptions from './StartOptions.svelte'
  import { loadPrefs, newSeed, savePrefs, type StartPrefs } from './startPrefs'

  type Info = { id: string; subject?: string; count: number }
  let { entry, active = true, onstart, extra, withKey = false }: { entry: Info; active?: boolean; onstart?: () => void; extra?: Snippet; withKey?: boolean } = $props()


  let loaded = $state<string | null>(null)
  /** Essay + flash items (Học tự luận). */
  let studyCount = $state(0)
  /** Position of an unfinished attempt ("Tiếp tục"), e.g. "5/20". */
  let resume = $state('')
  let print = $state<Print | null>(null)
  let quiz = $state<QuizSet | null>(null)
  let optionsOpen = $state(true)
  let sel = $state<string>('practice')
  let opt = $state<StartPrefs>({ mode: 'practice', shuffle: true, mixOptions: true, kinds: [], sections: [], count: 0, seed: newSeed() })

  const kinds = $derived(quiz ? kindCounts(quiz, PLAYABLE) : [])
  const sections = $derived(quiz ? sectionCounts(quiz, PLAYABLE) : [])
  const pool = $derived(quiz ? selectItems(quiz, { ...opt, count: 0 }, PLAYABLE).length : 0)
  const picked = $derived(quiz ? selectItems(quiz, opt, PLAYABLE) : [])
  const modes = $derived(availableModes({ scored: quiz ? quiz.items.filter((it) => PLAYABLE.has(it.kind)).length : entry.count, study: studyCount }))
  const mode = $derived(modes.find((m) => m.id === sel) ?? modes[0])
  /** Sections for the "Nội dung" list: every section with at least one question. */
  const toc = $derived(quiz ? quiz.sections.map((s, index) => ({ index, title: s.title, n: quiz!.items.filter((it) => it.sectionId === s.id && it.kind !== 'note').length })).filter((s) => s.n > 0) : [])
  const summary = $derived(!mode ? '' : mode.run.kind === 'route' ? mode.label : mode.id === 'cards' ? `${studyCount} thẻ · ${mode.label}` : `${picked.length} câu · ${mode.label}`)
  const filtered = $derived(opt.kinds.length > 0 || opt.sections.length > 0 || (opt.count > 0 && opt.count < pool))

  $effect(() => {
    if (loaded === entry.id) savePrefs(entry.id, $state.snapshot(opt))
  })

  $effect(() => {
    const id = entry.id
    if (!active) return
    resume = ''
    void setPrint(id).then((p) => { if (entry.id === id) print = p })
    void loadProgress(id).then((p) => {
      if (entry.id === id && p.current) resume = `${Math.min(p.current.pos + 1, p.current.order.length)}/${p.current.order.length}`
    })
    if (loaded === id) return
    void getSet(id).then((rec) => {
      if (!rec) return
      const set = parse(rec.source).set
      const { meta, items } = set
      studyCount = items.filter((it) => STUDY_KINDS.has(it.kind)).length
      const saved = loadPrefs(id)
      const kindIds = new Set(kindCounts(set, PLAYABLE).map((k) => k.kind))
      const sectionIds = new Set(sectionCounts(set, PLAYABLE).map((s) => s.id))
      opt = {
        mode: saved?.mode ?? meta.mode,
        shuffle: saved?.shuffle ?? meta.shuffle,
        mixOptions: saved?.mixOptions ?? true,
        kinds: (saved?.kinds ?? []).filter((k) => kindIds.has(k)),
        sections: (saved?.sections ?? []).filter((s) => sectionIds.has(s)),
        count: saved?.count ?? 0,
        seed: saved?.seed ?? newSeed(),
      }
      sel = opt.mode
      quiz = set
      loaded = id
    })
  })

  function start(fresh: boolean) {
    const run = mode.run
    if (run.kind === 'route') {
      onstart?.()
      go(run.href(entry.id))
      return
    }
    const study = !!run.study
    if (!study) opt.mode = run.mode
    startOptions.fresh = fresh
    startOptions.only = null
    startOptions.study = study
    startOptions.mode = opt.mode
    startOptions.shuffle = opt.shuffle
    startOptions.mixOptions = opt.mixOptions
    startOptions.pick = fresh && !study && filtered ? picked : null
    if (fresh) opt.seed = newSeed()
    void touchSet(entry.id, { openedAt: Date.now() })
    onstart?.()
    go(`/play/${entry.id}`)
  }
</script>

<div class="panel">
  <div class="head">
    <p class="meta">
      {#if entry.subject}<span>{entry.subject}</span>{/if}
      <span class="num">{entry.count} câu</span>
    </p>
    {#if print}<Fingerprint size="lg" kinds={print.kinds} done={print.done} />{/if}
  </div>
  <div class="modes">
    <h3>Chọn cách học</h3>
    <ModeList {modes} bind:value={sel} />
  </div>
  {#if quiz && mode?.options}
    <div class="opts">
      <Button variant="quiet" icon={optionsOpen ? 'up' : 'down'} aria-expanded={optionsOpen} onclick={() => (optionsOpen = !optionsOpen)}>Tùy chọn</Button>
      {#if optionsOpen}<StartOptions bind:opt {kinds} {sections} {pool} />{/if}
    </div>
  {/if}
  <div class="toc"><ContentList id={entry.id} sections={toc} onopen={onstart} /></div>
  {#if withKey && quiz}<div class="keybtn"><Button variant="quiet" icon="file" onclick={() => { onstart?.(); go(`/key/${entry.id}`) }}>Đáp án &amp; in</Button></div>{/if}
  <div class="extra">{@render extra?.()}</div>
  <div class="bar">
    <p class="sum num">{summary}</p>
    <div class="go">
      {#if resume && mode?.run.kind === 'play'}
        <Button variant="primary" icon="next" onclick={() => start(false)}>Tiếp tục <span class="num">{resume}</span></Button>
        <Button icon="retry" onclick={() => start(true)}>Bắt đầu</Button>
      {:else}
        <Button variant="primary" icon="check" onclick={() => start(true)}>Bắt đầu</Button>
      {/if}
    </div>
  </div>
</div>

<style>
  .panel { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; min-width: 0; }
  .panel > * { min-width: 0; }
  h3 { font-size: var(--fs-sm); font-weight: 600; color: var(--muted); margin-bottom: 8px; }
  .head { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .meta { display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: var(--fs-sm); color: var(--muted); }
  .opts { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; justify-items: start; }
  .opts > :global(.opts) { justify-self: stretch; }
  .extra:empty { display: none; }
  .bar {
    position: sticky; bottom: 0; z-index: 1; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px;
    padding: 12px 0 calc(8px + var(--bar-safe, 0px)); background: var(--surface); border-top: 1px solid var(--line);
  }
  .sum { flex: 1 1 8rem; min-width: 0; font-size: var(--fs-sm); font-weight: 600; overflow-wrap: anywhere; }
  .go { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-left: auto; }
  @media (min-width: 900px) {
    .panel {
      grid-template-columns: minmax(0, 5fr) minmax(0, 4fr); column-gap: 32px; align-items: start;
      grid-template-rows: auto auto auto auto 1fr auto;
      grid-template-areas: 'head opts' 'modes opts' 'toc opts' 'key opts' '. opts' 'extra bar';
    }
    .head { grid-area: head } .modes { grid-area: modes } .opts { grid-area: opts } .toc { grid-area: toc }
    .extra { grid-area: extra } .bar { grid-area: bar; position: static; border-top: 0; padding-top: 0 }
    .keybtn { grid-area: key }
  }
</style>
