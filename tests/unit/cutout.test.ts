import { describe, expect, it } from "vitest";
import {
  addRegion,
  featherReach,
  insertPoint,
  isKept,
  keptBounds,
  movePoint,
  newCutout,
  segmentDistance,
  simplify,
  translateCutout,
  winding,
  type Cutout,
  type Point,
} from "../../src/model/cutout";
import { cropLayerCommand } from "../../src/commands/cutout-commands";
import { EMPTY_DOC, insertLayer, resizeCanvas, type Layer } from "../../src/model/document";
import { apply, layerToDoc } from "../../src/model/transform";
import { maskPlan, MASK_MAX_SIDE } from "../../src/render/mask-plan";
import { referenceMask } from "../../src/render/mask-reference";

const pts = (...xy: number[]): Point[] => {
  const out: Point[] = [];
  for (let i = 0; i < xy.length; i += 2) out.push({ x: xy[i]!, y: xy[i + 1]! });
  return out;
};
const square = (x0: number, y0: number, x1: number, y1: number) => pts(x0, y0, x1, y0, x1, y1, x0, y1);

describe("winding", () => {
  it("is non-zero inside a square, zero outside, either direction", () => {
    const sq = square(0, 0, 10, 10);
    expect(winding(sq, 5, 5)).not.toBe(0);
    expect(winding([...sq].reverse(), 5, 5)).not.toBe(0);
    expect(winding(sq, 15, 5)).toBe(0);
    expect(winding(sq, -1, -1)).toBe(0);
  });

  it("keeps a lasso that loops twice filled (non-zero rule)", () => {
    const loop = [...square(0, 0, 10, 10), ...square(0, 0, 10, 10)];
    expect(Math.abs(winding(loop, 5, 5))).toBe(2);
  });
});

describe("isKept", () => {
  const c: Cutout = {
    regions: [
      { mode: "add", points: square(0, 0, 10, 10) },
      { mode: "subtract", points: square(4, 4, 6, 6) },
      { mode: "add", points: square(20, 0, 30, 10) },
    ],
    feather: 0,
    invert: false,
  };
  it("unions adds and cuts holes, in order", () => {
    expect(isKept(c, 2, 2)).toBe(true);
    expect(isKept(c, 5, 5)).toBe(false);
    expect(isKept(c, 25, 5)).toBe(true);
    expect(isKept(c, 15, 5)).toBe(false);
  });
  it("invert keeps the outside", () => {
    expect(isKept({ ...c, invert: true }, 15, 5)).toBe(true);
    expect(isKept({ ...c, invert: true }, 2, 2)).toBe(false);
  });
  it("ignores regions with fewer than three points", () => {
    expect(isKept({ ...c, regions: [{ mode: "add", points: pts(0, 0, 10, 10) }] }, 5, 5)).toBe(false);
  });
});

describe("editing", () => {
  const c = newCutout(square(0, 0, 10, 10));
  it("moves and inserts points without touching the original", () => {
    const moved = movePoint(c, 0, 2, { x: 20, y: 20 });
    expect(moved.regions[0]!.points[2]).toEqual({ x: 20, y: 20 });
    expect(c.regions[0]!.points[2]).toEqual({ x: 10, y: 10 });
    const ins = insertPoint(c, 0, 1, { x: 5, y: -3 });
    expect(ins.regions[0]!.points.map((q) => q.x)).toEqual([0, 5, 10, 10, 0]);
  });
  it("addRegion appends, and subtracting from nothing starts from the full layer", () => {
    expect(addRegion(c, { mode: "add", points: square(1, 1, 2, 2) }, { width: 10, height: 10 }).regions).toHaveLength(2);
    const hole = addRegion(undefined, { mode: "subtract", points: square(4, 4, 6, 6) }, { width: 10, height: 10 });
    expect(isKept(hole, 1, 1)).toBe(true);
    expect(isKept(hole, 5, 5)).toBe(false);
  });
  it("translate shifts every point", () => {
    expect(translateCutout(c, -2, 3).regions[0]!.points[0]).toEqual({ x: -2, y: 3 });
  });
});

describe("keptBounds", () => {
  it("covers the add regions plus the feather, clipped to the layer", () => {
    const c = newCutout(pts(10.5, 20.2, 40.7, 20, 30, 50.1));
    expect(keptBounds(c, 100, 100)).toEqual({ x: 10, y: 20, width: 31, height: 31 });
    const f = { ...c, feather: 4 };
    expect(featherReach(4)).toBe(6);
    expect(keptBounds(f, 100, 100)).toEqual({ x: 4, y: 14, width: 43, height: 43 });
    expect(keptBounds(newCutout(square(-10, -10, 200, 5)), 100, 100)).toEqual({ x: 0, y: 0, width: 100, height: 5 });
  });
  it("is null when inverted or nothing is kept", () => {
    expect(keptBounds({ ...newCutout(square(0, 0, 5, 5)), invert: true }, 10, 10)).toBeNull();
    expect(keptBounds(newCutout(square(50, 50, 60, 60)), 10, 10)).toBeNull();
  });
});

