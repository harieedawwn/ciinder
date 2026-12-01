Status: DONE
Needs: P16
Touches: src/core/embeds/{plot,expr,bbt,chart,timeline,flow}*.ts, src/embeds/{Plot,Bbt,Chart,Timeline,Flow}*.svelte, src/render/markdown.ts (only the `==mark==` rule)
Model: Sonnet 5.5 · medium — clear specs with tests; the expression parser is small and well known
Chain: no
Deploy: yes ([deploy] when done; first public milestone with P15–P17) · Screenshots: ≤ 6
Read: docs/spec/embeds.md §1 §2 §5–§9. Load skills: dataviz (chart palette), web-ui-multidevice.

## Do
- Replace the five stubs with real parsers + renderers per spec. Safe expression parser (no eval/Function) with the LaTeX
  tolerance list. `==text==` inline highlight → Mark.
- Tests per embed incl. Vietnamese decimals, `|` vs `,` splitting, bbt 2n−1 vs 2n−3 sign cells, asymptote `||`, plot jumps
  at asymptotes, flow cycles.

## Done when
- [x] All examples in embeds.md §5–§9 render at 360px without overflow and at 1280px, Sáng and Đêm (screenshots).
- [x] `y = (2x+1)/(x-1)` breaks at x = 1; `y = \dfrac{1}{x}` (LaTeX) parses; chart combo shows the right axis.
- [x] `npm run verify` passes.

## Log
- Added: expr.ts (safe parser), plot/plotLayout (sampling breaks at asymptotes, Liang-Barsky y clip), bbt (|| protected before splitting), chart/chartLayout, timeline, flow/flowLayout; Figure.svelte = shared frame + fullscreen sheet.
- `==text==` → `<mark class="hl">` in render/tokens.ts (after math extraction) + rich.css.
- Decisions: bbt sign rows accept 2n−3 or 2n−1 cells; flow edges skip dummy nodes (long edges may cross boxes); chart colours s0–s5 from theme tokens.
- Visual check (360 + 1280, Sáng + Đêm): no horizontal overflow, all 9 sample embeds render. Not tried on real phones.
- Old index.test "stub embeds" replaced (plot is no longer a stub).
