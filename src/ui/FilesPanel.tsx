import { useState } from "preact/hooks";
import { FILE_DRAG_TYPE } from "../app/canvas-input";
import type { Editor } from "../app/editor";
import { Icon } from "./icons";

export function FilesPanel({ editor }: { editor: Editor }) {
  const [dropping, setDropping] = useState(false);
  const files = editor.files.list;
  const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes("Files");

  return (
    <aside
      class={`panel files${dropping ? " dropping" : ""}`}
      data-testid="files-panel"
      onDragOver={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        setDropping(true);
      }}
      onDragLeave={(e) => {
        // dragleave also fires when moving onto a child; only clear when leaving the panel.
        const to = e.relatedTarget as Node | null;
        if (!to || !e.currentTarget.contains(to)) setDropping(false);
      }}
      onDrop={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        e.stopPropagation();
        setDropping(false);
        void editor.import(Array.from(e.dataTransfer?.files ?? []));
      }}
    >
      <div class="panel-head">
        <h2>Files</h2>
        <button class="icon-btn" title="Open images (Ctrl+O)" data-testid="import-button" onClick={() => void editor.openFiles()}>
          <Icon name="plus" />
        </button>
      </div>
      {files.length === 0 ? (
        <p class="panel-empty">Images you open, drop or paste appear here.</p>
      ) : (
        <ul class="file-list">
          {files.map((f) => (
            <li
              key={f.id}
              class="file"
              data-testid="file-item"
              draggable
              title={`${f.name} · ${f.width}×${f.height}\nDouble-click or drag onto the canvas to add as a layer`}
              onDblClick={() => editor.placeFile(f.id)}
              onDragStart={(e) => {
                e.dataTransfer?.setData(FILE_DRAG_TYPE, f.id);
                if (e.dataTransfer) e.dataTransfer.effectAllowed = "copy";
              }}
            >
              <div class="thumb">{f.thumbUrl ? <img src={f.thumbUrl} alt="" draggable={false} /> : null}</div>
              <div class="file-meta">
                <span class="file-name">{f.name}</span>
                <span class="muted">
                  {f.width}×{f.height}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
