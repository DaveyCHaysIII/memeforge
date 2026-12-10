/** Fixed cut-out shapes for mask and compositor tests. */
import type { Cutout, Point } from "../../../src/model/cutout";

export const star = (cx: number, cy: number, r1: number, r2: number, n = 5): Point[] =>
  Array.from({ length: n * 2 }, (_, i) => {
    const r = i % 2 ? r2 : r1;
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  });
export const rect = (x0: number, y0: number, x1: number, y1: number): Point[] => [
  { x: x0, y: y0 },
  { x: x1, y: y0 },
  { x: x1, y: y1 },
  { x: x0, y: y1 },
];
/** A lasso that crosses itself: a figure eight. */
export const eight = (cx: number, cy: number, r: number): Point[] =>
  Array.from({ length: 40 }, (_, i) => {
    const t = (i / 40) * Math.PI * 2;
    return { x: cx + r * Math.sin(t), y: cy + (r / 2) * Math.sin(2 * t) };
  });

export const SHAPES: Record<string, Cutout> = {
  star: { regions: [{ mode: "add", points: star(32, 30, 26, 11) }], feather: 0, invert: false },
  hole: {
    regions: [
      { mode: "add", points: rect(6.3, 5.7, 58.2, 52.5) },
      { mode: "subtract", points: star(32, 29, 18, 8) },
      { mode: "add", points: rect(28, 24, 36, 34) },
    ],
    feather: 0,
    invert: false,
  },
  lasso: { regions: [{ mode: "add", points: eight(32, 30, 24) }], feather: 0, invert: false },
  feathered: { regions: [{ mode: "add", points: star(32, 30, 26, 11) }], feather: 5, invert: false },
  bigFeather: { regions: [{ mode: "add", points: rect(10, 10, 54, 50) }], feather: 30, invert: false },
};
