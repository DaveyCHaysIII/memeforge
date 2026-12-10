/**
 * CPU reference for the cut-out mask. Slow and simple, and written to match mask.ts step
 * for step (same sample pattern, same 8-bit storage between passes, same blur), so tests
 * can check the GPU mask against it. Not used by the app at runtime.
 */
import { isDrawable, winding, type Cutout } from "../model/cutout";
import { gaussian, MASK_SAMPLES, maskPlan, type MaskPlan } from "./mask-plan";

/** A single-channel 8-bit image, rows top to bottom. */
export interface GrayImage {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array;
}

/** The mask before `invert` is applied (the compositor inverts when sampling). */
export function referenceMask(cutout: Cutout, layerWidth: number, layerHeight: number, maxSide?: number): GrayImage {
  const plan = maskPlan(layerWidth, layerHeight, cutout.feather, maxSide);
  const hard = hardMask(cutout, plan);
  if (!plan.blur) return hard;
  const { width: bw, height: bh, sigma, radius } = plan.blur;

  // Horizontal pass, at the blur's resolution, sampling the hard mask bilinearly.
  const tmp = new Uint8Array(bw * bh);
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      let sum = 0;
      let total = 0;
      for (let i = -radius; i <= radius; i++) {
        const w = gaussian(i, sigma);
        sum += w * sampleGray(hard, (x + 0.5 + i) / bw, (y + 0.5) / bh);
        total += w;
      }
      tmp[y * bw + x] = Math.round((sum / total) * 255);
    }
  }
  // Vertical pass, texel by texel.
  const out = new Uint8Array(bw * bh);
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      let sum = 0;
      let total = 0;
      for (let i = -radius; i <= radius; i++) {
        const w = gaussian(i, sigma);
        const yy = Math.min(bh - 1, Math.max(0, y + i));
        sum += w * tmp[yy * bw + x]!;
        total += w;
      }
      out[y * bw + x] = Math.round(sum / total);
    }
  }
  return { width: bw, height: bh, data: out };
}

/** Coverage of the cut-out at each mask pixel: the share of its 4 samples that are kept. */
function hardMask(cutout: Cutout, plan: MaskPlan): GrayImage {
  const { width, height, scaleX, scaleY } = plan;
  const regions = cutout.regions.filter(isDrawable);
  const data = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let count = 0;
      for (const [ox, oy] of MASK_SAMPLES) {
        const lx = (x + 0.5 + ox) / scaleX;
        const ly = (y + 0.5 + oy) / scaleY;
        let kept = false;
        for (const r of regions) {
          const inside = winding(r.points, lx, ly) !== 0;
          if (r.mode === "add") kept ||= inside;
          else if (inside) kept = false;
        }
        if (kept) count++;
      }
      data[y * width + x] = Math.round((count / MASK_SAMPLES.length) * 255);
    }
  }
  return { width, height, data };
}

/** Bilinear sample at normalised (u, v), clamped to the edge like GL_LINEAR. Returns 0..1. */
export function sampleGray(img: GrayImage, u: number, v: number): number {
  const x = u * img.width - 0.5;
  const y = v * img.height - 0.5;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const px = (ix: number, iy: number) => {
    const cx = Math.min(img.width - 1, Math.max(0, ix));
    const cy = Math.min(img.height - 1, Math.max(0, iy));
    return img.data[cy * img.width + cx]! / 255;
  };
  const top = px(x0, y0) * (1 - fx) + px(x0 + 1, y0) * fx;
  const bottom = px(x0, y0 + 1) * (1 - fx) + px(x0 + 1, y0 + 1) * fx;
  return top * (1 - fy) + bottom * fy;
}
