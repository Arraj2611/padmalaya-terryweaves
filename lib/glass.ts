// The yarn glass: draws the cloth under the magnifier thread by thread (see yarn.ts), in the shade being previewed.
import { YARN_FRAG, YARN_VERT } from "./yarn";

export type YarnCloth = {
  img: HTMLImageElement; map: HTMLImageElement; fine: HTMLImageElement;
  /** Threads across the picture, how tousled the loops are, and each towel's own yarn lightness. */
  grid: number; wild: number; L: readonly number[];
};

const UNIFORMS = ["uImg", "uMap", "uFine", "uView", "uGrid", "uL", "uDye", "uWild"] as const;

export class YarnGlass {
  private tex: WebGLTexture[] = [];
  private cloth: YarnCloth | null = null;
  private shade: [number, number, number, number] = [0, 0, 0, 1];

  private constructor(private canvas: HTMLCanvasElement, private gl: WebGLRenderingContext, private u: Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>) {}

  /** A yarn glass for this canvas, or null when WebGL or fine precision is unavailable. */
  static create(canvas: HTMLCanvasElement): YarnGlass | null {
    try {
      const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
      if (!gl || !gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision) return null;
      const pr = gl.createProgram()!;
      for (const [t, src] of [[gl.VERTEX_SHADER, YARN_VERT], [gl.FRAGMENT_SHADER, YARN_FRAG]] as const) {
        const s = gl.createShader(t)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        gl.attachShader(pr, s);
      }
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, "p");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const u = Object.fromEntries(UNIFORMS.map((k) => [k, gl.getUniformLocation(pr, k)])) as YarnGlass["u"];
      gl.uniform1i(u.uImg, 0);
      gl.uniform1i(u.uMap, 1);
      gl.uniform1i(u.uFine, 2);
      return new YarnGlass(canvas, gl, u);
    } catch {
      return null;
    }
  }

  /** Puts a cloth under the glass, or clears it. */
  set(cloth: YarnCloth | null) {
    const gl = this.gl;
    this.tex.forEach((t) => gl.deleteTexture(t));
    this.tex = [];
    this.cloth = cloth;
    if (!cloth) return;
    this.tex = [cloth.img, cloth.map, cloth.fine].map((im, i) => {
      const t = gl.createTexture()!, data = i === 1, f = data ? gl.NEAREST : gl.LINEAR;
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, data ? gl.NONE : gl.BROWSER_DEFAULT_WEBGL);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !data);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    });
  }

  /** The part of the picture's width a lens this wide shows. */
  span(size: number) {
    return this.cloth ? size / THREAD / this.cloth.grid : 0;
  }

  get ready() {
    return !!this.cloth;
  }

  dye(hex: string | null) {
    this.shade = hex
      ? [parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255, 0]
      : [0, 0, 0, 1];
  }

  /** Draws the cloth around (x, y), given as parts of the picture, in a square lens `size` css px wide. */
  draw(x: number, y: number, size: number, dpr: number) {
    const c = this.cloth, gl = this.gl;
    if (!c) return;
    const px = Math.round(size * dpr);
    if (this.canvas.width !== px) this.canvas.width = this.canvas.height = px;
    const threads = size / THREAD, w = threads / c.grid, h = (w * c.img.naturalWidth) / c.img.naturalHeight;
    gl.viewport(0, 0, px, px);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.tex.forEach((t, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, t);
    });
    gl.uniform4f(this.u.uView, x - w / 2, y - h / 2, w, h);
    gl.uniform2f(this.u.uGrid, c.grid, (c.grid * c.img.naturalHeight) / c.img.naturalWidth);
    gl.uniform2f(this.u.uL, c.L[0], c.L[1] ?? c.L[0]);
    gl.uniform4fv(this.u.uDye, this.shade);
    gl.uniform1f(this.u.uWild, c.wild);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

/** How wide one pile loop looks under the glass, in css px. */
const THREAD = 15;
