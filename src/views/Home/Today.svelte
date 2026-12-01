<script lang="ts">
  // "Hôm nay" strip: the "Làm tiếp" card and one "Cần ôn" card per set with items due. Renders nothing when empty.
  import { dueOn, epochDay, REVIEW_MAX } from '../../core/srs'
  import { loadSrsIndex } from '../../state/progress.svelte'
  import { go } from '../../state/router.svelte'
  import type { SetEntry } from '../../state/library.svelte'
  import Button from '../../ui/Button.svelte'
  import IndexCard from '../../ui/IndexCard.svelte'
  import { startOptions } from '../../state/session.svelte'
  import { findResume, type Resume } from './resume'

  let { entries }: { entries: SetEntry[] } = $props()

  let resume = $state<Resume | null>(null)
  let due = $state<{ entry: SetEntry; n: number }[]>([])
  $effect(() => {
    const list = entries
    void findResume(list).then((r) => (resume = r))
    void loadSrsIndex().then((idx) => {
      const today = epochDay(Date.now())
      due = list
        .map((entry) => ({ entry, n: idx[entry.id] ? dueOn(idx[entry.id], today) : 0 }))
        .filter((d) => d.n > 0)
        .sort((a, b) => b.n - a.n)
        .slice(0, 6)
    })
  })

  function review(id: string) {
    startOptions.fresh = true
    startOptions.due = true
    startOptions.mind = true
    startOptions.mode = 'practice'
    go(`/play/${id}`)
  }

  function go_on() {
    if (!resume) return
    startOptions.fresh = false
    go(`/play/${resume.entry.id}`)
  }
</script>

{#if resume || due.length}
  <section class="today" aria-label="Hôm nay">
    <h2>Hôm nay</h2>
    <div class="strip">
      {#each due as d (d.entry.id)}
        <IndexCard plain class="resume">
          <div class="in">
            <div class="txt">
              <p class="kicker">Cần ôn</p>
              <p class="title">{d.entry.title}</p>
              <p class="count num">{Math.min(d.n, REVIEW_MAX)}{d.n > REVIEW_MAX ? '+' : ''} câu cần ôn</p>
            </div>
            <Button variant="primary" icon="retry" onclick={() => review(d.entry.id)}>Ôn ngay</Button>
          </div>
        </IndexCard>
      {/each}
      {#if resume}
      <IndexCard plain class="resume">
        <div class="in">
          <div class="txt">
            <p class="kicker">Làm tiếp · {resume.label}</p>
            <p class="title">{resume.entry.title}</p>
            <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax={resume.total} aria-valuenow={resume.pos}>
              <span style="width:{Math.round((resume.pos / resume.total) * 100)}%"></span>
            </div>
            <p class="count num">{resume.pos} / {resume.total}</p>
          </div>
          <Button variant="primary" icon="next" onclick={go_on}>Tiếp tục</Button>
        </div>
      </IndexCard>
      {/if}
    </div>
  </section>
{/if}

<style>
  .today { margin-bottom: 28px; }
  h2 { font-size: var(--fs-sm); font-weight: 600; color: var(--muted); margin-bottom: 10px; }
  .strip { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(280px, 420px); gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 4px; }
  .strip > :global(*) { scroll-snap-align: start; min-width: 0; }
  @media (max-width: 599px) { .strip { grid-auto-columns: 100%; } }
  .in { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; align-items: center; }
  .txt { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; min-width: 0; }
  .kicker { font-size: var(--fs-xs); color: var(--muted); font-weight: 600; }
  .title { font-weight: 600; overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .bar { height: 4px; border-radius: 2px; background: var(--line); overflow: hidden; }
  .bar span { display: block; height: 100%; background: var(--accent); }
  .count { font-size: var(--fs-xs); color: var(--muted); }
  @media (max-width: 380px) { .in { grid-template-columns: minmax(0, 1fr); } }
</style>
