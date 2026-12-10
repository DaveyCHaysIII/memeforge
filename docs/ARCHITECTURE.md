# Architecture

```
src/
  model/      Pure TS document: Document → Layer[] (ImageLayer | TextLayer | PaintLayer)
              Layer = { transform, opacity, blendMode, visible } (+ cutout, mask, adjustments, filters later)
  commands/   Every change is a Command { do, undo }. The history stack lives here.
  render/     WebGL2 compositor: one full-canvas pass per layer; one fragment shader applies
              transform, opacity and blend mode (mask and adjustments later). Viewport and
              export share it. reference.ts is the CPU version used by tests.
  tools/      Move, Scissors, Brush, Eraser, Text, Crop, Eyedropper. Pointer events in,
              commands out.
  ui/         Preact components: top tool bar, Files panel (left), Layers + properties
              (right), canvas with the transform overlay, status bar. They read Editor
              state and call Editor methods; they never touch pixels.
  app/        Editor (state + actions: history, files, selection, tool, view, preview),
              canvas-input (wheel zoom, pan, routing drags to tools, drops), shortcuts.
  platform/   File, dialog and clipboard access. Browser APIs where they work in WebView2;
              Tauri calls added only when needed.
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
  identity. The editor recomposites only when the document object changes, and image
  textures are uploaded once per image.
- Pixel data (decoded images, later masks and paint) lives in an `ImageStore`
  (`src/app/images.ts`) keyed by id, outside the document, so the document stays small and
  cheap to copy. Commands that change pixels will store only the changed region for undo.
- Selection, the active tool and the view (zoom/pan) are editor state, not document state,
  so they are not undoable.
- Continuous edits (a drag, a slider) show a **preview** document while in progress and
  commit one command at the end. Runs of small edits (arrow-key nudges) are merged into one
  undo step with `History.execute(cmd, coalesceKey)`.
- Files in the Files panel keep their pixels for the whole session, so they can be placed
  again after their layers are deleted.
- Scissor cut-outs are stored as polygons in layer coordinates and turned into a mask texture
  only when they change.

## Rendering

- `Compositor` (`src/render/compositor.ts`) draws each visible layer into an accumulation
  target, ping-ponging between two (half-float where supported). One full-canvas pass per
  layer: the fragment shader maps the canvas pixel into layer space with the inverse
  transform, samples the layer (bilinear, with a one-pixel anti-aliased edge), applies
  opacity, then blends with the layer below. Blend modes are done in the shader
  (`src/render/blend.ts`), not with GL blend state, so they are exact.
- Colours are premultiplied from upload to readback.
- `src/render/reference.ts` is a CPU implementation of the same math. Playwright tests
  render fixture documents on the GPU and compare them with it.
- `ScreenRenderer` (`src/render/viewport.ts`) draws the result to the window over a
  checkerboard, inside the neutral surround.
- Export renders the same document at full resolution into an offscreen framebuffer and reads
  the pixels back.
- Text layers are rasterized with Canvas 2D into a texture when their text or style changes.

## Decisions

See `docs/adr/`.
