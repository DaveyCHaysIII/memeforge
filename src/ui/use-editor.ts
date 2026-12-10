import { useEffect, useReducer } from "preact/hooks";
import type { Editor } from "../app/editor";

/** Re-renders the component whenever the editor's state changes (batched per frame). */
export function useEditor(editor: Editor): void {
  const [, bump] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    let queued = false;
    return editor.subscribe(() => {
      if (queued) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        bump(0);
      });
    });
  }, [editor]);
}
