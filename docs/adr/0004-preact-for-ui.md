# 4. Preact for the UI panels

Status: accepted

## Context
M2 adds panels with lists, drag-to-reorder, inline rename and live sliders. Hand-written DOM
updates for these get long and easy to get wrong.

## Decision
Use Preact (about 4 KB) with function components and hooks. Components subscribe to the
Editor and re-render on change (batched per microtask). Pixel work stays in `src/render`; the
canvas element is owned by the Editor, not by Preact.

## Consequences
- Panels are short, declarative and easy for agents to extend.
- No virtual-DOM work happens on the canvas itself, so rendering speed is unaffected.
- Rejected: React (much larger for no benefit here), vanilla DOM (too much update code).
