Status: CLAIMED 10:28Z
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
- [ ] All examples in embeds.md §5–§9 render at 360px without overflow and at 1280px, Sáng and Đêm (screenshots).
- [ ] `y = (2x+1)/(x-1)` breaks at x = 1; `y = \dfrac{1}{x}` (LaTeX) parses; chart combo shows the right axis.
- [ ] `npm run verify` passes.

## Log
