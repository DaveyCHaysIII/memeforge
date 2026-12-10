import { createViewport } from "./render/viewport";

// M0: an empty working surface backed by WebGL2. Panels and tools arrive in M2.
function boot(root: HTMLElement): void {
  root.innerHTML = `
    <div class="shell">
      <main class="viewport" data-testid="viewport"><canvas data-testid="canvas"></canvas></main>
      <footer class="status" data-testid="status"></footer>
    </div>`;

  const canvas = root.querySelector<HTMLCanvasElement>("canvas")!;
  const status = root.querySelector<HTMLElement>(".status")!;

  try {
    const viewport = createViewport(canvas);
    status.textContent = `MemeForge ${__APP_VERSION__} · WebGL2 ready`;
    status.dataset.gl = "ok";
    new ResizeObserver(() => viewport.render()).observe(canvas);
  } catch (err) {
    status.textContent = `MemeForge ${__APP_VERSION__} · ${(err as Error).message}`;
    status.dataset.gl = "error";
  }
}

boot(document.getElementById("app")!);
