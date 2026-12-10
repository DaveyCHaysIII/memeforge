import { Editor } from "./app/editor";
import { installTestHooks } from "./app/test-hooks";

function boot(root: HTMLElement): void {
  root.innerHTML = `
    <div class="shell">
      <main class="viewport" data-testid="viewport">
        <canvas data-testid="canvas"></canvas>
        <div class="hint" data-testid="empty-hint">
          <p class="hint-title">Drop images here</p>
          <p>or press <kbd>Ctrl</kbd>+<kbd>O</kbd> to open files</p>
        </div>
        <div class="drop-overlay" data-testid="drop-overlay"><p>Drop to add as layers</p></div>
      </main>
      <footer class="status" data-testid="status"></footer>
    </div>`;

  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const status = q<HTMLElement>(".status");

  try {
    const editor = new Editor({
      canvas: q<HTMLCanvasElement>("canvas"),
      viewport: q<HTMLElement>(".viewport"),
      status,
      hint: q<HTMLElement>(".hint"),
      dropOverlay: q<HTMLElement>(".drop-overlay"),
    });
    installTestHooks(editor);
    status.dataset.gl = "ok";
  } catch (err) {
    status.textContent = `MemeForge ${__APP_VERSION__} · ${(err as Error).message}`;
    status.dataset.gl = "error";
  }
}

boot(document.getElementById("app")!);
