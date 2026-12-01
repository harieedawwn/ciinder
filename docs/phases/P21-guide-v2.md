Status: CLAIMED 2026-12-01T12:45:03Z
Needs: P17, P18, P19
Touches: public/ciinder-guide.md, src/lib/aiPrompts.ts, src/core/guide.test.ts, public/samples/**, src/views/Guide/**, src/views/Home/** (sample link only)
Model: Sonnet 5.5 · medium — content wiring; the guide text is already written by the manager
Chain: ok
Deploy: no · Screenshots: ≤ 2
Read: docs/spec/guide-v2.md (the new guide, written by the manager), docs/FORMAT.md

## Do
- Replace public/ciinder-guide.md with docs/spec/guide-v2.md. Keep its wording; only fix examples that fail to parse and
  tell the user in the report what changed. Then delete docs/spec/guide-v2.md.
- guide.test: every ```text block parses with zero errors AND zero embed warnings.
- `AI_PROMPTS` = four short messages matching guide §1: Làm ngay · Lên kế hoạch trước · Chuyển nguyên văn · Tóm tắt bài học.
  Each ≤ 3 lines, says "Làm theo file ciinder-guide.md đính kèm", leaves a blank for môn/lớp/số câu.
- `public/samples/`: one sample set "Bộ mẫu — Vật lí 11: Sóng cơ" (~25 items) that uses every kind and every embed in
  realistic content (reuse guide examples), + `index.json`. "Xem bộ mẫu" opens it as a shared set (not saved until the user saves).

## Done when
- [ ] Guide test green; sample set has zero issues; opening the sample from first run works offline (PWA cache includes it).
- [ ] `npm run verify` passes.

## Log
