Status: DONE
Needs: P20, P21
Touches: any (fixes only)
Model: Sonnet 5.5 · high — verify pass against the specs; finding edge cases is the job
Chain: no
Deploy: yes · Screenshots: ≤ 12
Read: docs/spec/embeds.md, docs/spec/modes.md, docs/spec/ui-refresh.md, docs/spec/notes.md. Load skills: web-ui-multidevice.

## Do
- Walk every spec "Done when" again on the built app: 360×640, 390×844, 844×390, 768×1024, 1280×800; Sáng + Đêm; Zalo UA.
- Stress: the sample set, a 150-item set, a 120-char title, a mind map with 80 nodes, every embed with a broken line.
- Standalone player.html: all embeds and modes work offline; report size. Shared short link + long link open the set screen.
- Fix what fails (small fixes here; anything big → new phase file + INBOX note).

## Done when
- [x] Checklist in the log with pass/fail per item; all fixed or turned into a phase.
- [x] `npm run verify` passes; deployed.

## Log
- Checked on the built app (Playwright, headless Chromium), Sáng + Đêm, 360×640 · 390×844 · 844×390 · 768×1024 · 1280×800 (+ Zalo UA at 360):
  - PASS no horizontal overflow, no console/page errors: home, sample, 150-item set with 120-char title + formulas, 80-node mind map, broken-embed set (5 sets × 5 sizes × 2 themes).
  - PASS every mode opens from the set screen at 360 and 1280: Luyện tập, Làm bài, Ôn thẻ, Thử thách, Đọc bài (modes without data are hidden); stepping through all 150 questions in practice and test: 0 overflow.
  - PASS broken embeds (geo, plot, bbt, chart, timeline, flow, unknown) show "Hình có lỗi ở dòng N" with the right line; rest of the page renders. 80-node mind map readable on phone.
  - PASS home with 12 saved sets, no overflow; corrupt `#s=`, unknown `#/read|play/id`, fake `#k=` show friendly Vietnamese screens.
  - PASS standalone player.html from file:// with all network blocked: all modes work (0 errors); size 502 KB (~520 KB with a set). Formulas show their source offline (KaTeX comes from CDN by design, P7) — not changed.
  - FIXED set count counted note/mind-map blocks ("22 câu" vs 17 real questions): library.svelte.ts + player-main.ts now exclude notes.
  - NOT TESTED a real short link (`#k=`) end to end (would write to the production cloud); only the not-found path.
