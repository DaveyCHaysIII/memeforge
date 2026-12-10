import { useEffect, useRef, useState } from "preact/hooks";
import { attachCanvasInput, type CanvasInput } from "../app/canvas-input";
import type { Editor } from "../app/editor";
import { isEmpty } from "../model/document";
import { docToScreen } from "../render/view";
import { handleLocal, SCALE_HANDLES, type ScaleHandle } from "../tools/transform-math";
import { apply, layerToDoc } from "../model/transform";

const CURSORS: Record<ScaleHandle, string> = {
  nw: "nwse-resize",
  se: "nwse-resize",
  ne: "nesw-resize",
  sw: "nesw-resize",
  n: "ns-resize",
  s: "ns-resize",
  e: "ew-resize",
  w: "ew-resize",
};

/** How far (CSS px) the rotate handle sits outside the layer's top edge. */
const ROTATE_OFFSET = 28;

export function CanvasView({ editor, onInput }: { editor: Editor; onInput: (input: CanvasInput) => void }) {
  const area = useRef<HTMLElement>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const el = area.current!;
    el.prepend(editor.canvas);
    const input = attachCanvasInput(editor, el, setDragging);
    onInput(input);
    editor.requestRender();
    return () => input.dispose();
  }, [editor]);

  return (
    <main class={`viewport tool-${editor.tool}`} ref={area} data-testid="viewport">
      {editor.tool === "move" && <TransformOverlay editor={editor} />}
      {isEmpty(editor.doc) && (
        <div class="hint" data-testid="empty-hint">
          <p class="hint-title">Drop images here</p>
          <p>
            or press <kbd>Ctrl</kbd>+<kbd>O</kbd> to open files
          </p>
        </div>
      )}
      <div class={`drop-overlay${dragging ? " visible" : ""}`} data-testid="drop-overlay">
        <p>Drop to add as layers</p>
      </div>
    </main>
  );
}

function TransformOverlay({ editor }: { editor: Editor }) {
  const layer = editor.selectedLayer;
  if (!layer) return null;
  const view = editor.view;
  const m = layerToDoc(layer.transform, layer.width, layer.height);
  const toScreen = (lx: number, ly: number) => docToScreen(view, ...apply(m, lx, ly));

  const corners = [toScreen(0, 0), toScreen(layer.width, 0), toScreen(layer.width, layer.height), toScreen(0, layer.height)];
  const center = toScreen(layer.width / 2, layer.height / 2);
  const top = toScreen(layer.width / 2, 0);
  let nx = top[0] - center[0];
  let ny = top[1] - center[1];
  const len = Math.hypot(nx, ny);
  if (len < 1e-6) [nx, ny] = [0, -1];
  else [nx, ny] = [nx / len, ny / len];
  const rot = [top[0] + nx * ROTATE_OFFSET, top[1] + ny * ROTATE_OFFSET];

  return (
    <svg class="overlay" data-testid="transform-overlay">
      <polygon class="outline" points={corners.map((p) => p.join(",")).join(" ")} />
      <line class="outline" x1={top[0]} y1={top[1]} x2={rot[0]} y2={rot[1]} />
      {SCALE_HANDLES.map((h) => {
        const [x, y] = toScreen(...handleLocal(h, layer.width, layer.height));
        return (
          <rect
            key={h}
            class="handle"
            data-handle={h}
            data-testid={`handle-${h}`}
            x={x - 5}
            y={y - 5}
            width="10"
            height="10"
            style={{ cursor: CURSORS[h] }}
          />
        );
      })}
      <circle class="handle rotate" data-handle="rotate" data-testid="handle-rotate" cx={rot[0]} cy={rot[1]} r="6" />
    </svg>
  );
}
