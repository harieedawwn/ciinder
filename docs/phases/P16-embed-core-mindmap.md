Status: CLAIMED 2026-12-01 09:41 UTC
Needs: -
Touches: src/core/embeds/**, src/embeds/**, src/render/**, src/core/parse.ts, src/core/types.ts, src/core/issues.ts, src/play/Note.svelte, src/play/registry.ts, src/styles/rich.css, vite.player.config.ts, src/player/**
Model: Opus 5.5 · medium — sets the embed architecture every later phase copies, plus the most taste-heavy renderer (mind map)
Chain: no
Deploy: no · Screenshots: ≤ 6
Read: docs/spec/embeds.md §1 §2 §3, docs/FORMAT.md §1–§4, docs/spec/ref/mindmap-*.jpg, docs/DESIGN.md. Load skills: art-direction, web-ui-multidevice.

## Do
- Embed syntax + leniency + issues with absolute line numbers (embeds.md §1), including inner-fence handling in pre-processing.
- Registries (core + UI) with ALL 7 names and aliases registered now. For geo, plot, bbt, chart, timeline, flow create stub
  modules (`src/core/embeds/<name>.ts` parse returns `{ model: { raw }, issues: [] }`, `src/embeds/<Name>.svelte` renders the
  body as a code block) so P17 and P18 only replace their own files and never touch the registries.
- Rendering path through `render/markdown.ts` placeholders + `Rich.svelte` mount/unmount; lazy chunks; standalone player inlines them.
- `mindmap` parser, `cardsFromMindmap`, `layoutTree` (all tested) and `Mindmap.svelte` (tree view, map view, collapse, toolbar,
  Che chữ, fullscreen sheet). `--- mindmap` block kind (aliases in embeds.md table) = note with a mind map body.
- Update docs/FORMAT.md (new §: embeds pointer, `mindmap` kind, aliases) in the same commit as the parser.

## Done when
- [ ] Mind map example from embeds.md §3 and a 60-node map with formulas render correctly at 360px (tree) and 1280px (map),
      Sáng and Đêm; no horizontal page overflow; fullscreen map scrolls and zooms on a phone viewport.
- [ ] Unclosed `:::`, fenced ```` ```mindmap ````, unknown embed name and a broken indent all parse with warnings, never errors.
- [ ] Initial JS budget still ≤ 90 KB gzip (embeds are lazy); report player.html size before/after.
- [ ] `npm run verify` passes.

## Log
