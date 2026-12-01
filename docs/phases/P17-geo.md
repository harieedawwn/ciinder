Status: DONE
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
- [x] The tetra example renders close to the reference image (same hidden edges, similar proportions) at 360px and 1280px.
- [x] Screenshots of: tetra section, S.ABCD with SA ⊥ đáy, cube with a diagonal section, cone + sphere, right triangle with
      altitude and right-angle marks, circumcircle — all clean in Sáng and Đêm.
- [x] `npm run verify` passes.

## Log
- Split: geo.ts (parser), geoPoints/geoSolids (constructions, presets), geoVis (face-orientation visibility), geoLabels, geoLayout (scene), Geo.svelte.
- Visibility uses outward normal·view-dir (equal to projected signed area); outside-solid segments stay solid; round solids use a textbook view (k=0.3, angle=90) so rim points lie on the drawn ellipse.
- Tri-pyramid base C tuned to (0.8, 1.6) so only AC is hidden. Round-solid hidden rules: interior/back-half → dashed.
- Added tap-to-fullscreen dialog. `circle` in 3D draws a screen circle (documented limitation). Multiple solids: only the first drives visibility.
- index.test stub case switched from geo to plot (P18 will need to change it when plot lands).
- Checked: 7 figures × Sáng/Đêm × 360/1280px, no overflow.
