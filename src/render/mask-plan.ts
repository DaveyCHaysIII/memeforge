/**
 * Sizes and constants shared by the GPU mask renderer (mask.ts) and its CPU reference
 * (mask-reference.ts), so both make the same choices.
 */

/** Masks are drawn at the layer's resolution, but no larger than this on either side. */
export const MASK_MAX_SIDE = 2048;

/** Anti-aliasing samples per mask pixel: the standard 4× MSAA pattern, in pixels from the centre. */
export const MASK_SAMPLES: readonly (readonly [number, number])[] = [
  [-2 / 16, -6 / 16],
  [6 / 16, -2 / 16],
  [-6 / 16, 2 / 16],
  [2 / 16, 6 / 16],
];

/** The blur runs at a lower resolution once its sigma would pass this many pixels. */
export const MAX_BLUR_SIGMA = 4;

export interface MaskPlan {
  /** Size of the hard mask in pixels. */
  readonly width: number;
  readonly height: number;
  /** Layer pixels → mask pixels. */
  readonly scaleX: number;
  readonly scaleY: number;
  /** The feather blur, or null for a hard edge. */
  readonly blur: BlurPlan | null;
}

export interface BlurPlan {
  /** Size the blur runs at (and the size of the final mask). */
  readonly width: number;
  readonly height: number;
  /** Gaussian sigma in blur pixels. */
  readonly sigma: number;
  /** Taps on each side of the centre. */
  readonly radius: number;
}

export function maskPlan(layerWidth: number, layerHeight: number, feather: number, maxSide = MASK_MAX_SIDE): MaskPlan {
  const s = Math.min(1, maxSide / Math.max(layerWidth, layerHeight));
  const width = Math.max(1, Math.round(layerWidth * s));
  const height = Math.max(1, Math.round(layerHeight * s));
  const scaleX = width / layerWidth;
  const scaleY = height / layerHeight;
  if (!(feather > 0)) return { width, height, scaleX, scaleY, blur: null };

  // Feather is the width of the soft edge; sigma is half of it, so the edge fades over ±3 sigma.
  const sigmaMask = (feather / 2) * Math.max(scaleX, scaleY);
  const down = sigmaMask > MAX_BLUR_SIGMA ? MAX_BLUR_SIGMA / sigmaMask : 1;
  const bw = Math.max(1, Math.round(width * down));
  const bh = Math.max(1, Math.round(height * down));
  const sigma = sigmaMask * (bw / width);
  return { width, height, scaleX, scaleY, blur: { width: bw, height: bh, sigma, radius: Math.max(1, Math.ceil(3 * sigma)) } };
}

/** Gaussian weight for tap `i`, before normalising. The shader computes the same thing. */
export function gaussian(i: number, sigma: number): number {
  return Math.exp(-(i * i) / (2 * sigma * sigma));
}
