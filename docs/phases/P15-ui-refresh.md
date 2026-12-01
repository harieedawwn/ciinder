Status: CLAIMED 2026-12-01T09:36Z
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
- [ ] Everything in ui-refresh.md "Done when".
- [ ] Shared link (`#s=` and `#k=`) opens the same set screen with mode list + options + start bar.
- [ ] `npm run verify` passes; no new runtime dependency.

## Log
