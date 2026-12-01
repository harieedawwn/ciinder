Status: CLAIMED 2026-12-01T12:31:15Z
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
- [ ] Both spot examples in modes.md work by tap and keyboard, with corrections shown after reveal.
- [ ] Answering wrong then right moves boxes as specified (tests with a fake clock); Home shows due counts without parsing sets.
- [ ] Pasting a set in 3 parts gives the same parse as pasting it whole.
- [ ] `npm run verify` passes.

## Log
