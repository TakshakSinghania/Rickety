// The same characters, small enough to stand on a table and walk across a room.
import { Pen, INK, PAPER, wave, type P } from './ink.ts';
import { paint, UNIT } from './stain.ts';
import { CALM, CAST, GROUND } from './cast.ts';
import { table, TABLES } from './table.ts';

/** lemon turns the violet one pink */
export type Who = { id: string; lemon?: boolean };
type Pose = { now: number; still: boolean; grow?: number; stride?: number; step?: number; poked?: boolean; look?: P };
export class Figure {
  who: Who; stain = document.createElement('canvas'); body = document.createElement('canvas'); outline = document.createElement('canvas'); painted = -1; phase = Math.random() * 100; born = performance.now(); landed = false;
  constructor(who: Who) { this.who = who; this.stain.width = this.stain.height = 1; }
  /** Feet at (x, y). size is how wide the whole sheet would be. */
  draw(x: CanvasRenderingContext2D, at: P, size: number, { now, still, grow = 1, stride = 0, step = 0, poked = false, look }: Pose) {
    const c = CAST[this.who.id]; if (!c) return; const s = size * c.size, k = s / UNIT, px = Math.round(s * x.getTransform().a); // drawn on a canvas that is already scaled for the screen
    const shape = { ...c, circles: c.circles.filter((q) => q[2] > 12), ink: this.who.lemon && c.alt ? c.alt : c.ink }; // without the loose drops
    if (this.stain.width !== px) {
      for (const q of [this.stain, this.body, this.outline]) q.width = q.height = px; this.painted = -1; paint(this.stain, shape);
      // The body as solid paper, so whoever stands behind does not show through, and its outline for before it is poured
      const solid = (q: HTMLCanvasElement, colour: string, r: number) => { const g = q.getContext('2d')!; for (let i = 0; i < 24; i++) g.drawImage(this.stain, Math.cos(i * 0.785) * r, Math.sin(i * 0.785) * r); g.globalCompositeOperation = 'source-in'; g.fillStyle = colour; g.fillRect(0, 0, px, px); };
      solid(this.body, PAPER, 0); solid(this.outline, INK, 0.9 * x.getTransform().a);
    }
    if (this.painted !== grow) { this.painted = grow; const g = this.stain.getContext('2d')!; g.clearRect(0, 0, px, px); if (grow > 0) paint(this.stain, shape, grow); }
    const t = now / 1000 + this.phase, beat = still ? 0 : Math.floor(now / 110); x.save(); x.translate(at[0] - s / 2, at[1] - GROUND * k); if (grow < 1) { x.globalAlpha = 1 - grow; x.drawImage(this.outline, 0, 0, s, s); x.globalAlpha = 1; } x.drawImage(this.body, 0, 0, s, s); x.drawImage(this.stain, 0, 0, s, s); x.scale(k, k);
    c.draw(new Pen(x, beat % 3, Math.min(1.8, Math.max(0.72, 0.95 / k))), still ? CALM : { look: look ?? [wave(t * 0.5, 3) * 0.8, wave(t * 0.4, 8) * 0.5], blink: wave(t * 1.7, 5) > 0.9, t, step: step + this.phase, stride, poked }); x.restore();
  }
}
const fit = (c: HTMLCanvasElement) => { const d = Math.min(2, devicePixelRatio), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const x = c.getContext('2d')!; x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); return { x, w, h }; };
const more = (x: CanvasRenderingContext2D, n: number, at: P) => { if (n < 1) return; x.fillStyle = INK; x.font = "700 18px 'Shantell Sans Variable'"; x.textAlign = 'left'; x.fillText(`+${n}`, at[0], at[1]); };
/** Keeps the figures that are already there, so adding one drink does not restart the others */
const match = (old: Figure[], who: Who[]) => { const left = [...old]; return who.map((w) => { const i = left.findIndex((f) => f.who.id === w.id && !!f.who.lemon === !!w.lemon); return i < 0 ? new Figure(w) : left.splice(i, 1)[0]; }); };

