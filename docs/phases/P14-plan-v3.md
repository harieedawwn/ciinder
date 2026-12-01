Status: DONE
Needs: -
Touches: docs/**
Model: manager (chat)
Chain: no

## Do
Manager planning for "v3: more kinds, embeds instead of HTML, more study modes, light UI refresh, guide for every AI".

## Log
- Migrated docs: PHASES.md → docs/phases/P00-P13-done.md (archive), PROGRESS.md → docs/HISTORY.md, backlog → docs/spec/backlog.md.
- Specs written: docs/spec/embeds.md (mindmap, geo, plot, bbt, chart, timeline, flow), docs/spec/modes.md (spot, SRS, cards,
  challenge, read, multi-part paste), docs/spec/ui-refresh.md, docs/spec/guide-v2.md (full new AI guide), docs/spec/notes.md.
- Decision: no HTML/SVG/Mermaid from AIs. Declarative `:::` blocks drawn by the app = consistent look, few tokens, lenient errors.
  Mermaid rejected: ~1 MB, own look, AIs still make syntax errors, not offline-friendly in player.html.
- Reference images in docs/spec/ref/ (user's NotebookLM mind maps, textbook tetrahedron section).
