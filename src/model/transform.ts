/**
 * 2D affine math for placing layers in the document.
 *
 * Coordinates are in pixels with y pointing down. A layer's transform places the
 * layer's centre at (x, y) in the document, scaled and then rotated about that centre.
 */

export interface Transform {
  /** Document position of the layer's centre. */
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  /** Clockwise rotation in radians (y is down). */
  rotation: number;
}

/** Row-major 2x3 affine matrix [a, b, c, d, e, f] mapping (x, y) to (a*x + b*y + c, d*x + e*y + f). */
export type Affine = readonly [number, number, number, number, number, number];

export const IDENTITY_TRANSFORM: Transform = Object.freeze({ x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 });

export function centeredTransform(docWidth: number, docHeight: number): Transform {
  return { x: docWidth / 2, y: docHeight / 2, scaleX: 1, scaleY: 1, rotation: 0 };
}

/** Maps layer-local pixel coordinates (0..width, 0..height) to document coordinates. */
export function layerToDoc(t: Transform, width: number, height: number): Affine {
  const cos = Math.cos(t.rotation);
  const sin = Math.sin(t.rotation);
  const a = cos * t.scaleX;
  const b = -sin * t.scaleY;
  const d = sin * t.scaleX;
  const e = cos * t.scaleY;
  // doc = R*S*(local - size/2) + (x, y)
  const hx = width / 2;
  const hy = height / 2;
  return [a, b, t.x - a * hx - b * hy, d, e, t.y - d * hx - e * hy];
}

export function invert(m: Affine): Affine {
  const [a, b, c, d, e, f] = m;
  const det = a * e - b * d;
  if (Math.abs(det) < 1e-12) throw new Error("Transform is not invertible (zero scale)");
  const ia = e / det;
  const ib = -b / det;
  const id = -d / det;
  const ie = a / det;
  return [ia, ib, -(ia * c + ib * f), id, ie, -(id * c + ie * f)];
}

export function apply(m: Affine, x: number, y: number): [number, number] {
  return [m[0] * x + m[1] * y + m[2], m[3] * x + m[4] * y + m[5]];
}

/** Axis-aligned bounds of a layer in document coordinates. */
export function layerBounds(
  t: Transform,
  width: number,
  height: number,
): { minX: number; minY: number; maxX: number; maxY: number } {
  const m = layerToDoc(t, width, height);
  const corners = [apply(m, 0, 0), apply(m, width, 0), apply(m, 0, height), apply(m, width, height)];
  const xs = corners.map((p) => p[0]);
  const ys = corners.map((p) => p[1]);
  return { minX: Math.min(...xs), minY: Math.min(...ys), maxX: Math.max(...xs), maxY: Math.max(...ys) };
}
