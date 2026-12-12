import { TOOLS, type Editor } from "../app/editor";
import { MAX_FEATHER } from "../model/cutout";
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
        {editor.tool === "scissors" && <ScissorsOptions editor={editor} />}
      </div>
    </header>
  );
}

function ScissorsOptions({ editor }: { editor: Editor }) {
  const layer = editor.selectedLayer;
  const cutout = layer?.cutout;
  return (
    <>
      <label class="opt-field" title="Soft edge width, in layer pixels">
        <span>Feather</span>
        <input
          type="range"
          min="0"
          max={MAX_FEATHER}
          step="1"
          value={cutout?.feather ?? 0}
          disabled={!cutout}
          data-testid="feather-slider"
          onPointerDown={() => editor.breakCoalescing()}
          onInput={(e) => editor.setFeather(Number(e.currentTarget.value), false)}
          onChange={(e) => editor.setFeather(Number(e.currentTarget.value), true)}
        />
        <output data-testid="feather-value">{cutout?.feather ?? 0}px</output>
      </label>
      <label class="opt-field" title="Keep the outside of the shape instead">
        <input
          type="checkbox"
          checked={cutout?.invert ?? false}
          disabled={!cutout}
          data-testid="invert-cutout"
          onChange={(e) => editor.setCutoutInverted(e.currentTarget.checked)}
        />
        <span>Invert</span>
      </label>
      <button class="opt text" disabled={!cutout} data-testid="crop-cutout" title="Trim the layer to the cut-out" onClick={() => void editor.cropToCutout()}>
        Crop to cut-out
      </button>
      <button class="opt text" disabled={!cutout} data-testid="remove-cutout" title="Show the whole image again" onClick={() => editor.removeCutout()}>
        Remove cut-out
      </button>
    </>
  );
}
