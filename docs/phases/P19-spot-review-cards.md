Status: DONE
Needs: P15, P16
Touches: src/core/parse.ts, src/core/types.ts, src/core/grade.ts, src/core/issues.ts, src/core/srs.ts, src/play/Spot.svelte, src/play/registry.ts, src/state/progress.svelte.ts, src/modes/**, src/views/Home/**, src/views/Play/**, src/views/Editor/**, docs/FORMAT.md
Model: Sonnet 5.5 · medium — new kind + scheduling against a precise spec, all unit-testable
Chain: ok
Deploy: no · Screenshots: ≤ 4
Read: docs/spec/modes.md §2 §3 §4 §7, docs/FORMAT.md

## Do
- `spot` kind end to end (parser, grade, component, registry, FORMAT.md, tests).
- Leitner SRS (`core/srs.ts` pure + tests), `srs:index`, `review` mode line in the registry, "Cần ôn" rows in the Home strip.
- `cards` mode includes mind-map cards with the "Thẻ từ sơ đồ" option.
- Editor "Dán phần tiếp" + parser tolerance for repeated titles/meta (W_DUP_TITLE).

## Done when
- [x] Both spot examples in modes.md work by tap and keyboard, with corrections shown after reveal.
- [x] Answering wrong then right moves boxes as specified (tests with a fake clock); Home shows due counts without parsing sets.
- [x] Pasting a set in 3 parts gives the same parse as pasting it whole.
- [x] `npm run verify` passes.

## Log
- `spot` end to end: `core/block.ts` `spotParts` (braces in math skipped), grade like mcq, `play/Spot.svelte` (inline underlined segments + ruled rows, keys 1–9), FORMAT.md §2/§5/§7/§9; checked at 360px (no overflow, strike + fix + wrong-pick marks).
- SRS: `core/srs.ts` (pure, day passed in; tests use fixed days). Key = item `id` (already hash of kind+prompt+first item), not a second hash. Recorded in `Player.finish` for answered items only (flash/essay via rating); `srs:index` holds due + per-day counts of later items so Home counts stay right as days pass.
- `review` mode (attempt.due, max 30, oldest first), Home "Cần ôn" cards in Today; `cards` includes mind-map cards (`core/mindcards.ts`, virtual `mc-` flash items) with the "Thẻ từ sơ đồ" switch (default on when the set has no flash).
- Multi-part paste: Editor "Dán phần tiếp" (`cleanPart`) + `W_DUP_TITLE` drop of repeated head right before a block/section.
- Not done on purpose: guide section for spot (P21); backup restore does not rebuild `srs:index` until the next finished attempt.
