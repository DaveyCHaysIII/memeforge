/**
 * Pixel storage for image layers, keyed by ImageId. Lives outside the document so the
 * document stays small and cheap to copy (see docs/adr/0002).
 */
import type { ImageId } from "../model/document";
import type { LayerSource } from "../render/compositor";

let counter = 0;

export function newId(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter.toString(36)}`;
}

export class ImageStore {
  private readonly sources = new Map<ImageId, LayerSource>();

  add(source: LayerSource): ImageId {
    const id = newId("img");
    this.sources.set(id, source);
    return id;
  }

  get(id: ImageId): LayerSource | undefined {
    return this.sources.get(id);
  }

  /** Frees the pixels. Closing a bitmap releases its memory right away. */
  release(id: ImageId): void {
    const src = this.sources.get(id);
    if (src && typeof ImageBitmap !== "undefined" && src instanceof ImageBitmap) src.close();
    this.sources.delete(id);
  }

  get size(): number {
    return this.sources.size;
  }
}

/** Longest side we accept; larger images are scaled down on import. */
export const MAX_IMPORT_SIDE = 8192;

/**
 * Decodes an image file into a premultiplied ImageBitmap, honouring EXIF orientation
 * and scaling it down if either side exceeds `maxSide`.
 */
export async function decodeImage(blob: Blob, maxSide: number): Promise<ImageBitmap> {
  const options: ImageBitmapOptions = {
    premultiplyAlpha: "premultiply",
    imageOrientation: "from-image",
    colorSpaceConversion: "default",
  };
  const bitmap = await createImageBitmap(blob, options);
  const longest = Math.max(bitmap.width, bitmap.height);
  if (longest <= maxSide) return bitmap;

  // Scale the decoded bitmap rather than decoding the file a second time.
  const k = maxSide / longest;
  try {
    return await createImageBitmap(bitmap, {
      premultiplyAlpha: "premultiply",
      resizeWidth: Math.max(1, Math.round(bitmap.width * k)),
      resizeHeight: Math.max(1, Math.round(bitmap.height * k)),
      resizeQuality: "high",
    });
  } finally {
    bitmap.close();
  }
}
