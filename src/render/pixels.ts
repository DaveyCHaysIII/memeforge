/** Raw pixel containers shared by the renderer, the CPU reference and tests. */

/** RGBA, 8 bits per channel, rows top to bottom. */
export interface RgbaImage {
  readonly width: number;
  readonly height: number;
  /** Straight (not premultiplied) alpha unless the name of the field using it says otherwise. */
  readonly data: Uint8Array | Uint8ClampedArray;
}

export function premultiply(img: RgbaImage): RgbaImage {
  const out = new Uint8Array(img.data.length);
  for (let i = 0; i < img.data.length; i += 4) {
    const a = img.data[i + 3]!;
    out[i] = Math.round((img.data[i]! * a) / 255);
    out[i + 1] = Math.round((img.data[i + 1]! * a) / 255);
    out[i + 2] = Math.round((img.data[i + 2]! * a) / 255);
    out[i + 3] = a;
  }
  return { width: img.width, height: img.height, data: out };
}

/** Largest per-channel difference between two images of the same size (0..255). */
export function maxChannelDiff(a: RgbaImage, b: RgbaImage): number {
  if (a.width !== b.width || a.height !== b.height) throw new Error("Size mismatch");
  let max = 0;
  for (let i = 0; i < a.data.length; i++) {
    // Colour is meaningless where both are fully transparent.
    if ((i & 3) !== 3 && a.data[(i | 3)] === 0 && b.data[(i | 3)] === 0) continue;
    max = Math.max(max, Math.abs(a.data[i]! - b.data[i]!));
  }
  return max;
}