/** The order so far, standing on a table that does not like it */
export class Tray {
  figures: Figure[] = []; extra = 0; a = 0; v = 0; c: HTMLCanvasElement; still: () => boolean; last = -1;
  constructor(c: HTMLCanvasElement, still: () => boolean) { this.c = c; this.still = still; }
  set(who: Who[]) { const room = Math.min(9, Math.floor(this.c.clientWidth / 52)); this.extra = Math.max(0, who.length - room); this.figures = match(this.figures, who.slice(0, room)); this.last = -1; }
  tick(now: number, dt: number) {
    if (!this.figures.length) return; const still = this.still(); if (!still) { this.v += (-this.a * 230 - this.v * 4.2) * dt; this.a += this.v * dt; }
    const beat = Math.floor(now / 110), falling = this.figures.some((f) => !f.landed); if (!falling && Math.abs(this.v) < 0.004 && beat === this.last) return; this.last = beat;
    const { x, w, h } = fit(this.c), top = h - 14, n = this.figures.length, size = Math.min(104, h * 0.98), spare = this.extra ? 44 : 0, gap = Math.min(size * 0.74, (w * 0.82 - spare) / n); x.translate(w / 2, top); x.rotate(this.a);
    new Pen(x, still ? 0 : beat % 3, 1).stroke([[-w * 0.47, 0], [w * 0.47, 0], [w * 0.47, 11], [-w * 0.47, 11]], { sharp: true, close: true, fill: PAPER, w: 2.6 });
    this.figures.forEach((f, i) => {
      const at = (i - (n - 1) / 2) * gap - spare / 2, age = (now - f.born) / 380, up = still || f.landed ? 0 : Math.max(0, 1 - age * age) * (h * 0.7);
      if (!f.landed && age >= 1) { f.landed = true; this.v += (at / w) * 1.1 + (at < 0 ? -0.16 : 0.16); }
      f.draw(x, [at, 1 - up], size, { now, still, poked: !f.landed });
    });
    more(x, this.extra, [((n - 1) / 2) * gap - spare / 2 + size * 0.4, -size * 0.3]);
  }
}

