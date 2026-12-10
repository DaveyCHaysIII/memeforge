import { TOOLS, type Editor } from "../app/editor";
import { Icon } from "./icons";

export function Toolbar({ editor }: { editor: Editor }) {
  const layer = editor.selectedLayer;
  return (
    <header class="toolbar" data-testid="toolbar">
      <div class="brand">MemeForge</div>
      <div class="tools" role="toolbar" aria-label="Tools">
        {TOOLS.map((t) => (
          <button
            key={t.id}
            class={`tool${editor.tool === t.id ? " active" : ""}`}
            data-testid={`tool-${t.id}`}
            aria-pressed={editor.tool === t.id}
            aria-disabled={t.comingIn ? "true" : undefined}
            title={t.comingIn ? `${t.label} (${t.key}) · coming in ${t.comingIn}` : `${t.label} (${t.key})`}
            onClick={() => editor.setTool(t.id)}
          >
            <Icon name={t.id} />
            <span class="tool-label">{t.label}</span>
          </button>
        ))}
      </div>
      <div class="tool-options" data-testid="tool-options">
        {editor.tool === "move" && (
          <>
            <span class="muted">{layer ? layer.name : "Click a layer to select it"}</span>
            <button class="opt" disabled={!layer} title="Flip horizontally" data-testid="flip-h" onClick={() => editor.flipSelected("x")}>
              <Icon name="flipH" />
            </button>
            <button class="opt" disabled={!layer} title="Flip vertically" data-testid="flip-v" onClick={() => editor.flipSelected("y")}>
              <Icon name="flipV" />
            </button>
            <button class="opt" disabled={!layer} title="Reset size and rotation" data-testid="reset-transform" onClick={() => editor.resetTransform()}>
              <Icon name="reset" />
            </button>
          </>
        )}
      </div>
    </header>
  );
}
