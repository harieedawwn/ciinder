Status: CLAIMED 2026-12-01T12:37Z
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
- [ ] Each game playable to its result screen at 360×640 portrait and 844×390 landscape; touch targets ≥ 44px.
- [ ] Ghép cặp builds rounds from match pairs, flash cards and mind-map cards; hidden when fewer than 4 pairs.
- [ ] Reduced motion: no shake, instant fades. `npm run verify` passes.

## Log
