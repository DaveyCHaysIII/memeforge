/**
 * Scissors cut-outs: polygons stored on an image layer, in the layer's own pixel
 * coordinates (0..width, 0..height), so they move, scale and rotate with the layer.
 * Pure geometry, no pixels: the mask is drawn from this by src/render/mask.ts.
 */

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** "add" keeps the inside of the shape; "subtract" cuts a hole. */
export type CutMode = "add" | "subtract";

export interface CutRegion {
  readonly mode: CutMode;
  /** A closed polygon: the last point joins the first. */
  readonly points: readonly Point[];
}

export interface Cutout {
  /** Applied in order: add regions are unioned in, subtract regions cut out. */
  readonly regions: readonly CutRegion[];
  /** Soft-edge width in layer pixels. 0 is a hard (anti-aliased) edge. */
  readonly feather: number;
  /** Keep the outside instead of the inside. */
  readonly invert: boolean;
}

export const MAX_FEATHER = 100;

export function newCutout(points: readonly Point[]): Cutout {
  return { regions: [{ mode: "add", points }], feather: 0, invert: false };
}

/** Adds a region to a cut-out, or starts one. Subtracting from nothing cuts a hole in the full image. */
export function addRegion(cutout: Cutout | undefined, region: CutRegion, size: { width: number; height: number }): Cutout {
  if (cutout) return { ...cutout, regions: [...cutout.regions, region] };
  if (region.mode === "add") return { regions: [region], feather: 0, invert: false };
  const { width: w, height: h } = size;
  const full: CutRegion = { mode: "add", points: [p(0, 0), p(w, 0), p(w, h), p(0, h)] };
  return { regions: [full, region], feather: 0, invert: false };
}

/** Returns a copy with one point of one region replaced. */
export function movePoint(cutout: Cutout, region: number, index: number, to: Point): Cutout {
  return mapRegion(cutout, region, (pts) => pts.map((q, i) => (i === index ? to : q)));
}

/** Returns a copy with a point inserted before `index` in one region. */
export function insertPoint(cutout: Cutout, region: number, index: number, at: Point): Cutout {
  return mapRegion(cutout, region, (pts) => [...pts.slice(0, index), at, ...pts.slice(index)]);
}

/** Moves every point by (dx, dy). Used when a layer is cropped. */
export function translateCutout(cutout: Cutout, dx: number, dy: number): Cutout {
  return {
    ...cutout,
    regions: cutout.regions.map((r) => ({ ...r, points: r.points.map((q) => p(q.x + dx, q.y + dy)) })),
  };
}

function mapRegion(cutout: Cutout, region: number, f: (pts: readonly Point[]) => Point[]): Cutout {
  return { ...cutout, regions: cutout.regions.map((r, i) => (i === region ? { ...r, points: f(r.points) } : r)) };
}

const p = (x: number, y: number): Point => ({ x, y });

/**
 * Winding number of a closed polygon around (x, y). Non-zero means inside, which is how
 * the mask is filled, so a lasso that loops over itself stays filled.
 */
export function winding(points: readonly Point[], x: number, y: number): number {
  let w = 0;
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const a = points[i]!;
    const b = points[(i + 1) % n]!;
    if (a.y <= y) {
      if (b.y > y && cross(a, b, x, y) > 0) w++;
    } else if (b.y <= y && cross(a, b, x, y) < 0) {
      w--;
    }
  }
  return w;
}

function cross(a: Point, b: Point, x: number, y: number): number {
  return (b.x - a.x) * (y - a.y) - (x - a.x) * (b.y - a.y);
}

/** Whether a region can be drawn: at least three points. */
export function isDrawable(region: CutRegion): boolean {
  return region.points.length >= 3;
}

/** Whether (x, y) in layer pixels is kept by the cut-out, ignoring feather. */
export function isKept(cutout: Cutout, x: number, y: number): boolean {
  let kept = false;
  for (const r of cutout.regions) {
    if (!isDrawable(r)) continue;
    const inside = winding(r.points, x, y) !== 0;
    if (r.mode === "add") kept ||= inside;
    else if (inside) kept = false;
  }
  return cutout.invert ? !kept : kept;
}

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** How far a feathered edge reaches past the shape, in layer pixels (3 sigma of the blur). */
export function featherReach(feather: number): number {
  return Math.ceil(1.5 * feather);
}

/**
 * The whole-pixel rectangle of the layer that the cut-out keeps, clipped to the layer, or
 * null if it keeps nothing or keeps the outside (inverted). Used by "Crop to cut-out".
 */
export function keptBounds(cutout: Cutout, width: number, height: number): Rect | null {
  if (cutout.invert) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const r of cutout.regions) {
    if (r.mode !== "add" || !isDrawable(r)) continue;
    for (const q of r.points) {
      minX = Math.min(minX, q.x);
      minY = Math.min(minY, q.y);
      maxX = Math.max(maxX, q.x);
      maxY = Math.max(maxY, q.y);
    }
  }
  if (minX === Infinity) return null;
  const reach = featherReach(cutout.feather);
  const x0 = Math.max(0, Math.floor(minX - reach));
  const y0 = Math.max(0, Math.floor(minY - reach));
  const x1 = Math.min(width, Math.ceil(maxX + reach));
  const y1 = Math.min(height, Math.ceil(maxY + reach));
  if (x1 <= x0 || y1 <= y0) return null;
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

/** Squared distance from (x, y) to the segment a–b, and where along it (0..1) the closest point is. */
export function segmentDistance(a: Point, b: Point, x: number, y: number): { d2: number; t: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 > 0 ? Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy) / len2)) : 0;
  const cx = a.x + t * dx - x;
  const cy = a.y + t * dy - y;
  return { d2: cx * cx + cy * cy, t };
}

/**
 * Ramer–Douglas–Peucker simplification of an open polyline: drops points that sit within
 * `tolerance` of the line through their neighbours. Keeps the first and last point.
 */
export function simplify(points: readonly Point[], tolerance: number): Point[] {
  if (points.length <= 2) return points.slice();
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const tol2 = tolerance * tolerance;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const [i0, i1] = stack.pop()!;
    let worst = -1;
    let worstD2 = tol2;
    for (let i = i0 + 1; i < i1; i++) {
      const q = points[i]!;
      const { d2 } = segmentDistance(points[i0]!, points[i1]!, q.x, q.y);
      if (d2 > worstD2) {
        worst = i;
        worstD2 = d2;
      }
    }
    if (worst >= 0) {
      keep[worst] = 1;
      stack.push([i0, worst], [worst, i1]);
    }
  }
  return points.filter((_, i) => keep[i]);
}
