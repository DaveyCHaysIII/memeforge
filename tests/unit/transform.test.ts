import { describe, expect, it } from "vitest";
import { apply, centeredTransform, invert, layerBounds, layerToDoc } from "../../src/model/transform";

const close = (a: [number, number], b: [number, number]) => {
  expect(a[0]).toBeCloseTo(b[0], 9);
  expect(a[1]).toBeCloseTo(b[1], 9);
};

describe("layerToDoc", () => {
  it("centres an unscaled layer on (x, y)", () => {
    const m = layerToDoc({ x: 50, y: 40, scaleX: 1, scaleY: 1, rotation: 0 }, 20, 10);
    close(apply(m, 0, 0), [40, 35]);
    close(apply(m, 20, 10), [60, 45]);
  });

  it("scales about the centre", () => {
    const m = layerToDoc({ x: 0, y: 0, scaleX: 2, scaleY: 3, rotation: 0 }, 10, 10);
    close(apply(m, 0, 0), [-10, -15]);
    close(apply(m, 10, 10), [10, 15]);
  });

  it("rotates clockwise (y down) about the centre", () => {
    const m = layerToDoc({ x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: Math.PI / 2 }, 10, 10);
    // The top-right corner (5, -5 from centre) goes to bottom-right (5, 5).
    close(apply(m, 10, 0), [5, 5]);
  });

  it("inverts exactly", () => {
    const m = layerToDoc({ x: 12, y: -7, scaleX: 1.5, scaleY: 0.5, rotation: 0.7 }, 33, 21);
    const inv = invert(m);
    close(apply(inv, ...apply(m, 3, 17)), [3, 17]);
  });

  it("refuses a zero scale", () => {
    expect(() => invert(layerToDoc({ x: 0, y: 0, scaleX: 0, scaleY: 1, rotation: 0 }, 1, 1))).toThrow();
  });
});

describe("layerBounds", () => {
  it("covers a rotated layer", () => {
    const b = layerBounds({ ...centeredTransform(100, 100), rotation: Math.PI / 4 }, 10, 10);
    const r = Math.SQRT2 * 5;
    expect(b.minX).toBeCloseTo(50 - r);
    expect(b.maxY).toBeCloseTo(50 + r);
  });
});
