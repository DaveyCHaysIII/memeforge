/**
 * Blend math shared by the GPU shader (as GLSL) and the CPU reference (as TS).
 * Follows the W3C Compositing and Blending spec, source-over with a separable blend
 * function B(Cb, Cs), on premultiplied colours:
 *
 *   co = cs*(1 - ab) + cb*(1 - as) + as*ab*B(Cb, Cs)
 *   ao = as + ab*(1 - as)
 *
 * where lower-case c is premultiplied and upper-case C is straight (unpremultiplied).
 */
import type { BlendMode } from "../model/document";

/** Index passed to the shader as `u_blendMode`. Keep in sync with BLEND_GLSL. */
export const BLEND_INDEX: Record<BlendMode, number> = { normal: 0, multiply: 1, screen: 2, overlay: 3 };

export function blendChannel(mode: BlendMode, cb: number, cs: number): number {
  switch (mode) {
    case "normal":
      return cs;
    case "multiply":
      return cb * cs;
    case "screen":
      return cb + cs - cb * cs;
    case "overlay":
      return cb <= 0.5 ? 2 * cb * cs : 1 - 2 * (1 - cb) * (1 - cs);
  }
}

export type Rgba = [number, number, number, number];

/** Composites premultiplied `src` over premultiplied `dst`. Channels are 0..1. */
export function compositePixel(mode: BlendMode, dst: Rgba, src: Rgba): Rgba {
  const ab = dst[3];
  const as = src[3];
  const out: Rgba = [0, 0, 0, as + ab * (1 - as)];
  for (let i = 0; i < 3; i++) {
    const cb = dst[i]!;
    const cs = src[i]!;
    const Cb = ab > 0 ? cb / ab : 0;
    const Cs = as > 0 ? cs / as : 0;
    out[i] = cs * (1 - ab) + cb * (1 - as) + as * ab * blendChannel(mode, Cb, Cs);
  }
  return out;
}

export const BLEND_GLSL = /* glsl */ `
vec3 blendFn(int mode, vec3 Cb, vec3 Cs) {
  if (mode == 1) return Cb * Cs;
  if (mode == 2) return Cb + Cs - Cb * Cs;
  if (mode == 3) {
    vec3 lo = 2.0 * Cb * Cs;
    vec3 hi = 1.0 - 2.0 * (1.0 - Cb) * (1.0 - Cs);
    return mix(hi, lo, vec3(lessThanEqual(Cb, vec3(0.5))));
  }
  return Cs;
}

vec4 compositePremul(int mode, vec4 dst, vec4 src) {
  float ab = dst.a;
  float as_ = src.a;
  vec3 Cb = ab > 0.0 ? dst.rgb / ab : vec3(0.0);
  vec3 Cs = as_ > 0.0 ? src.rgb / as_ : vec3(0.0);
  vec3 co = src.rgb * (1.0 - ab) + dst.rgb * (1.0 - as_) + as_ * ab * blendFn(mode, Cb, Cs);
  return vec4(co, as_ + ab * (1.0 - as_));
}
`;
