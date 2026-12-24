// The café's furniture and its lettering, drawn with the same pen as everything else.
import { Pen, INK, PAPER, arc, type P } from './ink.ts';

/* ---- seven letters, each one a shape to be coloured in ---- */
const PI = Math.PI;
const GLYPHS: Record<string, { w: number; polys: P[][] }> = {
  R: { w: 96, polys: [[[0, 0], [48, 0], ...arc(50, 42, 40, 42, -PI / 2, 0.95, 9), [62, 84], [96, 140], [64, 140], [37, 88], [27, 88], [27, 140], [0, 140]], [[27, 25], [46, 25], ...arc(46, 43, 16, 18, -PI / 2, PI / 2, 7), [27, 61]]] },
  I: { w: 62, polys: [[[0, 0], [62, 0], [62, 25], [45, 25], [45, 115], [62, 115], [62, 140], [0, 140], [0, 115], [17, 115], [17, 25], [0, 25]]] },
  C: { w: 96, polys: [[...arc(54, 70, 54, 72, -0.72, -2 * PI + 0.72, 26), ...arc(54, 70, 27, 45, -2 * PI + 0.78, -0.78, 20)]] },
  K: { w: 98, polys: [[[0, 0], [27, 0], [27, 55], [62, 0], [94, 0], [52, 63], [98, 140], [65, 140], [35, 87], [27, 98], [27, 140], [0, 140]]] },
  E: { w: 80, polys: [[[0, 0], [78, 0], [78, 26], [27, 26], [27, 56], [68, 56], [68, 81], [27, 81], [27, 114], [80, 114], [80, 140], [0, 140]]] },
  T: { w: 94, polys: [[[0, 0], [94, 0], [94, 27], [61, 27], [61, 140], [33, 140], [33, 27], [0, 27]]] },
  Y: { w: 96, polys: [[[0, 0], [30, 0], [48, 48], [66, 0], [96, 0], [62, 84], [62, 140], [34, 140], [34, 84]]] },
};
export const WORD = [...'RICKETY'].map((l) => ({ l, ...GLYPHS[l] })), GAP = 9, TALL = 140;
export const WORD_W = WORD.reduce((n, g) => n + g.w + GAP, -GAP);
/** Draws letter i at its own size: sx and sy stretch it, the pen does not change */
export function letter(p: Pen, i: number, sx: number, sy: number) {
  const polys = WORD[i].polys.map((q) => q.map(([x, y]) => [x * sx, y * sy] as P)), slant = [-0.8, -0.62, -0.95, -0.72, -0.86, -0.6, -0.78][i];
  p.part(i * 3 + 1); if (p.x) { p.x.fillStyle = PAPER; p.x.beginPath(); for (const q of polys) q.forEach(([x, y], k) => (k ? p.x!.lineTo(x, y) : p.x!.moveTo(x, y))); p.x.fill('evenodd'); }
  p.hatch(polys, slant, Math.max(3.4, 3.9 * sy), 2.6); for (const q of polys) p.stroke(q, { sharp: true, close: true, w: 3 }); p.stroke(polys[0], { sharp: true, close: true, w: 1.6, wob: 1.8 });
}

/* ---- a table: feet at y = 0, tilt handled by whoever draws it ---- */
export function table(p: Pen, w: number, h: number, short: -1 | 1, leg = 15, fill = PAPER, brace = true) {
  const x0 = -w / 2, x1 = w / 2, slab = Math.max(9, h * 0.07);
  for (const s of [-1, 1]) { const x = s * (w / 2 - w * 0.09), lift = s === short ? h * 0.045 : 0; const q: P[] = [[x - leg / 2, -h + slab], [x + s * leg * 0.4 - leg / 3, -lift], [x + s * leg * 0.4 + leg / 3, -lift], [x + leg / 2, -h + slab]]; p.part(s + 2).stroke(q, { sharp: true, fill }); }
  const bar = -h * 0.3; if (brace) p.part(4).line([x0 + w * 0.1, bar], [0, bar + 3], [x1 - w * 0.1, bar]).line([x0 + w * 0.1, bar + 7], [0, bar + 9], [x1 - w * 0.1, bar + 7]);
  p.part(5).stroke([[x0, -h], [x1, -h], [x1, -h + slab], [x0, -h + slab]], { sharp: true, close: true, fill, w: 3 }).line([x0 + 3, -h + slab * 0.55], [x0 + w * 0.3, -h + slab * 0.42], [x0 + w * 0.44, -h + slab * 0.6]).line([x1 - w * 0.36, -h + slab * 0.5], [x1 - 6, -h + slab * 0.6]);
}

