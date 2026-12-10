/**
 * Wires the document, history, renderer and input together. UI panels arrive in M2.
 */
import { History } from "../commands/history";
import { EMPTY_DOC, isEmpty, type Doc } from "../model/document";
import { pickImageFiles } from "../platform/files";
import { Compositor } from "../render/compositor";
import { fitView, ScreenRenderer, type ViewState } from "../render/viewport";
import { ImageStore, MAX_IMPORT_SIDE } from "./images";
import { importFiles, type ImportResult } from "./import";

export interface EditorElements {
  canvas: HTMLCanvasElement;
  viewport: HTMLElement;
  status: HTMLElement;
  hint: HTMLElement;
  dropOverlay: HTMLElement;
}

export class Editor {
  readonly images = new ImageStore();
  readonly history = new History(EMPTY_DOC, 200, (ids) => this.releaseImages(ids));
  private readonly gl: WebGL2RenderingContext;
  private gpu: { compositor: Compositor; screen: ScreenRenderer } | null = null;
  private view: ViewState = { zoom: 1, offsetX: 0, offsetY: 0 };
  private composited: Doc | null = null;
  private frame = 0;
  private message = "";
  private renderError = "";
  private picking = false;

  constructor(private readonly el: EditorElements) {
    const gl = el.canvas.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: false });
    if (!gl) throw new Error("WebGL2 is not available");
    this.gl = gl;
    this.createGpu();

    // The GPU can drop the context (driver update or reset, sleep, GPU switch).
    // Rebuild everything from the image store when it comes back.
    el.canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      this.gpu = null;
      this.composited = null;
      this.renderError = "Graphics reset, restoring…";
      this.updateChrome();
    });
    el.canvas.addEventListener("webglcontextrestored", () => {
      this.renderError = "";
      this.createGpu();
      this.requestRender();
    });

    this.history.subscribe(() => this.requestRender());
    new ResizeObserver(() => this.requestRender()).observe(el.canvas);
    this.bindKeys();
    this.bindDragAndDrop();
    this.requestRender();
  }

  get compositor(): Compositor {
    if (!this.gpu) throw new Error("Graphics are not available right now");
    return this.gpu.compositor;
  }

  private createGpu(): void {
    this.gpu = {
      compositor: new Compositor(this.gl, (id) => this.images.get(id)),
      screen: new ScreenRenderer(this.gl, this.el.canvas),
    };
  }

  private releaseImages(ids: readonly string[]): void {
    for (const id of ids) {
      this.gpu?.compositor.releaseImage(id);
      this.images.release(id);
    }
  }

  get doc(): Doc {
    return this.history.doc;
  }

  get maxImportSide(): number {
    return Math.min(MAX_IMPORT_SIDE, this.gpu?.compositor.maxTextureSize ?? MAX_IMPORT_SIDE);
  }

  async openFiles(): Promise<ImportResult> {
    if (this.picking) return { imported: 0, failed: [] };
    this.picking = true;
    try {
      return await this.import(await pickImageFiles());
    } finally {
      this.picking = false;
    }
  }

  async import(files: readonly File[]): Promise<ImportResult> {
    if (files.length === 0) return { imported: 0, failed: [] };
    this.message = "";
    const result = await importFiles(files, this.history, this.images, this.maxImportSide);
    this.message = result.failed.length ? `Couldn't open: ${result.failed.join(", ")}` : "";
    this.requestRender();
    return result;
  }

  requestRender(): void {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.render();
    });
  }

  /** Renders immediately. Exposed for tests. */
  render(): void {
    const gpu = this.gpu;
    if (!gpu || this.gl.isContextLost()) return;
    const doc = this.doc;
    const { clientWidth, clientHeight } = this.el.canvas;
    this.view = fitView(doc.width, doc.height, clientWidth, clientHeight);
    try {
      if (doc !== this.composited) {
        this.composited = doc;
        gpu.compositor.composite(doc);
      }
      this.renderError = "";
      gpu.screen.draw(gpu.compositor.lastResult, this.view);
    } catch (err) {
      // e.g. not enough GPU memory for a huge canvas. Keep the app usable and say why.
      this.renderError = `Can't display this image: ${(err as Error).message}`;
      gpu.screen.draw(null, this.view);
    }
    this.updateChrome();
  }

  private updateChrome(): void {
    const doc = this.doc;
    const empty = isEmpty(doc);
    this.el.hint.hidden = !empty;
    const parts = empty
      ? ["No image"]
      : [`${doc.width} × ${doc.height}`, `${Math.round(this.view.zoom * 100)}%`, plural(doc.layers.length, "layer")];
    if (this.history.undoLabel) parts.push(`Ctrl+Z: undo ${this.history.undoLabel.toLowerCase()}`);
    if (this.message) parts.push(this.message);
    if (this.renderError) parts.push(this.renderError);
    this.el.status.textContent = parts.join("  ·  ");
    this.el.status.dataset.layers = String(doc.layers.length);
  }

  private bindKeys(): void {
    window.addEventListener("keydown", (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === "o") {
        e.preventDefault();
        if (!e.repeat) void this.openFiles();
      } else if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        this.history.undo();
      } else if (key === "y" || (key === "z" && e.shiftKey)) {
        e.preventDefault();
        this.history.redo();
      }
    });
  }

  private bindDragAndDrop(): void {
    let depth = 0;
    const show = (on: boolean) => this.el.dropOverlay.classList.toggle("visible", on);
    const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes("Files");

    window.addEventListener("dragenter", (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth += 1;
      show(true);
    });
    window.addEventListener("dragover", (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    });
    window.addEventListener("dragleave", (e) => {
      if (!hasFiles(e)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) show(false);
    });
    window.addEventListener("drop", (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      show(false);
      // Non-image files are reported in the status bar by import().
      void this.import(Array.from(e.dataTransfer?.files ?? []));
    });
  }
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}
