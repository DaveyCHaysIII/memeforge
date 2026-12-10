/**
 * Draws the composited document to the screen: neutral surround, a checkerboard
 * behind transparent areas, and the document scaled to fit.
 */
import { compileProgram, FULLSCREEN_VS, uniforms, type RenderTarget, type Uniforms } from "./gl";

/** Neutral grey shown around the document. */
export const SURROUND_RGB: readonly [number, number, number] = [0x3a / 255, 0x3c / 255, 0x41 / 255];

const SCREEN_FS = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D u_doc;
uniform bool u_hasDoc;
uniform vec2 u_docSize;
uniform vec2 u_screenSize;
uniform vec2 u_offset;   // screen position (y down, device px) of the doc's top-left corner
uniform float u_scale;   // device px per doc px
uniform vec3 u_surround;
out vec4 outColor;
void main() {
  vec2 screen = vec2(gl_FragCoord.x, u_screenSize.y - gl_FragCoord.y);
  vec2 doc = (screen - u_offset) / u_scale;
  if (!u_hasDoc || doc.x < 0.0 || doc.y < 0.0 || doc.x >= u_docSize.x || doc.y >= u_docSize.y) {
    outColor = vec4(u_surround, 1.0);
    return;
  }
  vec2 cell = floor((screen - u_offset) / 8.0);
  float checker = mod(cell.x + cell.y, 2.0) < 1.0 ? 1.0 : 0.8;
  vec4 c = texture(u_doc, doc / u_docSize);
  outColor = vec4(c.rgb + vec3(checker) * (1.0 - c.a), 1.0);
}
`;

/** Padding (CSS px) kept around the document when fitting it to the window. */
export const FIT_PADDING = 24;

export interface ViewState {
  /** Document px → CSS px. */
  zoom: number;
  /** CSS px position of the document's top-left corner inside the canvas element. */
  offsetX: number;
  offsetY: number;
}

/** Fits a document into a viewport, never enlarging past 100%. */
export function fitView(docW: number, docH: number, viewW: number, viewH: number): ViewState {
  if (docW <= 0 || docH <= 0) return { zoom: 1, offsetX: 0, offsetY: 0 };
  const zoom = Math.min(1, (viewW - 2 * FIT_PADDING) / docW, (viewH - 2 * FIT_PADDING) / docH);
  const z = Math.max(zoom, 0.01);
  return { zoom: z, offsetX: (viewW - docW * z) / 2, offsetY: (viewH - docH * z) / 2 };
}

export class ScreenRenderer {
  private readonly program: WebGLProgram;
  private readonly u: Uniforms;
  private readonly vao: WebGLVertexArrayObject;

  constructor(
    private readonly gl: WebGL2RenderingContext,
    private readonly canvas: HTMLCanvasElement,
  ) {
    this.program = compileProgram(gl, FULLSCREEN_VS, SCREEN_FS);
    this.u = uniforms(gl, this.program, [
      "u_doc",
      "u_hasDoc",
      "u_docSize",
      "u_screenSize",
      "u_offset",
      "u_scale",
      "u_surround",
    ]);
    const vao = gl.createVertexArray();
    if (!vao) throw new Error("createVertexArray failed");
    this.vao = vao;
  }

  /** Resizes the drawing buffer to the element's size. Returns the device pixel ratio used. */
  syncSize(): number {
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    return dpr;
  }

  draw(doc: RenderTarget | null, view: ViewState): void {
    const { gl } = this;
    const dpr = this.syncSize();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.disable(gl.BLEND);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);
    gl.uniform1i(this.u.u_hasDoc!, doc ? 1 : 0);
    gl.uniform2f(this.u.u_screenSize!, this.canvas.width, this.canvas.height);
    gl.uniform3f(this.u.u_surround!, SURROUND_RGB[0], SURROUND_RGB[1], SURROUND_RGB[2]);
    if (doc) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, doc.texture);
      // Zoomed out, sample from mipmaps so detail averages instead of aliasing.
      if (view.zoom * dpr < 1) {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      } else {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      }
      gl.uniform1i(this.u.u_doc!, 0);
      gl.uniform2f(this.u.u_docSize!, doc.width, doc.height);
      gl.uniform2f(this.u.u_offset!, view.offsetX * dpr, view.offsetY * dpr);
      gl.uniform1f(this.u.u_scale!, view.zoom * dpr);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
  }
}
