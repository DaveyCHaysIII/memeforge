/**
 * A small API on window for Playwright tests: build documents from raw pixels and
 * read back the composited result. Harmless in production; it only exposes what the
 * UI can already do.
 */
import { addLayerCommand } from "../commands/layer-commands";
import type { Cutout } from "../model/cutout";
import { EMPTY_DOC, resizeCanvas, type ImageLayer } from "../model/document";
import type { Editor } from "./editor";
import { newId } from "./images";

export interface RawImage {
  width: number;
  height: number;
  /** Straight-alpha RGBA, rows top to bottom. */
  data: number[];
}

export type LayerProps = Partial<Pick<ImageLayer, "name" | "opacity" | "blendMode" | "visible" | "transform" | "cutout">>;

export interface LayerInfo {
  name: string;
  visible: boolean;
  opacity: number;
  blendMode: string;
  transform: { x: number; y: number; scaleX: number; scaleY: number; rotation: number };
  width: number;
  height: number;
  cutout?: Cutout;
}

export interface TestHooks {
  newDocument(width: number, height: number): void;
  addRawLayer(image: RawImage, props?: LayerProps): string;
  /**
   * The composited document; with `preview`, the preview document (a drag in progress).
   * Never includes view-only aids such as the Scissors ghost unless `ghost` is passed.
   */
  readPixels(preview?: boolean, ghost?: { layerId: string; alpha: number }): RawImage;
  /** Exactly what the viewport composites: the preview plus view-only aids such as the Scissors ghost. */
  readViewPixels(): RawImage;
  /** The GPU mask for a cut-out on a layer of this size, one byte per pixel. */
  readMask(cutout: Cutout, width: number, height: number): RawImage;
  /** Bottom to top. */
  layerNames(): string[];
  layer(name: string): LayerInfo | undefined;
  selectedName(): string | null;
  view(): { zoom: number; offsetX: number; offsetY: number };
  fileNames(): string[];
  undoDepth(): number;
  render(): void;
}

export function installTestHooks(editor: Editor): void {
  const hooks: TestHooks = {
    newDocument(width, height) {
      editor.history.reset(resizeCanvas(EMPTY_DOC, width, height));
    },
    addRawLayer(image, props = {}) {
      const id = newId("layer");
      const layer: ImageLayer = {
        kind: "image",
        id,
        name: props.name ?? id,
        imageId: editor.images.add({ width: image.width, height: image.height, data: Uint8Array.from(image.data) }),
        width: image.width,
        height: image.height,
        visible: props.visible ?? true,
        opacity: props.opacity ?? 1,
        blendMode: props.blendMode ?? "normal",
        ...(props.cutout ? { cutout: props.cutout } : {}),
        transform: props.transform ?? {
          x: editor.doc.width / 2,
          y: editor.doc.height / 2,
          scaleX: 1,
          scaleY: 1,
          rotation: 0,
        },
      };
      editor.history.execute(addLayerCommand(layer));
      return id;
    },
    readPixels(preview = false, ghost) {
      const img = editor.compositor.readPixels(preview ? editor.displayDoc : editor.doc, ghost ? { ghost } : {});
      return { width: img.width, height: img.height, data: Array.from(img.data) };
    },
    readViewPixels() {
      const img = editor.compositor.readPixels(editor.displayDoc, editor.viewOptions);
      return { width: img.width, height: img.height, data: Array.from(img.data) };
    },
    readMask(cutout, width, height) {
      const m = editor.compositor.readMask(cutout, width, height);
      return { width: m.width, height: m.height, data: Array.from(m.data) };
    },
    layerNames() {
      return editor.doc.layers.map((l) => l.name);
    },
    layer(name) {
      const l = editor.doc.layers.find((x) => x.name === name);
      return l && { ...l, transform: { ...l.transform } };
    },
    selectedName() {
      return editor.selectedLayer?.name ?? null;
    },
    view() {
      return { ...editor.view };
    },
    fileNames() {
      return editor.files.list.map((f) => f.name);
    },
    undoDepth() {
      return editor.history.undoDepth;
    },
    render() {
      editor.render();
    },
  };
  (window as unknown as { __memeforge: TestHooks }).__memeforge = hooks;
}
