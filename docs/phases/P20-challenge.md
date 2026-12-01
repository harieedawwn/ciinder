Status: DONE
Needs: P19
Touches: src/views/Challenge/**, src/modes/registry.ts, src/state/progress.svelte.ts, src/state/router.svelte.ts
Model: Sonnet 5.5 · medium — three small games on top of the existing player components and sounds
Chain: ok
Deploy: yes · Screenshots: ≤ 4
Read: docs/spec/modes.md §5, docs/DESIGN.md (do-not list: no confetti, emoji, arcade). Load skills: art-direction, web-ui-multidevice.

## Do
- `challenge` mode: picker with three IndexCards + best scores; Sinh tồn, Tốc độ, Ghép cặp per spec; tf statements become
  single Đúng/Sai cards; answers feed SRS; records in progress `best`.

## Done when
- [x] Each game playable to its result screen at 360×640 portrait and 844×390 landscape; touch targets ≥ 44px.
- [x] Ghép cặp builds rounds from match pairs, flash cards and mind-map cards; hidden when fewer than 4 pairs.
- [x] Reduced motion: no shake, instant fades. `npm run verify` passes.

## Log
- Route `#/challenge/<id>` (view picks game locally); mode `challenge` in registry, needs ≥4 one-tap cards or ≥4 pairs.
- Core in `src/core/challenge.ts` (+ tests): quickCards, cardQueue, speedPoints, pairSources, pairRounds, itemScores.
- Decisions: Sinh tồn uses one-tap kinds only (single mcq, tf statements, spot with one wrong part) — short/cloze skipped to avoid typing UI on a fast game; Ghép cặp answers don't feed SRS; one record per game (speed shared across 60/90/120 s).
- Touched StartPanel.svelte (outside Touches) only to pass quick/pairs counts to the mode registry; App.svelte for the route.
- Checked in Chromium at 360×640 and 844×390: no horizontal overflow, tiles ≥ 56px, all three games reach results (messy 80-item set).