/* ---- the six tables, in white pen on blue ---- */
type Spec = { short: -1 | 1; lean: number; prop: (p: Pen, h: number, w: number) => void; under?: (p: Pen, x: number) => void };
const cup = (p: Pen, x: number, y: number, s = 1) => { p.stroke([[x - 11 * s, y - 17 * s], [x - 9 * s, y - 2], [x + 9 * s, y - 2], [x + 11 * s, y - 17 * s]], { close: true }); p.stroke(arc(x + 13 * s, y - 10 * s, 6 * s, 5 * s, -1.3, 1.5, 6)); };
const steam = (p: Pen, x: number, y: number) => { for (const d of [-5, 4]) p.line([x + d, y], [x + d + 5, y - 9], [x + d - 2, y - 17], [x + d + 3, y - 26]); };
export const TABLES: Spec[] = [
  { short: -1, lean: 1, prop: (p, h) => { p.stroke([[-20, -h - 1], [-24, -h - 30], [24, -h - 30], [20, -h - 1]], { sharp: true }); for (const a of [-0.9, -0.35, 0.2, 0.75]) { p.line([a * 10, -h - 30], [a * 22, -h - 52], [a * 48, -h - 66]); p.stroke([[a * 48, -h - 66], [a * 48 - 9, -h - 76], [a * 48 + 2, -h - 86], [a * 48 + 9, -h - 74]], { close: true }); } } },
  { short: -1, lean: 1.6, prop: (p, h) => { cup(p, -50, -h, 1.1); steam(p, -50, -h - 26); cup(p, 40, -h, 1.1); steam(p, 40, -h - 26); } },
  { short: 1, lean: 1.3, prop: (p, h) => { p.stroke([[-66, -h - 1], [-66, -h - 40], [66, -h - 40], [66, -h - 1]], { sharp: true, close: true }); p.x && (p.x.save(), p.x.fillStyle = p.colour, p.x.font = "700 17px 'Shantell Sans Variable'", p.x.textAlign = 'center', p.x.fillText('IT WAS HERE', 0, -h - 14), p.x.restore()); } },
  { short: 1, lean: 0.35, prop: (p, h) => { p.stroke([[-52, -h - 2], [-52, -h - 15], [52, -h - 15], [52, -h - 2]], { sharp: true, close: true }); p.ring(0, -h - 8, 13, 5); p.ring(3, -h - 8, 4, 3.4, { fill: p.colour, w: 1 }); for (const x of [-32, 32]) p.stroke([[x, -h - 14], [x, -h - 3]]); } },
  { short: -1, lean: 1.2, prop: (p, h) => { p.stroke([[-8, -h], [-7, -h - 40], [7, -h - 40], [8, -h]], { sharp: true }); p.line([0, -h - 40], [1, -h - 47]); p.stroke([[0, -h - 46], [-7, -h - 56], [1, -h - 72], [8, -h - 56]], { close: true }); }, under: (p, x) => { p.stroke([[x - 28, 0], [x - 26, -9], [x + 26, -9], [x + 28, 0]], { sharp: true, close: true }); p.stroke([[x - 24, -3], [x + 24, -3]], { w: 1.6 }); } },
  { short: 1, lean: 2, prop: (p, h) => { p.line([0, -h], [0, -h - 78]); const q: P[] = [[-72, -h - 66], [-40, -h - 92], [0, -h - 102], [40, -h - 92], [72, -h - 66]]; p.stroke(q); p.stroke([[-72, -h - 66], [-54, -h - 74], [-36, -h - 66], [-18, -h - 74], [0, -h - 66], [18, -h - 74], [36, -h - 66], [54, -h - 74], [72, -h - 66]]); p.line([0, -h - 102], [-34, -h - 70]).line([0, -h - 102], [34, -h - 70]); cup(p, 44, -h); } },
];

/** One of the six, in white pen on blue. It rocks when you touch it. */
export class Wobbler {
  a = 0; v = 0; seen = false; last = -1; c: HTMLCanvasElement; i: number; still: () => boolean;
  constructor(button: HTMLElement, i: number, still: () => boolean) {
    this.c = button.querySelector('canvas')!; this.i = i; this.still = still;
    const touch = (e: Event) => { const b = this.c.getBoundingClientRect(); this.shove(e instanceof MouseEvent && e.clientX ? Math.sign(e.clientX - b.left - b.width / 2) || 1 : 1); };
    button.addEventListener('pointerenter', touch); button.addEventListener('click', touch); new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; if (e.isIntersecting) this.shove(0.4); }).observe(this.c);
  }
  shove(by = 1) { this.v += by * 1.3 * TABLES[this.i].lean; }
  tick(now: number, dt: number) {
    if (!this.seen) return; if (!this.still()) { this.v += (-this.a * 190 - this.v * 3.4) * dt; this.a += this.v * dt; }
    const beat = Math.floor(now / 110); if (Math.abs(this.v) < 0.01 && beat === this.last) return; this.last = beat;
    const c = this.c, d = Math.min(2, devicePixelRatio), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    const x = c.getContext('2d')!, k = (w * d) / 300, spec = TABLES[this.i], foot = (this.a > 0 ? 1 : -1) * 96; x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, 400, 400);
    const p = new Pen(x, this.still() ? 0 : beat % 3, Math.max(0.8, 1 / (k / d)), PAPER); x.translate(150, 212); p.part(9).stroke([[-140, 3], [-40, 1], [60, 4], [140, 2]], { w: 2 });
    spec.under?.(p.part(8), spec.short * 102); x.translate(foot, 0); x.rotate(this.a); x.translate(-foot, 0); table(p, 236, 104, spec.short, 13, INK); spec.prop(p.part(12), 104, 236);
  }
}
