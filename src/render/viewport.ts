/** Neutral grey shown around (and, for now, instead of) the document. */
export const SURROUND_RGB: readonly [number, number, number] = [0x3a / 255, 0x3c / 255, 0x41 / 255];

export interface Viewport {
  readonly gl: WebGL2RenderingContext;
  render(): void;
}

export function createViewport(canvas: HTMLCanvasElement): Viewport {
  const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, preserveDrawingBuffer: false });
  if (!gl) throw new Error("WebGL2 is not available");

  const render = (): void => {
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
    gl.clearColor(SURROUND_RGB[0], SURROUND_RGB[1], SURROUND_RGB[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
  };

  render();
  return { gl, render };
}
