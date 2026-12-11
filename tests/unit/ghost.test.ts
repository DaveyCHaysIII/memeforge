import { describe, expect, it } from "vitest";
import type { Cutout, Point } from "../../src/model/cutout";
import { EMPTY_DOC, insertLayer, resizeCanvas, type Doc, type ImageLayer } from "../../src/model/document";
import type { RgbaImage } from "../../src/render/pixels";
import { referenceComposite } from "../../src/render/reference";

const square = (x0: number, y0: number, x1: number, y1: number): Point[] => [
  { x: x0, y: y0 },
  { x: x1, y: y0 },
  { x: x1, y: y1 },
  { x: x0, y: y1 },
];

const solid = (w: number, h: number, rgba: [number, number, number, number]): RgbaImage => {
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < data.length; i += 4) data.set(rgba, i);
  return { width: w, height: h, data };
};

const layer = (id: string, cutout?: Cutout): ImageLayer => ({
  kind: "image",
  id,
  name: id,
  imageId: id,
  width: 16,
  height: 16,
  visible: true,
  opacity: 1,
  blendMode: "normal",
  transform: { x: 8, y: 8, scaleX: 1, scaleY: 1, rotation: 0 },
  ...(cutout ? { cutout } : {}),
});

// A red layer cut to its middle (4..12), over a blue background.
const CUT: Cutout = { regions: [{ mode: "add", points: square(4, 4, 12, 12) }], feather: 0, invert: false };
const images = new Map([
  ["bg", solid(16, 16, [0, 0, 255, 255])],
  ["red", solid(16, 16, [255, 0, 0, 255])],
]);
const doc: Doc = insertLayer(insertLayer(resizeCanvas(EMPTY_DOC, 16, 16), layer("bg")), layer("red", CUT));

const rgba = (img: RgbaImage, x: number, y: number) => Array.from(img.data.slice((y * 16 + x) * 4, (y * 16 + x) * 4 + 4));

describe("Scissors ghost (CPU reference)", () => {
  it("without the option, the hidden part stays hidden", () => {
    const out = referenceComposite(doc, images);
    expect(rgba(out, 1, 1)).toEqual([0, 0, 255, 255]);
    expect(rgba(out, 8, 8)).toEqual([255, 0, 0, 255]);
  });

  it("shows the hidden part at the ghost alpha and leaves the kept part alone", () => {
    const out = referenceComposite(doc, images, { ghost: { layerId: "red", alpha: 0.3 } });
    expect(rgba(out, 1, 1)).toEqual([77, 0, 179, 255]);
    expect(rgba(out, 8, 8)).toEqual([255, 0, 0, 255]);
  });

  it("alpha 0 changes nothing and alpha 1 shows the whole layer", () => {
    expect(referenceComposite(doc, images, { ghost: { layerId: "red", alpha: 0 } })).toEqual(referenceComposite(doc, images));
    const full = referenceComposite(doc, images, { ghost: { layerId: "red", alpha: 1 } });
    expect(rgba(full, 1, 1)).toEqual([255, 0, 0, 255]);
  });

  it("applies to inverted cut-outs too (the face is what's hidden)", () => {
    const inv = insertLayer(
      insertLayer(resizeCanvas(EMPTY_DOC, 16, 16), layer("bg")),
      layer("red", { ...CUT, invert: true }),
    );
    const out = referenceComposite(inv, images, { ghost: { layerId: "red", alpha: 0.3 } });
    expect(rgba(out, 8, 8)).toEqual([77, 0, 179, 255]);
    expect(rgba(out, 1, 1)).toEqual([255, 0, 0, 255]);
  });

  it("only affects the named layer", () => {
    expect(referenceComposite(doc, images, { ghost: { layerId: "bg", alpha: 0.3 } })).toEqual(referenceComposite(doc, images));
  });
});
