Status: CLAIMED 2026-12-01T13:11Z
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
- [ ] Checklist in the log with pass/fail per item; all fixed or turned into a phase.
- [ ] `npm run verify` passes; deployed.

## Log
