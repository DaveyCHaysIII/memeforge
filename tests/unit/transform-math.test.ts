import { describe, expect, it } from "vitest";
import { EMPTY_DOC, insertLayer, type ImageLayer } from "../../src/model/document";
import { apply, layerToDoc, type Transform } from "../../src/model/transform";
import {
  flip,
  hitTestLayers,
  layerCorners,
  normalizeAngle,
  rotateFromPointer,
  scaleFromHandle,
} from "../../src/tools/transform-math";

const T = (x: number, y: number, sx = 1, sy = 1, r = 0): Transform => ({ x, y, scaleX: sx, scaleY: sy, rotation: r });

function layer(id: string, t: Transform, w = 100, h = 50, visible = true): ImageLayer {
  return { kind: "image", id, name: id, imageId: id, width: w, height: h, visible, opacity: 1, blendMode: "normal", transform: t };
}

const near = (a: readonly number[], b: readonly number[], d = 6) => a.forEach((v, i) => expect(v).toBeCloseTo(b[i]!, d));

describe("hitTestLayers", () => {
  const doc = [layer("bottom", T(100, 100), 200, 200), layer("top", T(100, 100, 1, 1, Math.PI / 4), 40, 40), layer("hidden", T(10, 10), 20, 20, false)].reduce(
    (d, l) => insertLayer(d, l),
    EMPTY_DOC,
  );

  it("returns the topmost layer under the point", () => {
    expect(hitTestLayers(doc, 100, 100)).toBe("top");
    expect(hitTestLayers(doc, 20, 180)).toBe("bottom");
  });

  it("uses the rotated rectangle, not its bounding box", () => {
    // Inside the bounding box of the rotated square but outside the square itself.
    expect(hitTestLayers(doc, 100 + 19, 100 + 19)).toBe("bottom");
  });

  it("skips hidden layers and misses empty space", () => {
    expect(hitTestLayers(doc, 10, 10)).toBe("bottom");
    expect(hitTestLayers(doc, 500, 500)).toBeUndefined();
  });
});

describe("scaleFromHandle", () => {
  const w = 100;
  const h = 50;
  const start = T(200, 100, 1, 1, 0.4);
  const corner = (t: Transform, lx: number, ly: number) => apply(layerToDoc(t, w, h), lx, ly);

  it("keeps the opposite corner fixed", () => {
    const anchor = corner(start, 0, 0);
    const out = scaleFromHandle(start, w, h, "se", corner(start, 150, 100), false);
    near(corner(out, 0, 0), anchor);
    expect(out.scaleX).toBeCloseTo(1.5);
    expect(out.scaleY).toBeCloseTo(2);
    expect(out.rotation).toBe(start.rotation);
  });

  it("an edge handle only scales its axis", () => {
    const out = scaleFromHandle(start, w, h, "e", corner(start, 200, 999), false);
    expect(out.scaleX).toBeCloseTo(2);
    expect(out.scaleY).toBeCloseTo(1);
    near(corner(out, 0, 25), corner(start, 0, 25));
  });

  it("keepAspect scales both axes equally", () => {
    const out = scaleFromHandle(start, w, h, "se", corner(start, 300, 60), true);
    expect(out.scaleX).toBeCloseTo(out.scaleY);
    const edge = scaleFromHandle(start, w, h, "n", corner(start, 50, -50), true);
    expect(edge.scaleX).toBeCloseTo(2);
    expect(edge.scaleY).toBeCloseTo(2);
  });

  it("dragging past the anchor flips the layer", () => {
    const out = scaleFromHandle(T(0, 0), w, h, "e", corner(T(0, 0), -100, 25), false);
    expect(out.scaleX).toBeCloseTo(-1);
  });

  it("never collapses to zero size", () => {
    const out = scaleFromHandle(T(0, 0), w, h, "e", corner(T(0, 0), 0, 25), false);
    expect(Math.abs(out.scaleX)).toBeGreaterThan(0);
  });
});

describe("rotation", () => {
  it("rotates by the swept angle about the centre", () => {
    const out = rotateFromPointer(T(0, 0), [10, 0], [0, 10], false);
    expect(out.rotation).toBeCloseTo(Math.PI / 2);
  });

  it("snaps to 15° with shift", () => {
    const out = rotateFromPointer(T(0, 0), [10, 0], [10, 3], true);
    expect(out.rotation).toBeCloseTo(Math.PI / 12);
  });

  it("normalises angles", () => {
    expect(normalizeAngle(3 * Math.PI)).toBeCloseTo(Math.PI);
    expect(normalizeAngle(-Math.PI / 2 - 2 * Math.PI)).toBeCloseTo(-Math.PI / 2);
  });
});

describe("misc", () => {
  it("flip negates one axis", () => {
    expect(flip(T(0, 0, 2, 3), "x")).toMatchObject({ scaleX: -2, scaleY: 3 });
  });

  it("corners are in order nw, ne, se, sw", () => {
    near(layerCorners(layer("a", T(50, 25))).flat(), [0, 0, 100, 0, 100, 50, 0, 50]);
  });
});