describe("geometry helpers", () => {
  it("segmentDistance", () => {
    const r = segmentDistance({ x: 0, y: 0 }, { x: 10, y: 0 }, 5, 3);
    expect(r.d2).toBe(9);
    expect(r.t).toBe(0.5);
    expect(segmentDistance({ x: 0, y: 0 }, { x: 10, y: 0 }, -4, 3).d2).toBe(25);
  });
  it("simplify drops points on a straight line and keeps corners", () => {
    const line = pts(0, 0, 1, 0.1, 2, -0.1, 3, 0, 10, 0, 10, 5, 10, 10);
    expect(simplify(line, 0.5)).toEqual(pts(0, 0, 10, 0, 10, 10));
  });
});

describe("maskPlan", () => {
  it("draws at layer size up to the cap", () => {
    expect(maskPlan(300, 200, 0)).toMatchObject({ width: 300, height: 200, scaleX: 1, blur: null });
    const big = maskPlan(8000, 4000, 0);
    expect(big.width).toBe(MASK_MAX_SIDE);
    expect(big.height).toBe(1024);
  });
  it("blurs at full size for small feathers and scales down for big ones", () => {
    expect(maskPlan(100, 100, 4).blur).toMatchObject({ width: 100, sigma: 2, radius: 6 });
    const b = maskPlan(1000, 1000, 80).blur!;
    expect(b.width).toBe(100);
    expect(b.sigma).toBeCloseTo(4);
    expect(b.radius).toBe(12);
  });
});

describe("referenceMask", () => {
  it("is 255 inside, 0 outside, and partial on an edge that cuts pixels in half", () => {
    const m = referenceMask(newCutout(square(2, 2, 6.5, 8)), 10, 10);
    const at = (x: number, y: number) => m.data[y * m.width + x]!;
    expect(at(4, 4)).toBe(255);
    expect(at(8, 4)).toBe(0);
    expect(at(6, 4)).toBe(128); // half of the 4 samples
  });

  it("feathering softens the edge symmetrically and keeps the interior solid", () => {
    const m = referenceMask({ ...newCutout(square(0, 0, 50, 100)), feather: 6 }, 100, 100);
    const row = 50;
    const at = (x: number) => m.data[row * m.width + x]!;
    expect(at(10)).toBe(255);
    expect(at(90)).toBe(0);
    expect(Math.abs(at(49) + at(50) - 255)).toBeLessThanOrEqual(2);
    expect(at(46)).toBeGreaterThan(at(48));
    expect(at(48)).toBeGreaterThan(at(52));
  });

  it("a large feather is computed at reduced size", () => {
    const m = referenceMask({ ...newCutout(square(0, 0, 200, 400)), feather: 80 }, 400, 400);
    expect(m.width).toBe(40);
    expect(m.data[20 * 40 + 2]).toBeGreaterThan(200);
    expect(m.data[20 * 40 + 37]).toBeLessThan(55);
  });
});

describe("cropLayerCommand", () => {
  const layer: Layer = {
    kind: "image",
    id: "a",
    name: "a",
    imageId: "img",
    width: 100,
    height: 60,
    visible: true,
    opacity: 1,
    blendMode: "normal",
    transform: { x: 300, y: 200, scaleX: 1.5, scaleY: -0.8, rotation: 0.7 },
    cutout: newCutout(square(20, 10, 70, 50)),
  };
  const doc = insertLayer(resizeCanvas(EMPTY_DOC, 600, 400), layer);
  const rect = { x: 20, y: 10, width: 50, height: 40 };

  it("trims the layer without moving anything on the canvas, and undoes", () => {
    const cmd = cropLayerCommand("a", "img2", rect);
    expect(cmd.introduces).toEqual(["img2"]);
    const after = cmd.apply(doc);
    const cropped = after.layers[0]!;
    expect(cropped).toMatchObject({ imageId: "img2", width: 50, height: 40 });
    expect(cropped.cutout!.regions[0]!.points[0]).toEqual({ x: 0, y: 0 });
    // A point of the image lands on the same canvas spot before and after.
    const before = apply(layerToDoc(layer.transform, 100, 60), 33, 27);
    const now = apply(layerToDoc(cropped.transform, 50, 40), 33 - 20, 27 - 10);
    expect(now[0]).toBeCloseTo(before[0], 9);
    expect(now[1]).toBeCloseTo(before[1], 9);
    expect(cmd.revert(after).layers[0]).toBe(layer);
  });
});
