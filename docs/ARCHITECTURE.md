# Architecture

```
src/
  model/      Pure TS document: Document → Layer[] (ImageLayer | TextLayer | PaintLayer)
              Layer = { transform, opacity, blendMode, visible, cutout?, mask?, adjustments, filters }
  commands/   Every change is a Command { do, undo }. The history stack lives here.
  render/     WebGL2 compositor. One textured quad per layer; one fragment shader applies
              mask × opacity × adjustments × blend mode. Viewport and export share it.
  tools/      Move, Scissors, Brush, Eraser, Text, Crop, Eyedropper. Pointer events in,
              commands out.
  ui/         Top tool bar, Files panel (left), Layers + properties (right), status bar.
  platform/   File, dialog and clipboard access behind an interface; Tauri and browser
              implementations.
src-tauri/    Rust: OS integration only.
scripts/      Repo tooling (QA gates).
tests/unit    Vitest: model, commands, pixel math (CPU reference implementations).
tests/e2e     Playwright against the browser build, including golden images.
```

## Data flow

```
pointer/keyboard ─▶ tool ─▶ command ─▶ history.apply() ─▶ new Document ─▶ renderer
                                         │                                  ▲
                                         └── undo/redo ─────────────────────┘
```

- The document is immutable. A command returns a new document; unchanged layers keep their
  identity, so the renderer only re-uploads textures for layers that changed.
- Pixel data (decoded images, masks, paint) lives in a `PixelStore` keyed by id, outside the
  document, so the document stays small and cheap to copy. Commands that change pixels store
  only the changed region for undo.
- Scissor cut-outs are stored as polygons in layer coordinates and turned into a mask texture
  only when they change.

## Rendering

- Each layer is drawn into an accumulation framebuffer (ping-pong between two) using a shader
  that samples the layer texture and its mask, applies color adjustments, then blends with the
  layer below. Blend modes are done in the shader, not with GL blend state, so they are exact.
- Export renders the same document at full resolution into an offscreen framebuffer and reads
  the pixels back.
- Text layers are rasterized with Canvas 2D into a texture when their text or style changes.

## Decisions

See `docs/adr/`.
