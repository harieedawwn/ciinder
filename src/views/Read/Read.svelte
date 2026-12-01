<script lang="ts">
  // Đọc bài (docs/spec/modes.md §6): the whole set in order with answers + explanations; "Che đáp án" hides them per question.
  import { tick } from 'svelte'
  import { parse } from '../../core/parse'
  import type { Item, QuizSet } from '../../core/types'
  import Rich from '../../render/Rich.svelte'
  import { getSet } from '../../state/library.svelte'
  import { go } from '../../state/router.svelte'
  import Button from '../../ui/Button.svelte'
  import Mark from '../../ui/Mark.svelte'
  import Switch from '../../ui/Switch.svelte'
  import { keyPrompt, keyRows } from '../Key/key'

  let { id, section }: { id: string; section?: number } = $props()

  let quiz = $state<QuizSet | null>(null)
  let missing = $state(false)
  let hide = $state(false)
  let shown = $state<Record<string, boolean>>({})

  $effect(() => {
    void getSet(id).then(async (rec) => {
      if (!rec) return void (missing = true)
      quiz = parse(rec.source).set
      await tick()
      if (section !== undefined) document.getElementById(`sec-${section}`)?.scrollIntoView({ block: 'start' })
    })
  })

  /** Items grouped by section; items before the first section get no heading. */
  const groups = $derived.by(() => {
    if (!quiz) return []
    const out: { index: number; title: string; items: { it: Item; n: number }[] }[] = [{ index: -1, title: '', items: [] }]
    quiz.sections.forEach((s, i) => out.push({ index: i, title: s.title, items: [] }))
    let n = 0
    for (const it of quiz.items) {
      const at = quiz.sections.findIndex((s) => s.id === it.sectionId)
      out[at + 1].items.push({ it, n: it.kind === 'note' ? 0 : ++n })
    }
    return out.filter((g) => g.title || g.items.length)
  })

  const hasAnswer = (it: Item) => keyRows(it, true).length > 0 || !!it.explain
</script>

{#if quiz}
  <article class="read">
    <div class="bar">
      <Button variant="quiet" icon="back" onclick={() => go('/')}>Thư viện</Button>
      <Switch bind:checked={hide} label="Che đáp án" />
    </div>
    <h1>{quiz.title}</h1>
    {#each groups as g (g.index)}
      <section id="sec-{g.index}">
        {#if g.title}<h2 class="sec"><span>{g.title}</span></h2>{/if}
        {#each g.items as { it, n } (it.id)}
          {#if it.kind === 'note'}
            <div class="note"><Rich src={it.prompt} /></div>
          {:else}
            {@const rows = keyRows(it, true)}
            <div class="q">
              <p class="prompt"><span class="n num">{n}.</span> <Rich src={keyPrompt(it, hide && !shown[it.id] ? false : true)} /></p>
              {#if hide && !shown[it.id] && hasAnswer(it)}
                <button class="reveal press" onclick={() => (shown[it.id] = true)}><Mark on strong>Chạm để xem đáp án</Mark></button>
              {:else}
                {#if rows.length}
                  <ul class="rows">
                    {#each rows as r, i (i)}
                      <li>{#if r.good}<Mark strong><Rich inline src={r.text} /></Mark>{:else}<Rich inline src={r.text} />{/if}</li>
                    {/each}
                  </ul>
                {/if}
                {#if it.explain}<div class="explain"><Rich src={it.explain} /></div>{/if}
              {/if}
            </div>
          {/if}
        {/each}
      </section>
    {/each}
  </article>
{:else if missing}
  <section class="read"><p>Không tìm thấy bộ câu hỏi.</p><Button icon="back" onclick={() => go('/')}>Thư viện</Button></section>
{/if}

<style>
  .read {
    display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; align-content: start; max-width: 720px; margin: 0 auto;
    padding: 8px max(16px, var(--safe-r)) calc(48px + var(--safe-b)) max(16px, var(--safe-l));
  }
  .bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
  h1 { font-size: var(--fs-xl); overflow-wrap: anywhere; }
  section { display: grid; grid-template-columns: minmax(0, 1fr); gap: 20px; min-width: 0; scroll-margin-top: 72px; }
  .sec { position: relative; height: 30px; margin-top: 12px; border-bottom: 1px solid var(--line); font-size: var(--fs-xs); font-weight: 600; }
  .sec span {
    position: absolute; left: 0; bottom: -1px; max-width: 100%; height: 30px; padding: 0 14px; display: inline-flex; align-items: center;
    background: var(--surface); border: 1px solid var(--line); border-bottom-color: var(--surface); border-radius: var(--r-chip) var(--r-chip) 0 0;
    overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
  }
  .note, .q { min-width: 0; overflow-wrap: anywhere; }
  .q { padding: 14px 16px; background: var(--raised); border: 1px solid var(--line); border-radius: var(--r-card); display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
  .prompt { display: flex; gap: 8px; font-weight: 600; }
  .prompt > :global(*:last-child) { min-width: 0; }
  .n { flex: none; }
  .rows { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; list-style: none; margin: 0 0 0 24px; padding: 0; }
  .explain { margin-left: 24px; color: var(--muted); font-size: var(--fs-sm); }
  .reveal { justify-self: start; min-height: 44px; margin-left: 24px; padding: 0 4px; color: var(--ink); font-size: var(--fs-sm); font-weight: 600; }
</style>
