import { describe, expect, it } from "vitest";
import { blendChannel, compositePixel } from "../../src/render/blend";
import { BLEND_MODES, EMPTY_DOC, insertLayer, resizeCanvas, type ImageLayer } from "../../src/model/document";
import { referenceComposite } from "../../src/render/reference";
import { premultiply, type RgbaImage } from "../../src/render/pixels";

const near = (a: readonly number[], b: readonly number[]) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i]!, 6));

describe("blendChannel", () => {
  it.each([
    ["normal", 0.2, 0.7, 0.7],
    ["multiply", 0.5, 0.5, 0.25],
    ["screen", 0.5, 0.5, 0.75],
    ["overlay", 0.25, 0.5, 0.25],
    ["overlay", 0.5, 0.5, 0.5],
    ["overlay", 0.75, 0.5, 0.75],
  ] as const)("%s(Cb=%f, Cs=%f) = %f", (mode, cb, cs, want) => {
    expect(blendChannel(mode, cb, cs)).toBeCloseTo(want, 9);
  });
});

describe("compositePixel", () => {
  it("normal over transparent returns the source", () => {
    near(compositePixel("normal", [0, 0, 0, 0], [0.3, 0.2, 0.1, 0.5]), [0.3, 0.2, 0.1, 0.5]);
  });

  it("opaque normal replaces the destination", () => {
    near(compositePixel("normal", [1, 1, 1, 1], [0, 0, 1, 1]), [0, 0, 1, 1]);
  });

  it("half-transparent normal mixes", () => {
    near(compositePixel("normal", [1, 0, 0, 1], [0, 0, 0.5, 0.5]), [0.5, 0, 0.5, 1]);
  });

  it("every mode is source-over when the destination is transparent", () => {
    for (const mode of BLEND_MODES) near(compositePixel(mode, [0, 0, 0, 0], [0.2, 0.4, 0.1, 0.4]), [0.2, 0.4, 0.1, 0.4]);
  });

  it("multiply of opaque colours multiplies them", () => {
    const r = compositePixel("multiply", [0.5, 1, 1, 1], [0.5, 0.5, 0, 1]);
    near(r, [0.25, 0.5, 0, 1]);
  });
});

function solid(w: number, h: number, rgba: [number, number, number, number]): RgbaImage {
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < data.length; i += 4) data.set(rgba, i);
  return { width: w, height: h, data };
}

function layer(id: string, w: number, h: number, x: number, y: number, extra: Partial<ImageLayer> = {}): ImageLayer {
  return {
    kind: "image",
    id,
    name: id,
    imageId: id,
    width: w,
    height: h,
    visible: true,
    opacity: 1,
    blendMode: "normal",
    transform: { x, y, scaleX: 1, scaleY: 1, rotation: 0 },
    ...extra,
  };
}

const px = (img: RgbaImage, x: number, y: number) => Array.from(img.data.slice((y * img.width + x) * 4, (y * img.width + x) * 4 + 4));

describe("referenceComposite", () => {
  it("places an integer-aligned layer exactly, with transparent surroundings", () => {
    const doc = insertLayer(resizeCanvas(EMPTY_DOC, 4, 4), layer("a", 2, 2, 2, 2));
    const out = referenceComposite(doc, new Map([["a", solid(2, 2, [255, 0, 0, 255])]]));
    expect(px(out, 1, 1)).toEqual([255, 0, 0, 255]);
    expect(px(out, 2, 2)).toEqual([255, 0, 0, 255]);
    expect(px(out, 0, 0)).toEqual([0, 0, 0, 0]);
    expect(px(out, 3, 3)).toEqual([0, 0, 0, 0]);
  });

  it("applies opacity and skips hidden layers", () => {
    let doc = resizeCanvas(EMPTY_DOC, 2, 2);
    doc = insertLayer(doc, layer("a", 2, 2, 1, 1, { opacity: 0.5 }));
    doc = insertLayer(doc, layer("b", 2, 2, 1, 1, { visible: false }));
    const out = referenceComposite(
      doc,
      new Map([
        ["a", solid(2, 2, [0, 0, 255, 255])],
        ["b", solid(2, 2, [255, 255, 255, 255])],
      ]),
    );
    expect(px(out, 0, 0)).toEqual([0, 0, 255, 128]);
  });

  it("multiplies with the layer below", () => {
    let doc = resizeCanvas(EMPTY_DOC, 1, 1);
    doc = insertLayer(doc, layer("a", 1, 1, 0.5, 0.5));
    doc = insertLayer(doc, layer("b", 1, 1, 0.5, 0.5, { blendMode: "multiply" }));
    const out = referenceComposite(
      doc,
      new Map([
        ["a", solid(1, 1, [255, 128, 0, 255])],
        ["b", solid(1, 1, [128, 255, 255, 255])],
      ]),
    );
    expect(px(out, 0, 0)).toEqual([128, 128, 0, 255]);
  });
});

describe("premultiply", () => {
  it("scales colour by alpha", () => {
    expect(Array.from(premultiply(solid(1, 1, [200, 100, 50, 128])).data)).toEqual([100, 50, 25, 128]);
  });
});

describe("referenceComposite edges", () => {
  it("a layer scaled up 8x covers whole pixels with no see-through fringe", () => {
    const doc = insertLayer(resizeCanvas(EMPTY_DOC, 16, 16), {
      ...layer("a", 2, 2, 8, 8),
      transform: { x: 8, y: 8, scaleX: 8, scaleY: 8, rotation: 0 },
    });
    const out = referenceComposite(doc, new Map([["a", solid(2, 2, [255, 255, 255, 255])]]));
    expect(px(out, 0, 0)).toEqual([255, 255, 255, 255]);
    expect(px(out, 15, 8)).toEqual([255, 255, 255, 255]);
  });

  it("a half-pixel offset edge is half covered", () => {
    const doc = insertLayer(resizeCanvas(EMPTY_DOC, 4, 1), layer("a", 2, 1, 2, 0.5));
    const shifted = { ...doc, layers: [{ ...doc.layers[0]!, transform: { ...doc.layers[0]!.transform, x: 2.5 } }] };
    const out = referenceComposite(shifted, new Map([["a", solid(2, 1, [0, 0, 0, 255])]]));
    expect(px(out, 1, 0)[3]).toBe(128);
    expect(px(out, 2, 0)[3]).toBe(255);
  });
});
