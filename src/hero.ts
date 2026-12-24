// One long wobbly table with the café's name standing on it, and a cup that is too full.
import { Pen, INK, PAPER, wave, type P } from './ink.ts';
import { paint, COFFEE } from './stain.ts';
import { letter, table, WORD, WORD_W, GAP, TALL } from './table.ts';

type Drop = { x: number; y: number; vx: number; vy: number; r: number; land: number };
export function hero(canvas: HTMLCanvasElement, box: HTMLElement, calm: () => boolean, landing: () => P, onSpill: () => void) {
  const x = canvas.getContext('2d')!, wash = document.createElement('canvas'); wash.width = wash.height = 480;
  paint(wash, { circles: [[160, 160, 300]], ink: COFFEE, strength: 1.7, seed: 9 }); const coffee = x.createPattern(wash, 'repeat')!; coffee.setTransform(new DOMMatrix().translate(240, 330)); // keep the seam out of the glass
  let W = 1, H = 1, D = 1, tw = 1, th = 1, floor = 1, sx = 1, sy = 1, cupW = 1, cupH = 1, small = false, art: HTMLCanvasElement[][] = [], pad = 24, ink = 0;
  let tilt = 0, spin = 0, slosh = 0, swirl = 0, level = 0.86, lean = 0, press = 0, wait = 0, born = 0, over = true, before = 0;
  const own = WORD.map((_, i) => ({ a: 0, v: 0, k: 150 + (i * 53) % 90 })), drops: Drop[] = [];

  const layout = () => {
    W = box.clientWidth; H = box.clientHeight; D = Math.min(2, devicePixelRatio); small = W < 760; canvas.width = W * D; canvas.height = H * D;
    tw = Math.min(1500, W * (small ? 0.94 : 0.9)); const top = H * (small ? 0.4 : 0.53); floor = H * (small ? 0.965 : 0.95); th = floor - top;
    cupW = small ? 46 : Math.min(112, W * 0.082); cupH = cupW * 1.2; const room = tw * 0.95 - cupW * (small ? 1.35 : 1.75); sx = room / WORD_W; sy = Math.min(sx * (small ? 3.3 : W < H ? 2.3 : 1.6), (top - (small ? 96 : 104)) / TALL);
    const pen = new Pen(null); WORD.forEach((_, i) => letter(pen, i, sx, sy)); ink = pen.used;
    art = WORD.map((g, i) => [0, 1, 2].map((f) => { const c = document.createElement('canvas'); c.width = (g.w * sx + pad * 2) * D; c.height = (TALL * sy + pad * 2) * D; const q = c.getContext('2d')!; q.scale(D, D); q.translate(pad, pad); letter(new Pen(q, f, small ? 0.72 : 1), i, sx, sy); return c; }));
  };
  const kick = (v: number) => { spin += v; };
  const throwCoffee = (dir: number, now: number) => {
    const [lx, ly] = landing(), cx = W / 2 + tw / 2 - cupW * 1.05, cy = floor - th - cupH, n = 9; wait = now + 1500; level = Math.max(0.34, level - 0.42);
    for (let i = 0; i < n; i++) { const t = 0.52 + i * 0.022, tx = lx + (Math.random() - 0.5) * 70, ty = ly + (Math.random() - 0.5) * 40; drops.push({ x: cx + dir * cupW * 0.4, y: cy, vx: (tx - cx) / t, vy: (ty - cy) / t - 0.5 * 2600 * t, r: i ? 3 + Math.random() * 6 : 13, land: now + t * 1000 }); }
    setTimeout(onSpill, 560);
  };

  const frame = (now: number) => {
    const dt = Math.min(0.033, (now - before) / 1000 || 0.016); before = now; if (!over) return; if (!born) born = now;
    const age = (now - born) / 1000, still = calm(), f = still ? 0 : Math.floor(now / 135) % 3, most = small ? 0.05 : 0.036;
    if (!still) for (let k = 0; k < 2; k++) {
      const h = dt / 2, want = lean * most * (0.3 + 0.7 * press), pull = (want - tilt) * 210 - spin * 5.2; spin += pull * h; tilt += spin * h;
      swirl += (-slosh * 95 - swirl * 1.5 - pull * 1.25) * h; slosh += swirl * h;
      for (const o of own) { o.v += ((tilt - o.a) * o.k * 1.6 - o.v * 4.2) * h; o.a += o.v * h; }
    }
    level = Math.min(0.86, level + dt * 0.12); slosh = Math.max(-0.75, Math.min(0.75, slosh));
    if (!still && age > 1.6 && now > wait && level > 0.6 && Math.abs(slosh) > 0.4) throwCoffee(Math.sign(slosh), now);

    x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, W, H); const thick = small ? 0.8 : 1, p = new Pen(x, f, thick);
    p.part(90).stroke([[W * 0.01, floor + 4], [W * 0.3, floor + 1], [W * 0.66, floor + 5], [W * 0.99, floor + 2]], { w: 2.2 });
    // It rocks on whichever foot is down
    const foot = (tilt > 0 ? 1 : -1) * (tw / 2 - tw * 0.08); x.save(); x.translate(W / 2 + foot, floor); x.rotate(tilt); x.translate(-foot, 0);
    table(p, tw, th, -1, small ? 12 : 22, PAPER, false);
    let at = -tw / 2 + tw * 0.025; const reveal = still ? Infinity : age * ink * 0.72; let spent = 0;
    WORD.forEach((g, i) => {
      const w = g.w * sx, a = own[i].a - tilt, side = a > 0 ? w : 0; x.save(); x.translate(at + side, -th); x.rotate(a * 1.5); x.translate(-side, -TALL * sy + 1);
      if (reveal > ink) x.drawImage(art[i][(f + i) % 3], -pad, -pad, w + pad * 2, TALL * sy + pad * 2);
      else { const q = new Pen(x, 0, thick * (small ? 0.9 : 1)); q.budget = reveal - spent; if (q.budget > 0) letter(q, i, sx, sy); const m = new Pen(null); letter(m, i, sx, sy); spent += m.used; }
      x.restore(); at += w + GAP * sx;
    });
    // The glass, and coffee that stays level while the table does not
    const cx = tw / 2 - cupW * 1.05, y0 = -th - 1, half = cupW / 2, wall = (u: number) => half * (0.76 + 0.24 * u), lift = Math.tan(Math.max(-0.7, Math.min(0.7, slosh - tilt))) * half * 0.8;
    x.save(); x.translate(cx, y0); const y1 = -cupH * level, l = wall(level), body: P[] = [[-half * 0.74, -6], [half * 0.74, -6], [l - 2, y1 + lift], [l * 0.4, y1 + lift * 0.5 + wave(now / 130, 2) * slosh * 9], [-l * 0.4, y1 - lift * 0.5 + wave(now / 130, 4) * slosh * 9], [-l + 2, y1 - lift]];
    x.fillStyle = coffee; x.beginPath(); body.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill();
    p.part(95).line(body[5], body[4], body[3], body[2]).stroke([[-half, -cupH], [-half * 0.76, -2], [half * 0.76, -2], [half, -cupH]], { sharp: true, w: 3 }).ring(0, -cupH, half, cupW * 0.09, { w: 2.4 }).stroke([[half * 0.98, -cupH * 0.78], [half * 1.55, -cupH * 0.72], [half * 1.5, -cupH * 0.3], [half * 0.84, -cupH * 0.24]], { w: 3 }).line([-half * 0.62, -cupH * 0.72], [-half * 0.56, -cupH * 0.4]);
    if (Math.abs(slosh) < 0.12) p.part(97).line([-half * 0.3, -cupH * 1.2], [-half * 0.05, -cupH * 1.36], [-half * 0.36, -cupH * 1.52], [-half * 0.1, -cupH * 1.72]).line([half * 0.3, -cupH * 1.24], [half * 0.55, -cupH * 1.4], [half * 0.24, -cupH * 1.58], [half * 0.5, -cupH * 1.8]);
    x.restore(); x.restore();
    // A napkin under the short leg, which has never helped
    const nx = W / 2 - tw / 2 + tw * 0.082; p.part(98).stroke([[nx - 22 * thick, floor], [nx - 20 * thick, floor - th * 0.03], [nx + 22 * thick, floor - th * 0.036], [nx + 24 * thick, floor]], { sharp: true, close: true, fill: PAPER, w: 2 }).stroke([[nx - 18 * thick, floor - th * 0.016], [nx + 20 * thick, floor - th * 0.018]], { w: 1.5 });
    for (let i = drops.length; i--; ) { const d = drops[i]; d.vy += 2600 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (now > d.land) { drops.splice(i, 1); continue; } x.save(); x.translate(d.x, d.y); x.rotate(Math.atan2(d.vy, d.vx)); x.fillStyle = coffee; x.beginPath(); x.ellipse(0, 0, d.r * 1.5, d.r * 0.8, 0, 0, 7); x.fill(); x.strokeStyle = INK; x.lineWidth = 1.6; x.stroke(); x.restore(); }
  };
  layout(); new ResizeObserver(layout).observe(box); new IntersectionObserver(([e]) => { over = e.isIntersecting; }).observe(box);
  return {
    frame, kick,
    lean: (to: number, hard: number) => { lean = to; press = hard; },
    /** A shove that always ends in a spill */
    shove: (dir = Math.random() < 0.5 ? -1 : 1) => { const now = performance.now(); if (calm()) return onSpill(); if (now < wait) return kick(0.8 * dir); level = 0.86; kick(1.5 * dir); setTimeout(() => { if (performance.now() > wait) throwCoffee(1, performance.now()); }, 420); },
  };
}
