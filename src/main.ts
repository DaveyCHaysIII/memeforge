import { h, render } from "preact";
import { Editor } from "./app/editor";
import { installTestHooks } from "./app/test-hooks";
import { App } from "./ui/App";

function boot(root: HTMLElement): void {
  let editor: Editor;
  try {
    editor = new Editor();
  } catch (err) {
    root.innerHTML = `<footer class="status" data-testid="status" data-gl="error"></footer>`;
    root.querySelector(".status")!.textContent = `MemeForge ${__APP_VERSION__} · ${(err as Error).message}`;
    return;
  }
  installTestHooks(editor);
  render(h(App, { editor }), root);
}

boot(document.getElementById("app")!);
