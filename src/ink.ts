// A ballpoint pen. Lines wander a little, change weight, and are redrawn slightly differently
// eight times a second, the way hand-drawn animation shimmers.
export type P = [x: number, y: number];
export const INK = '#2340c9', PAPER = '#f8f8f5';
type Opts = { w?: number; close?: boolean; sharp?: boolean; fill?: string; wob?: number; colour?: string };

const hash = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
/** Smooth noise from -1 to 1 */
export const wave = (x: number, seed = 0) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f), s = seed * 57.31; return (hash(i + s) * (1 - u) + hash(i + 1 + s) * u) * 2 - 1; };
export const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 14): P[] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; });

function dense(pts: P[], close: boolean, sharp: boolean): P[] {
  const n = pts.length, out: P[] = [], get = (i: number) => (close ? pts[(i + n) % n] : pts[Math.min(n - 1, Math.max(0, i))]);
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)], steps = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 5));
    for (let k = 0; k < steps; k++) {
      const t = k / steps, u = t * t, v = u * t;
      out.push(sharp ? [b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t]
        : [0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * v)) as P);
    }
  }
  out.push([...get(close ? 0 : n - 1)] as P); return out;
}

export class Pen {
  id = 0; used = 0; budget = Infinity; x: CanvasRenderingContext2D | null; frame: number; thick: number; colour: string;
  /** x null: only measure how much ink a drawing takes. thick turns drawing units into line width. */
  constructor(x: CanvasRenderingContext2D | null, frame = 0, thick = 1, colour = INK) { this.x = x; this.frame = frame; this.thick = thick; this.colour = colour; }
  /** Start a new part, so that a blink in one place never disturbs the lines after it */
  part(n: number) { this.id = n * 40; return this; }

  stroke(pts: P[], { w = 2.5, close = false, sharp = false, fill, wob = 1, colour = this.colour }: Opts = {}) {
    if (pts.length < 2) return this;
    const seed = ++this.id, line = dense(pts, close, sharp), amp = 1.25 * wob;
    let len = 0; for (let i = 1; i < line.length; i++) len += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    const left = this.budget - this.used; this.used += len; if (!this.x || left <= 0) return this;
    const x = this.x, end = Math.min(1, left / len), last = Math.max(1, Math.floor((line.length - 1) * end));
    let s = 0; const p = line.map(([a, b], i) => {
      if (i) s += Math.hypot(a - line[i - 1][0], b - line[i - 1][1]);
      const fade = close ? Math.min(1, s / 12, (len - s) / 12) : 1, k = (q: number) => (wave(s / 34, seed + q) * 0.75 + wave(s / 10, seed + q + 5) * 0.25 + wave(s / 26, seed + q + 100 + this.frame * 13) * 0.55) * amp * fade;
      return [a + k(0), b + k(31)] as P;
    });
    if (fill && end === 1) { x.fillStyle = fill; x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.fill(); }
    if (w <= 0) return this;
    x.strokeStyle = colour; x.lineCap = x.lineJoin = 'round';
    for (let i = 0; i < last; i += 3) { // weight changes along the line
      x.lineWidth = w * this.thick * (0.86 + 0.26 * wave(i / 7, seed + 60)); x.beginPath(); x.moveTo(p[i][0], p[i][1]);
      for (let k = i + 1; k <= Math.min(last, i + 3); k++) x.lineTo(p[k][0], p[k][1]); x.stroke();
    }
    return this;
  }
  line(...pts: P[]) { return this.stroke(pts); }
  /** A circle the way people draw them: it overshoots where it started */
  ring(cx: number, cy: number, rx: number, ry = rx, o: Opts = {}) {
    const a = -1.9 + hash(this.id) * 1.2; return this.stroke(arc(cx, cy, rx, ry, a, a + 6.75, 16).map(([x, y], i) => [x + (i > 13 ? rx * 0.05 : 0), y] as P), o);
  }
  dot(cx: number, cy: number, r: number, fill = this.colour) { return this.ring(cx, cy, r, r, { fill, w: 1, colour: fill, wob: 0.5 }); }
  /** Colours a shape in with zigzags. Shapes inside shapes are left as holes. */
  hatch(polys: P[][], angle = -0.9, gap = 6, w = 2) {
    const c = Math.cos(-angle), s = Math.sin(-angle), turn = ([x, y]: P): P => [x * c - y * s, x * s + y * c], back = ([x, y]: P): P => [x * c + y * s, -x * s + y * c];
    const T = polys.map((q) => q.map(turn)), ys = T.flat().map((q) => q[1]); let run: P[] = [], flip = false;
    const flush = () => { if (run.length > 1) this.stroke(run.map(back), { w, sharp: true, wob: 0.8 }); run = []; };
    for (let y = Math.min(...ys) + gap * 0.6; y < Math.max(...ys); y += gap) {
      const hits: number[] = []; for (const q of T) q.forEach((a, i) => { const b = q[(i + 1) % q.length]; if (a[1] <= y !== b[1] <= y) hits.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); });
      hits.sort((a, b) => a - b); flip = !flip;
      for (let i = 0; i + 1 < hits.length; i += 2) {
        const seg: P[] = flip ? [[hits[i], y], [hits[i + 1], y]] : [[hits[i + 1], y], [hits[i], y]], tail = run[run.length - 1];
        if (tail && Math.hypot(seg[0][0] - tail[0], seg[0][1] - tail[1]) > gap * 3) flush(); run.push(...seg);
      }
    }
    flush(); return this;
  }
}
