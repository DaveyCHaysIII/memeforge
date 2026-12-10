import { expect, type Page } from "@playwright/test";
import type { LayerProps, RawImage, TestHooks } from "../../../src/app/test-hooks";

export type { RawImage };

/** Deterministic test images, straight-alpha RGBA. */
export function gradient(width: number, height: number, alpha = 255): RawImage {
  const data: number[] = [];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++)
      data.push(Math.round((x / Math.max(1, width - 1)) * 255), Math.round((y / Math.max(1, height - 1)) * 255), 128, alpha);
  return { width, height, data };
}

export function solid(width: number, height: number, rgba: [number, number, number, number]): RawImage {
  return { width, height, data: Array.from({ length: width * height }, () => rgba).flat() };
}

/** Concentric rings with a transparent outside: exercises alpha edges and blending. */
export function rings(size: number): RawImage {
  const data: number[] = [];
  const c = (size - 1) / 2;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - c, y - c) / c;
      const band = Math.floor(d * 4) % 2;
      data.push(band ? 240 : 30, band ? 200 : 60, band ? 40 : 220, d > 1 ? 0 : band ? 255 : 160);
    }
  return { width: size, height: size, data };
}

export async function openApp(page: Page): Promise<void> {
  await page.goto("/");
  await expect(page.getByTestId("status")).toHaveAttribute("data-gl", "ok");
}

export function hooks(page: Page) {
  const call = <K extends keyof TestHooks>(name: K, ...args: Parameters<TestHooks[K]>) =>
    page.evaluate(
      ([n, a]) => {
        const h = (window as unknown as { __memeforge: Record<string, (...x: unknown[]) => unknown> }).__memeforge;
        return h[n as string]!(...(a as unknown[]));
      },
      [name, args] as const,
    ) as Promise<ReturnType<TestHooks[K]>>;
  return {
    newDocument: (w: number, h: number) => call("newDocument", w, h),
    addRawLayer: (img: RawImage, props?: LayerProps) => call("addRawLayer", img, props),
    readPixels: () => call("readPixels"),
    layerNames: () => call("layerNames"),
    render: () => call("render"),
  };
}

/** Encodes straight-alpha RGBA as PNG in the page (for snapshots). */
export async function toPng(page: Page, img: RawImage): Promise<Buffer> {
  const b64 = await page.evaluate(async ({ width, height, data }) => {
    const c = new OffscreenCanvas(width, height);
    c.getContext("2d")!.putImageData(new ImageData(Uint8ClampedArray.from(data), width, height), 0, 0);
    const blob = await c.convertToBlob({ type: "image/png" });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let s = "";
    for (const b of bytes) s += String.fromCharCode(b);
    return btoa(s);
  }, img);
  return Buffer.from(b64, "base64");
}
