Status: DONE
Needs: -
Touches: src/views/Home/**, src/views/Shared/**, src/views/Read/**, src/modes/**, src/ui/** (new files only), src/state/router.svelte.ts, src/App.svelte, docs/DESIGN.md
Model: Sonnet 5.5 · medium — layout work against a concrete spec using existing desk components; taste pieces already exist
Chain: no
Deploy: no · Screenshots: ≤ 8
Read: docs/spec/ui-refresh.md, docs/spec/modes.md §1 §6, docs/DESIGN.md (do-not list + Layout v2). Load skills: art-direction, web-ui-multidevice.

## Do
- First-run card (spec A), library layout + "Hôm nay" strip with "Làm tiếp" (spec B), set screen rebuilt around the mode
  registry with sticky start bar and "Nội dung" list (spec C), player width caps (spec D), Words added to DESIGN.md (spec E).
- `src/modes/registry.ts` with `practice`, `test`, `cards` (= current "Học tự luận" study attempt), `read`. Later phases add
  `review` and `challenge` as one line each.
- `#/read/<id>[/<section>]` Đọc bài view (modes.md §6), sharing logic with views/Key.
- "Xem bộ mẫu" link: render it only if `public/samples/index.json` exists (P21 adds it).

## Done when
- [x] Everything in ui-refresh.md "Done when".
- [x] Shared link (`#s=` and `#k=`) opens the same set screen with mode list + options + start bar.
- [x] `npm run verify` passes; no new runtime dependency.

## Log
- StartPanel is now the one set screen (SetSheet via Sheet `wide`, shared `#s=`/`#k=` + standalone via Start): ModeList from `src/modes/registry.ts`, Tùy chọn only for practice/test, Nội dung → `#/read/<id>/<n>`, sticky bar (static 2-col ≥ 900px).
- Read view (`views/Read`) reuses `Key/key.ts`; works in the standalone shell too. First-run = EmptyDesk 3 steps (guide fetched via `lib/guide.ts`).
- Home: col 1120px, "Hôm nay" > "Làm tiếp" (reads `prog:<id>` directly), search ≥ 8 sets, subject chips ≥ 2.
- Deferred to later phases: "Xem bộ mẫu" link (P21, needs public/samples/index.json), set-card counts for sơ đồ/hình (P16), "Cần ôn" rows (P19), review/challenge registry lines.
- Checked 360×640 and 1280×800 (120-char title, 123 items, 20 sets): no overflow, start button visible. Shots: /tmp scratch only (not committed). Player: figure max 340px; 680px column already met the cap.
