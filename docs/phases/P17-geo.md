Status: CLAIMED 2026-12-01T10:04Z
Needs: P16
Touches: src/core/embeds/geo*.ts, src/embeds/Geo*.svelte
Model: Sonnet 5.5 · high — precise spec, but geometry/visibility logic is edge-case heavy and must be right
Chain: no
Deploy: no · Screenshots: ≤ 6
Read: docs/spec/embeds.md §1 §2 §4, docs/spec/ref/geo-tetra-section.png

## Do
- Replace the geo stubs: command parser, constructions, solid presets, oblique projection, face-orientation visibility,
  user segment visibility, labels placement, fit, caption, error notes (embeds.md §4).
- Split into small files (parse, construct, solids, visibility, layout, component) — each < 300 lines.
- Tests: every command, each preset's hidden-edge set (tetra: BD hidden; pyramid square base: AD, DC, SD hidden; box ABCD.A'B'C'D' (A front-left): AD, DC, DD' hidden), section polygon dashing, undefined point → issue, 2D/3D mix warning.

## Done when
- [ ] The tetra example renders close to the reference image (same hidden edges, similar proportions) at 360px and 1280px.
- [ ] Screenshots of: tetra section, S.ABCD with SA ⊥ đáy, cube with a diagonal section, cone + sphere, right triangle with
      altitude and right-angle marks, circumcircle — all clean in Sáng and Đêm.
- [ ] `npm run verify` passes.

## Log
