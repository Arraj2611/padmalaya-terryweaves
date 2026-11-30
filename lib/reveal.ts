// Weaves a pre-rendered cloth photograph onto a canvas pass by pass: each pass of the shuttle uncovers one
// band of the picture behind it, alternating direction like a real loom. Used by the hero chaddar and the
// product shots, which are rendered thread by thread offline (see /public/hero and /public/products).

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const im = new Image();
    im.decoding = "async";
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = src;
  });
}

export interface RevealOpts { passes?: number; pass?: number; wait?: number; overshoot?: number; done?: boolean }

export class Reveal {
  t = 0;
  done = false;
  shuttleX = 0;
  shuttleY = 0;
  fromX = 0;
  shuttleVisible = false;
  private n: number;
  private pass: number;
  private wait: number;
  private ov: number;
  private drawnBands = 0;

  constructor(
    private img: HTMLImageElement,
    private x: CanvasRenderingContext2D,
    private W: number,
    private H: number,
    o: RevealOpts = {},
  ) {
    this.n = o.passes ?? 14;
    this.pass = o.pass ?? 230;
    this.wait = o.wait ?? 0;
    this.ov = o.overshoot ?? 34;
    if (o.done) this.finish();
  }

  /** copies rows/cols of the picture (in canvas px) onto the canvas */
  private blit(x0: number, y0: number, w: number, h: number) {
    if (w <= 0 || h <= 0) return;
    const sx = this.img.naturalWidth / this.W, sy = this.img.naturalHeight / this.H;
    this.x.clearRect(x0, y0, w, h); // replace, never stack: the pictures have soft alpha edges
    this.x.drawImage(this.img, x0 * sx, y0 * sy, w * sx, h * sy, x0, y0, w, h);
  }

  finish() {
    this.x.clearRect(0, 0, this.W, this.H);
    this.blit(0, 0, this.W, this.H);
    this.done = true;
    this.shuttleVisible = false;
  }

  step(dt: number) {
    if (this.done) return;
    this.t += dt;
    const tt = this.t - this.wait;
    if (tt < 0) return;
    const bh = this.H / this.n;
    const k = Math.floor(tt / this.pass);
    if (k >= this.n) {
      // lay any band not yet fully drawn, then stop
      this.blit(0, this.drawnBands * bh, this.W, this.H - this.drawnBands * bh);
      this.done = true;
      this.shuttleVisible = false;
      return;
    }
    // complete the bands the shuttle has already passed
    if (k > this.drawnBands) {
      const y0 = Math.floor(this.drawnBands * bh);
      this.blit(0, y0, this.W, Math.ceil(k * bh) - y0);
      this.drawnBands = k;
    }
    const u = (tt - k * this.pass) / this.pass;
    const span = this.W + 2 * this.ov;
    const ltr = k % 2 === 0;
    const sx = ltr ? -this.ov + u * span : this.W + this.ov - u * span;
    const y0 = Math.floor(k * bh), h = Math.ceil((k + 1) * bh) - y0;
    const cx = Math.max(0, Math.min(this.W, sx));
    if (ltr) this.blit(0, y0, cx, h);
    else this.blit(cx, y0, this.W - cx, h);
    this.shuttleX = sx;
    this.fromX = ltr ? -this.ov : this.W + this.ov;
    this.shuttleY = Math.min(this.H, (k + 1) * bh);
    this.shuttleVisible = true;
  }
}
