// The live shade preview. The yarn map (see yarn.ts) says how much of each spot is yarn that takes dye and how white
// the thread is; the shader swaps the yarn's colour and keeps its light and shade, so nothing of the first colour is
// left in the folds, edges or border. A new shade wicks up from the hem like dye taking.
import { DYE_GLSL } from "./yarn";

const VERT = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D uImg,uMap;uniform vec2 uL,uPx;uniform vec4 uFrom,uTo;uniform float uProg;
${DYE_GLSL}
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),u.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),u.x),u.y);}
vec2 at(vec2 o){return texture2D(uMap,v+o*uPx).rg;}
void main(){vec4 s=texture2D(uImg,v);vec3 c=s.rgb;
vec2 m=(at(vec2(0.))*2.+at(vec2(.8,0.))+at(vec2(-.8,0.))+at(vec2(0.,.8))+at(vec2(0.,-.8)))/6.;
float Lk=mod(floor(texture2D(uMap,v).b*255./8.+.01),2.)>.5?uL.y:uL.x;
vec3 a=uFrom.a>.5?c:dyed(c,uFrom.rgb,m,Lk),b=uTo.a>.5?c:dyed(c,uTo.rgb,m,Lk);
float fr=(1.-v.y)*.8+(n(v*vec2(110.,16.))*.6+n(v*vec2(22.,5.))*.4)*.2;
float e=smoothstep(fr-.05,fr+.05,uProg*1.12);
gl_FragColor=vec4(mix(a,b,e)*s.a,s.a);}`;

type Vec4 = [number, number, number, number];
/** A shade as a shader colour; alpha 1 means "as shown" (no dye). */
const colour = (hex: string | null): Vec4 =>
  hex ? [parseInt(hex.slice(1, 3), 16) / 255, parseInt(hex.slice(3, 5), 16) / 255, parseInt(hex.slice(5, 7), 16) / 255, 0] : [0, 0, 0, 1];

export class Dye {
  private from: Vec4 = [0, 0, 0, 1];
  private to: Vec4 = [0, 0, 0, 1];
  private prog = 1;
  private raf = 0;
  private texA: WebGLTexture | null = null;
  private texB: WebGLTexture | null = null;
  private u: Record<"uL" | "uPx" | "uFrom" | "uTo" | "uProg", WebGLUniformLocation | null>;

  private constructor(private canvas: HTMLCanvasElement, private gl: WebGLRenderingContext, prog: WebGLProgram) {
    const U = (k: string) => gl.getUniformLocation(prog, k);
    this.u = { uL: U("uL"), uPx: U("uPx"), uFrom: U("uFrom"), uTo: U("uTo"), uProg: U("uProg") };
    gl.uniform1i(U("uImg"), 0);
    gl.uniform1i(U("uMap"), 1);
  }

  /** A dye for this canvas, or null when WebGL is unavailable. */
  static create(canvas: HTMLCanvasElement): Dye | null {
    try {
      const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false, preserveDrawingBuffer: true });
      if (!gl) return null;
      const sh = (t: number, src: string) => {
        const s = gl.createShader(t)!;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
      };
      const pr = gl.createProgram()!;
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT));
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, "p");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      return new Dye(canvas, gl, pr);
    } catch {
      return null;
    }
  }

  private texture(unit: number, im: TexImageSource, raw: boolean) {
    const gl = this.gl, t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, raw ? gl.NONE : gl.BROWSER_DEFAULT_WEBGL);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, raw ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, raw ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }

  private draw() {
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4fv(this.u.uFrom, this.from);
    gl.uniform4fv(this.u.uTo, this.to);
    gl.uniform1f(this.u.uProg, this.prog);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /** Shows a new render, in a shade (hex) or as shown (null). */
  load(img: HTMLImageElement, map: HTMLImageElement, L: readonly number[], hex: string | null) {
    const gl = this.gl;
    cancelAnimationFrame(this.raf);
    if (this.texA) gl.deleteTexture(this.texA);
    if (this.texB) gl.deleteTexture(this.texB);
    this.texA = this.texture(0, img, false);
    this.texB = this.texture(1, map, true);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texA);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.texB);
    gl.uniform2f(this.u.uL, L[0], L[1] ?? L[0]);
    gl.uniform2f(this.u.uPx, 1 / map.naturalWidth, 1 / map.naturalHeight);
    this.from = this.to = colour(hex);
    this.prog = 1;
    this.resize();
  }

  /** Re-dyes to a shade, wicking up from the hem over 0.76 s unless animate is false. */
  set(hex: string | null, animate: boolean) {
    cancelAnimationFrame(this.raf);
    this.from = this.to;
    this.to = colour(hex);
    if (!animate) {
      this.prog = 1;
      this.from = this.to;
      this.draw();
      return;
    }
    this.prog = 0;
    const t0 = performance.now(), dur = 760;
    const step = (now: number) => {
      this.prog = Math.min(1, (now - t0) / dur);
      this.draw();
      if (this.prog < 1) this.raf = requestAnimationFrame(step);
      else this.from = this.to;
    };
    this.raf = requestAnimationFrame(step);
  }

  /** Matches the canvas buffer to its on-screen size. */
  resize() {
    const r = this.canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(2, Math.round(r.width * d));
    this.canvas.height = Math.max(2, Math.round(r.height * d));
    this.draw();
  }
}