/** From the bar to your table, past all the others. First only drawn, then poured, then on foot. */
export class Walk {
  figures: Figure[] = []; extra = 0; grow = 0; at = 0; speed = 0; step = 0; hop = 0; a = 0; v = 0; stage = 0; started = false; goal: number; c: HTMLCanvasElement; n: number; still: () => boolean;
  constructor(c: HTMLCanvasElement, tableNumber: number, who: Who[], still: () => boolean) { this.c = c; this.n = tableNumber; this.still = still; this.goal = 130 + tableNumber * 330; this.figures = match([], who.slice(0, 5)); this.extra = Math.max(0, who.length - 5); }
  /** 0 new, 1 making, 2 ready, 3 done */
  set(stage: number) { this.stage = stage; if (!this.started) { this.started = true; this.grow = stage > 1 ? 1 : 0; this.at = stage > 2 ? this.goal : 0; this.hop = stage > 2 ? 1 : 0; } }
  tick(now: number, dt: number) {
    const still = this.still(), S = this.stage, to = S < 2 ? 0 : S < 3 ? this.goal - 175 : this.goal, was = this.at, pour = S < 1 ? 0 : 1;
    this.grow = still ? pour : Math.min(pour, this.grow + (dt / (S > 1 ? 0.6 : 7)) * pour); if (S >= 2 && this.grow < 1 && !still) { /* poured before they set off */ } else this.at = still ? to : this.at + Math.sign(to - this.at) * Math.min(Math.abs(to - this.at), dt * (S > 2 ? 620 : 105));
    const pace = Math.abs(this.at - was) / Math.max(dt, 0.001); this.step += dt * Math.min(16, pace * 0.085); const stride = Math.min(1, pace / 90), there = S > 2 && Math.abs(this.at - this.goal) < 1;
    const before = this.hop; this.hop = there ? (still ? 1 : Math.min(1, this.hop + dt / 1.1)) : 0; if (before < 1 && this.hop === 1 && !still) this.v += 0.75; this.v += (-this.a * 190 - this.v * 3) * dt; this.a += this.v * dt; if (still) this.a = 0;

    const { x, w, h } = fit(this.c), floor = h - 16, beat = still ? 0 : Math.floor(now / 110) % 3, n = this.figures.length, big = Math.min(150, h * 0.56, (w * 0.66) / (n * 0.5 + 0.5)), gap = big * 0.58, scale = Math.min(0.92, h / 250), left = this.at - w * (w < 700 ? 0.58 : 0.5), pen = new Pen(x, beat, 1);
    pen.part(90).stroke(Array.from({ length: 14 }, (_, i) => [((i / 13) * 1.1 - 0.05) * w, floor + 3 + wave((i / 13) * 3 + 0.4, 7) * 2] as P), { w: 2.2 });
    // The bar, with a hatch to climb out of
    if (left < 60) { const b = -left - ((n - 1) / 2) * gap - big * 0.42 - 44, H = Math.min(120, h * 0.44); pen.part(91).stroke([[b - 320, floor - H], [b + 40, floor - H], [b + 40, floor], [b - 320, floor]], { sharp: true, close: true, fill: PAPER, w: 3 }).line([b - 316, floor - H + 13], [b + 36, floor - H + 12]); const q: P[] = [[b - 316, floor - H + 20], [b + 34, floor - H + 20], [b + 34, floor - 5], [b - 316, floor - 5]]; pen.part(92).hatch([q], -0.8, 9, 2); x.fillStyle = PAPER; x.fillRect(b - 28, floor - H * 0.62, 60, 32); pen.part(93).stroke([[b - 28, floor - H * 0.62], [b + 32, floor - H * 0.62], [b + 32, floor - H * 0.62 + 32], [b - 28, floor - H * 0.62 + 32]], { sharp: true, close: true, w: 2 }); x.fillStyle = INK; x.font = "800 22px 'Shantell Sans Variable'"; x.textAlign = 'center'; x.fillText('BAR', b + 2, floor - H * 0.62 + 24); }
    const tableAt = (i: number) => 130 + i * 330 - left;
    for (let i = 1; i <= this.n; i++) {
      const tx = tableAt(i), own = i === this.n; if (tx < -180 || tx > w + 180) continue; const spec = TABLES[i - 1], a = own ? this.a : 0, foot = (a > 0 ? 1 : -1) * 96; x.save(); x.translate(tx, floor); x.scale(scale, scale); const p = new Pen(x, beat, 1 / scale); spec.under?.(p.part(8), spec.short * 102); x.translate(foot, 0); x.rotate(a); x.translate(-foot, 0); table(p, 236, 104, spec.short, 13, PAPER); if (!own) spec.prop(p.part(12), 104, 236);
      x.fillStyle = INK; x.font = `800 ${own ? 34 : 26}px 'Shantell Sans Variable'`; x.textAlign = 'center'; x.fillText(String(i), 0, -48); x.restore();
    }
    this.figures.forEach((f, i) => {
      const u = Math.min(1, Math.max(0, this.hop * (1 + n * 0.25) - i * 0.25)), tight = 1 - 0.36 * u, off = (i - (n - 1) / 2) * gap * tight, lift = 104 * scale * u + Math.sin(u * Math.PI) * 46; let y = floor - lift; if (u === 1) y -= Math.sin(this.a) * off;
      f.draw(x, [this.at - left + off, y], big * tight, { now, still, grow: this.grow, stride, step: this.step + i * 1.3, poked: u > 0 && u < 1 });
    });
    more(x, this.extra, [this.at - left + ((n - 1) / 2) * gap * (1 - 0.36 * this.hop) + big * 0.32, floor - 104 * scale * this.hop - big * 0.3]);
  }
}
