// The characters: a stain, and what somebody drew on it. Laid out on a 320 by 320 sheet, standing on y = 292.
import { Pen, PAPER, INK, arc, wave, type P } from './ink.ts';
import { edge, COFFEE, type Circle, type RGB, type Spill } from './stain.ts';

export const GROUND = 292;
export type Mood = { look: P; blink: boolean; t: number; step: number; stride: number; poked: boolean };
export type Cast = Spill & { name: string; says: string[]; draw: (p: Pen, m: Mood) => void; alt?: RGB };
export const CALM: Mood = { look: [0.15, 0.1], blink: false, t: 0, step: 0, stride: 0, poked: false };
const { sin, cos, PI, max, min } = Math;

const random = (seed: number) => { let s = (seed * 9301 + 49297) % 233280; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); };
/** Droplets thrown out around a spill */
export function splat(seed: number, cx: number, cy: number, reach: number, n = 11): Circle[] {
  const r = random(seed); return Array.from({ length: n }, () => { const a = r() * 6.283, d = reach * (1.12 + r() * 0.62), size = 1.6 + r() ** 3 * 9; return [min(306, max(14, cx + cos(a) * d)), min(300, max(14, cy + sin(a) * d * 0.9)), size] as Circle; });
}
/** Walk outwards from a point inside the stain until the paper starts */
export function rim(c: Circle[], x: number, y: number, a: number, inset = 3): P { let d = 0; while (d < 260 && edge(c, x + cos(a) * d, y + sin(a) * d) < -inset) d += 2; return [x + cos(a) * d, y + sin(a) * d]; }

/* ---- eyes ---- */
export function eye(p: Pen, m: Mood, x: number, y: number, r: number, { pupil = 0.44, lid = 0, lash = 0 } = {}) {
  if (m.blink) return p.stroke(arc(x, y - r * 0.2, r, r * 0.55, 0.15, PI - 0.15, 6), { w: 2.8 });
  p.ring(x, y, r, r * 1.05, { fill: PAPER });
  const wide = m.poked ? 0.7 : 1, X = x + m.look[0] * r * 0.45, Y = y + m.look[1] * r * 0.45; p.dot(X, Y, r * pupil * wide); p.dot(X - r * 0.13, Y - r * 0.15, r * 0.12, PAPER);
  if (lid) { const h = y - r + r * 2 * lid; const cap = arc(x, y, r, r * 1.05, PI + Math.asin((y - h) / r) * 1, 2 * PI - Math.asin((y - h) / r) * 1, 10); p.stroke(cap, { fill: PAPER, w: 2, close: true, wob: 0.5 }).hatch([cap], 0.1, 3.4, 1.5); }
  for (let i = 0; i < lash; i++) { const a = -PI / 2 + (i - (lash - 1) / 2) * 0.42; p.line([x + cos(a) * r, y + sin(a) * r], [x + cos(a - 0.12) * r * 1.42, y + sin(a - 0.12) * r * 1.42]); }
  return p;
}
const shut = (p: Pen, x: number, y: number, r: number, colour?: string) => p.stroke(arc(x, y, r, r * 0.6, 0.1, PI - 0.1, 7), { w: 3, colour });

/* ---- mouths ---- */
const smile = (p: Pen, x: number, y: number, w: number, deep = 0.5, colour?: string) => p.stroke(arc(x, y, w, w * deep, 0.12, PI - 0.12, 8), { w: 3, colour });
const grin = (p: Pen, x: number, y: number, w: number, h: number) => { const s: P[] = [[x - w, y], [x - w * 0.5, y + 2], [x + w * 0.5, y + 2], [x + w, y], [x + w * 0.86, y + h * 0.7], [x + w * 0.35, y + h], [x - w * 0.35, y + h], [x - w * 0.86, y + h * 0.7]]; p.stroke(s, { close: true, fill: PAPER, wob: 0.6 }); for (const t of [-0.55, -0.18, 0.2, 0.56]) p.stroke([[x + w * t, y + 2], [x + w * t * 0.95, y + h * (1 - t * t * 0.4)]], { w: 1.8 }); p.stroke([[x - w * 0.9, y + h * 0.48], [x, y + h * 0.56], [x + w * 0.9, y + h * 0.48]], { w: 1.8 }); };
const gape = (p: Pen, x: number, y: number, r: number, tall = 1.2) => p.ring(x, y, r, r * tall, { fill: INK });
const tongue = (p: Pen, x: number, y: number, w: number) => { smile(p, x, y, w, 0.55); p.stroke([[x + w * 0.1, y + w * 0.5], [x + w * 0.12, y + w * 0.95], [x + w * 0.4, y + w * 1.02], [x + w * 0.62, y + w * 0.4]], { fill: PAPER }); p.stroke([[x + w * 0.36, y + w * 0.5], [x + w * 0.36, y + w * 0.78]], { w: 1.8 }); };
const tache = (p: Pen, x: number, y: number, w: number) => { for (const s of [-1, 1]) { const q: P[] = [[x, y], [x + s * w * 0.35, y - w * 0.18], [x + s * w * 0.8, y + w * 0.02], [x + s * w * 1.08, y - w * 0.26], [x + s * w * 0.86, y + w * 0.3], [x + s * w * 0.3, y + w * 0.24]]; p.stroke(q, { close: true, fill: PAPER }).hatch([q], 0.4 * s, 3.6, 1.7); } };

/* ---- legs, feet, arms ---- */
type Foot = 'boot' | 'sneaker' | 'bird' | 'bare' | 'clog';
function foot(p: Pen, x: number, y: number, dir: number, kind: Foot) {
  const q = (a: number, b: number): P => [x + a * dir, y + b];
  if (kind === 'bird') { for (const a of [-0.5, 0.15, 0.8]) p.line(q(0, -5), q(13 * cos(a) + 2, -5 + 8 * sin(a) + 2)); p.line(q(0, -5), q(-7, 0)); return; }
  if (kind === 'bare') { p.stroke([q(-5, -9), q(-8, -2), q(4, 1), q(17, 0), q(19, -5), q(10, -8), q(4, -12)], { fill: PAPER }); for (const a of [11, 14.5, 17.5]) p.stroke([q(a, -5.5), q(a + 0.8, -2)], { w: 1.5 }); return; }
  if (kind === 'boot') { const s = [q(-6, -19), q(-7, 0), q(20, 0), q(21, -6), q(15, -10), q(6, -11), q(5, -19)]; p.stroke(s, { close: true, fill: PAPER, sharp: true }).hatch([s], 0.75 * dir, 4, 1.9); p.stroke([q(-8, 1), q(21, 1)], { w: 3.4 }); return; }
  if (kind === 'clog') { const s = [q(-8, -8), q(-9, 0), q(18, 0), q(22, -6), q(12, -13), q(2, -11)]; p.stroke(s, { close: true, fill: PAPER }); p.dot(...q(9, -7), 1.2); p.dot(...q(4, -6), 1.2); return; }
  p.stroke([q(-6, -14), q(-9, -5), q(-9, 0), q(20, 0), q(21, -5), q(10, -10), q(5, -15)], { fill: PAPER, close: true }); p.stroke([q(-9, -4), q(5, -3.5), q(20, -4)], { w: 1.8 }); p.stroke([q(3, -12), q(8, -8)], { w: 1.6 }); p.stroke([q(6, -13), q(11, -8.5)], { w: 1.6 });
}
type Leg = { x: number; to?: number; dir?: number; bend?: number; kind?: Foot; ground?: number };
export function legs(p: Pen, m: Mood, c: Circle[], from: P, list: Leg[]) {
  list.forEach(({ x, to = x, dir = x < from[0] ? -1 : 1, bend = 5, kind = 'boot', ground = GROUND }, i) => {
    const f = m.step + i * PI * (list.length > 3 ? 0.7 : 1), face = m.stride ? 1 : dir, hop = m.poked ? 10 : 0;
    const fx = to + cos(f) * 15 * m.stride, fy = ground - max(0, sin(f)) * 15 * m.stride - hop, hip: P = [x, rim(c, x, from[1], PI / 2, 5)[1]];
    p.part(20 + i).line(hip, [(x + fx) / 2 + bend * face, (hip[1] + fy) / 2], [fx, fy - 9]); foot(p, fx, fy, face, kind);
  });
}
function hand(p: Pen, x: number, y: number, a: number) { for (const o of [-0.65, 0, 0.6]) p.line([x, y], [x + cos(a + o) * 10, y + sin(a + o) * 10]); }
type Arm = 'wave' | 'hip' | 'down' | 'up' | 'hold' | 'out';
export function arm(p: Pen, m: Mood, c: Circle[], from: P, side: -1 | 1, kind: Arm): P {
  const [x, y] = rim(c, from[0], from[1] + 14, side > 0 ? 0.12 : PI - 0.12, 4), q = (a: number, b: number): P => [x + a * side, y + b], w = kind === 'wave' || m.poked ? sin(m.t * 7) * 0.35 : 0; p.part(side > 0 ? 30 : 32);
  if (m.poked || kind === 'wave') { const e = q(22, 2), h: P = [e[0] + side * sin(0.35 + w) * 32, e[1] - cos(0.35 + w) * 32]; p.line([x, y], e, h); hand(p, h[0], h[1], -PI / 2 + side * (0.35 + w)); return h; }
  if (kind === 'hip') { p.line([x, y], q(25, 9), q(3, 30)); return q(3, 30); }
  if (kind === 'up') { p.line([x, y], q(18, -14), q(20, -40)); hand(p, ...q(20, -40), -PI / 2); return q(20, -40); }
  if (kind === 'hold') { p.line([x, y], q(14, 14), q(30, 2)); return q(30, 2); }
  if (kind === 'out') { p.line([x, y], q(16, 5), q(34, -3)); hand(p, ...q(34, -3), side > 0 ? -0.1 : PI + 0.1); return q(34, -3); }
  p.line([x, y], q(12, 16), q(10, 36)); hand(p, ...q(10, 36), PI / 2); return q(10, 36);
}

/* ---- hats ---- */
type Hat = 'party' | 'bowler' | 'beanie' | 'crown' | 'sprout' | 'tufts' | 'antenna' | 'beret' | 'bow' | 'curl' | 'horns';
export function hat(p: Pen, m: Mood, x: number, y: number, s: number, kind: Hat) {
  const q = (a: number, b: number): P => [x + a * s, y + b * s]; p.part(40);
  if (kind === 'party') { const c = [q(-17, 4), q(4, -44), q(19, 2)]; p.stroke(c, { sharp: true, close: true, fill: PAPER }); p.stroke([q(-11, -9), q(2, -5), q(15, -10)]); p.stroke([q(-5, -23), q(3, -19), q(11, -23)]); for (const a of [0, 1.1, 2.2, 3.3, 4.4, 5.5]) p.stroke([q(4, -45), q(4 + cos(a) * 9, -46 + sin(a) * 9)], { w: 2 }); }
  if (kind === 'bowler') { const c = [q(-19, 0), q(-18, -20), q(0, -29), q(18, -20), q(19, 0)]; p.stroke(c, { fill: PAPER }).hatch([c], -0.8, 4.6, 2); p.stroke([q(-31, -3), q(-16, 3), q(16, 3), q(31, -4)], { w: 4 }); }
  if (kind === 'beanie') { p.stroke([q(-23, 2), q(-21, -21), q(0, -33), q(21, -21), q(23, 2)], { fill: PAPER }); p.stroke([q(-26, -4), q(-26, 7), q(26, 7), q(26, -4)], { close: true, fill: PAPER }); for (const a of [-18, -9, 0, 9, 18]) p.stroke([q(a, -3), q(a, 6)], { w: 1.8 }); p.ring(...q(0, -38), 7 * s, 7 * s, { fill: PAPER }).hatch([arc(...q(0, -38), 7 * s, 7 * s, 0, 6.2)], 0.6, 3, 1.6); }
  if (kind === 'crown') { p.stroke([q(-21, 4), q(-25, -24), q(-11, -10), q(0, -30), q(11, -10), q(25, -24), q(21, 4)], { sharp: true, close: true, fill: PAPER }); for (const [a, b] of [[-25, -28], [0, -35], [25, -28]]) p.dot(...q(a, b), 2.8 * s); p.stroke([q(-20, -2), q(20, -2)], { w: 1.8 }); }
  if (kind === 'sprout') { p.line(q(0, 5), q(1, -8), q(-1, -20)); for (const d of [-1, 1]) { const l = [q(-1, -20), q(d * 12, -34), q(d * 27, -31), q(d * 16, -18)]; p.stroke(l, { close: true, fill: PAPER }); p.stroke([q(d * 3, -21), q(d * 20, -29)], { w: 1.7 }); } }
  if (kind === 'tufts') for (const a of [-1.05, -0.6, -0.18, 0.25, 0.7, 1.1]) { const l = 21 + 7 * wave(a * 9 + p.frame, 3); p.stroke([q(sin(a) * 9, 4), q(sin(a) * l + 3, -cos(a) * l * 0.65), q(sin(a) * l * 1.35 - 2, -cos(a) * l * 1.3)], { sharp: true }); }
  if (kind === 'antenna') for (const d of [-1, 1]) { const o = sin(m.t * 3 + d) * 3; p.line(q(d * 7, 4), q(d * 15, -14), q(d * 14 + o, -34)); p.ring(...q(d * 14 + o, -39), 5 * s, 5 * s, { fill: INK }); }
  if (kind === 'beret') { const c = [q(-25, 3), q(-31, -9), q(-8, -21), q(20, -15), q(25, 3)]; p.stroke(c, { close: true, fill: PAPER }).hatch([c], 0.5, 4.6, 2); p.line(q(-3, -19), q(0, -28)); }
  if (kind === 'bow') { for (const d of [-1, 1]) p.stroke([q(0, -4), q(d * 21, -18), q(d * 23, 8)], { close: true, fill: PAPER }); p.ring(...q(0, -4), 5.5 * s, 6 * s, { fill: INK }); }
  if (kind === 'curl') p.line(q(-3, 5), q(-4, -12), q(7, -22), q(16, -13), q(8, -7), q(3, -14));
  if (kind === 'horns') for (const d of [-1, 1]) p.stroke([q(d * 13, 5), q(d * 21, -9), q(d * 17, -26), q(d * 29, -10), q(d * 26, 7)], { fill: PAPER });
}

/* ---- the regulars: every drink on the menu ---- */
const body = (seed: number, core: Circle[], reach: number, n?: number): Circle[] => [...core, ...splat(seed, core[0][0], core[0][1], reach, n)];
const esp = body(3, [[160, 200, 42], [184, 218, 24], [138, 222, 22]], 66, 13);
const flat = body(8, [[158, 172, 62], [196, 190, 42], [124, 196, 40], [160, 214, 44]], 92);
const capp = body(12, [[160, 190, 60], [130, 214, 36], [194, 212, 38]], 92);
const cold = body(5, [[158, 96, 38], [164, 142, 40], [156, 186, 40], [164, 216, 34]], 104, 9);
const deca = body(21, [[166, 236, 50], [112, 246, 38], [222, 246, 38], [262, 262, 22]], 96, 8);
const matc = body(17, [[160, 164, 58], [160, 214, 52], [128, 236, 30], [194, 236, 30]], 92, 9);
const hibi = body(26, [[160, 138, 62], [130, 162, 36], [192, 166, 34]], 88);
const peas = body(31, [[136, 190, 64], [190, 196, 46], [232, 176, 24], [92, 206, 38]], 96, 9);
const gold = body(35, [[160, 158, 54], [160, 212, 42], [142, 226, 26], [182, 224, 26]], 94, 7);
const choc = body(41, [[160, 128, 54], [160, 200, 66], [122, 216, 38], [200, 216, 38]], 104, 9);

/** id matches src/menu.ts, which has the prices */
export type Seller = Cast & { id: string; size: number };
export const REGULARS: Seller[] = [
  { id: 'espresso', name: 'Espresso', size: 0.8, seed: 3, ink: COFFEE, strength: 2.3, circles: esp, says: ['WHAT', 'Is it Monday? Is it Monday?', 'I can hear colours'],
    draw(p, m) { const j = wave(m.t * 30, 2) * 1.6; hat(p, m, 160, 163, 1, 'tufts'); p.part(1); eye(p, m, 144 + j, 192, 17, { pupil: 0.24 }); p.part(2); eye(p, m, 179 + j, 189, 20, { pupil: 0.22 }); p.part(3); grin(p, 162, 217, 23, 15); legs(p, m, esp, [160, 216], [{ x: 146, to: 128, kind: 'sneaker', bend: -8 }, { x: 180, to: 200, kind: 'sneaker', bend: 8 }]); arm(p, m, esp, [160, 200], -1, 'up'); arm(p, m, esp, [160, 200], 1, 'up'); p.part(50); for (const a of [0, 1, 2]) p.stroke([[78 - a * 4, 232 + a * 14], [96 - a * 3, 232 + a * 14]], { w: 2 }); } },
  { id: 'flat-white', name: 'Flat white', size: 1, seed: 8, ink: COFFEE, strength: 0.72, circles: flat, says: ['Oh, hello you', 'Have you eaten?', 'I brought a spare umbrella'],
    draw(p, m) { p.part(1); eye(p, m, 138, 168, 15); p.part(2); eye(p, m, 180, 168, 15); p.part(3).ring(138, 168, 25, 24).ring(181, 168, 25, 24).line([163, 166], [159, 163], [156, 166]).line([113, 164], [101, 158]).line([206, 164], [217, 158]); p.part(4); smile(p, 161, 200, 17); hat(p, m, 158, 113, 1.05, 'beanie'); legs(p, m, flat, [160, 214], [{ x: 140, kind: 'clog' }, { x: 182, kind: 'clog' }]); arm(p, m, flat, [160, 188], -1, 'hip'); arm(p, m, flat, [160, 188], 1, 'wave'); } },
  { id: 'cappuccino', name: 'Cappuccino', size: 1, seed: 12, ink: COFFEE, strength: 1.15, circles: capp, says: ['Mind the foam', 'It takes me an hour every morning', 'Do not touch the hair'],
    draw(p, m) { const b = sin(m.t * 2) * 2; p.part(5).stroke([[100, 150], [84, 124], [103, 100 + b], [118, 74], [146, 78 + b], [164, 52], [194, 66 + b], [208, 90], [234, 100 + b], [232, 130], [216, 152], [190, 142], [162, 152], [130, 143]], { close: true, fill: PAPER }); p.stroke(arc(130, 112, 17, 14, 2.6, 5.4)).stroke(arc(182, 100, 20, 16, 3, 5.8)).stroke(arc(158, 128, 14, 9, 3.3, 5.9)); for (const [x, y] of [[150, 98], [168, 78], [196, 118], [118, 126], [206, 104], [140, 84]]) p.dot(x, y, 1.7); p.part(1); eye(p, m, 139, 179, 15, { lid: 0.34 }); p.part(2); eye(p, m, 179, 179, 15, { lid: 0.34 }); p.part(3); tache(p, 159, 208, 26); legs(p, m, capp, [160, 216], [{ x: 138 }, { x: 184 }]); arm(p, m, capp, [160, 196], -1, 'hip'); arm(p, m, capp, [160, 196], 1, 'hip'); } },
  { id: 'cold-brew', name: 'Cold brew', size: 1.12, seed: 5, ink: COFFEE, strength: 1.75, circles: cold, says: ['Mm', 'No rush', 'Is it warm in here? No?'],
    draw(p, m) { p.part(1); const g = (x: number): P[] => [[x - 19, 90], [x + 19, 88], [x + 15, 108], [x - 13, 109]]; for (const x of [138, 181]) p.stroke(g(x), { close: true, fill: INK }).stroke([[x - 9, 94], [x - 3, 102]], { w: 2, colour: PAPER }); p.line([155, 92], [164, 91]).line([119, 92], [110, 87]).line([200, 90], [207, 85]); p.part(3).stroke([[150, 128], [163, 130], [176, 124]], { w: 3.2, colour: PAPER }); hat(p, m, 158, 61, 0.9, 'curl'); legs(p, m, cold, [160, 214], [{ x: 150, to: 172, dir: 1, bend: 2, kind: 'boot' }, { x: 172, to: 146, dir: -1, bend: 2, kind: 'boot' }]); arm(p, m, cold, [160, 150], -1, 'hip'); const [x, y] = arm(p, m, cold, [160, 150], 1, 'hold'); p.part(50).stroke([[x, y + 3], [x + 3, y - 20], [x + 25, y - 18], [x + 22, y + 5]], { close: true, sharp: true, fill: PAPER }).stroke([[x + 3, y - 20], [x + 10, y - 27], [x + 32, y - 25], [x + 25, y - 18]], { sharp: true }).stroke([[x + 32, y - 25], [x + 29, y - 3], [x + 22, y + 5]], { sharp: true }); } },
  { id: 'decaf', name: 'Decaf', size: 1.05, seed: 21, ink: COFFEE, strength: 0.95, circles: deca, says: ['Zzz', 'Five more minutes', 'mmf'],
    draw(p, m) { p.part(1); const o = m.poked; if (o) { eye(p, m, 118, 236, 12); p.part(2); eye(p, m, 152, 234, 12); } else { shut(p, 118, 236, 11); shut(p, 152, 234, 11); } p.part(3); gape(p, 136, 256, 5 + sin(m.t * 1.6) * 1.5); p.part(40).stroke([[92, 214], [112, 186], [148, 186], [166, 194], [168, 206], [130, 204]], { close: true, fill: PAPER }).stroke([[112, 186], [84, 170], [62, 188]], {}).stroke([[92, 214], [80, 196], [62, 188]], {}); p.ring(56, 192, 8, 8, { fill: PAPER }); p.stroke([[118, 188], [114, 208]], { w: 2 }).stroke([[142, 186], [142, 204]], { w: 2 }); p.part(20).line([268, 268], [286, 262]); p.stroke([[284, 270], [282, 250], [292, 244], [300, 250], [298, 272]], { close: true, fill: PAPER }); p.line([262, 278], [280, 280]); p.stroke([[278, 288], [278, 270], [288, 264], [296, 270], [294, 289]], { close: true, fill: PAPER }); p.part(50); [0, 1, 2].forEach((i) => { const u = (m.t * 0.3 + i / 3) % 1, x = 186 + u * 44, y = 176 - u * 74, s = 5 + u * 9; if (!o) p.stroke([[x, y], [x + s, y], [x, y + s], [x + s, y + s]], { sharp: true, w: 2.6 }); }); p.part(51).stroke([[186, 282], [226, 288], [262, 284]], { w: 2 }); } },
  { id: 'matcha', name: 'Matcha latte', size: 1, seed: 17, ink: [0.78, 0.4, 1.65], strength: 0.95, circles: matc, says: ['Breathe in', 'I journal now', 'Your aura is a bit brown'],
    draw(p, m) { const f = sin(m.t * 1.5) * 3; p.part(1); if (m.poked) { eye(p, m, 140, 160, 12); p.part(2); eye(p, m, 180, 160, 12); } else { shut(p, 140, 158, 13); shut(p, 180, 158, 13); } p.part(3); smile(p, 160, 180, 12, 0.45); hat(p, m, 160, 106, 1.15, 'sprout'); for (const s of [-1, 1] as const) { const [x, y] = rim(matc, 160, 196, s > 0 ? 0 : PI, 4); p.part(30 + s).line([x, y], [x + s * 24, y + 24], [x + s * 22, y + 48]); p.ring(x + s * 22, y + 53, 5, 5, { fill: PAPER }); } p.part(20).stroke([[104, 256], [84, 272], [112, 288], [170, 284], [206, 276]], { w: 3 }).stroke([[216, 256], [236, 272], [208, 289], [152, 286], [116, 276]], { w: 3 }); foot(p, 200, 288, 1, 'bare'); foot(p, 120, 288, -1, 'bare'); p.part(50); for (const s of [-1, 1]) for (const k of [0, 1]) p.stroke(arc(160, 150 + f, 92 + k * 13, 92 + k * 13, s > 0 ? -0.55 : PI - 0.02, s > 0 ? 0.02 : PI + 0.55, 6), { w: 2 }); } },
  { id: 'hibiscus', name: 'Iced hibiscus', size: 1.08, seed: 26, ink: [0.14, 1.5, 0.72], strength: 0.85, circles: hibi, says: ['Darling, NO', 'I was told there would be ice', 'Ta-daaa'],
    draw(p, m) { p.part(20); [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].forEach((k, i) => { const x = 160 + k * 19, y = rim(hibi, x, 150, PI / 2, 6)[1], w = sin(m.t * 3 + i * 1.3) * 9, out = k * 17; p.line([x, y], [x + out * 0.6 + w, y + 28], [x + out * 1.3 - w, y + 60], [x + out * 1.9 + w * 0.6, GROUND - 14 - (i % 2) * 7], [x + out * 2.2 + 9 * Math.sign(k), GROUND - 22 - (i % 2) * 7]); for (const u of [0.35, 0.62]) p.ring(x + out * u * 1.6, y + 78 * u, 2.6, 2.6); }); p.part(1); eye(p, m, 140, 134, 15, { lash: 4, lid: 0.22 }); p.part(2); eye(p, m, 184, 132, 15, { lash: 4, lid: 0.22 }); p.part(3).stroke([[148, 166], [157, 160], [163, 164], [169, 160], [179, 165], [164, 175]], { close: true, fill: INK }); p.part(40); for (let i = 0; i < 5; i++) { const a = i * 1.257 - 0.4; p.ring(114 + cos(a) * 13, 88 + sin(a) * 13, 9.5, 9.5, { fill: PAPER }); } p.ring(114, 88, 6, 6, { fill: INK }); arm(p, m, hibi, [160, 130], 1, 'wave'); } },
  { id: 'pea-fizz', name: 'Butterfly pea fizz', size: 1.15, seed: 31, ink: [0.72, 1.12, 0.3], alt: [0.16, 1.15, 0.42], strength: 0.95, circles: peas, says: ['It’s only chemistry', 'Do it again', 'Lemon!'],
    draw(p, m) { p.part(1); eye(p, m, 104, 186, 11); p.part(3).line([74, 206], [92, 215], [116, 210]); for (const x of [122, 137, 152]) p.stroke([[x, 240], [x + 8, 227]], { w: 2 }); p.stroke([[84, 226], [118, 232], [160, 224], [190, 226]], { w: 2 }); const f = sin(m.t * 2.4) * 7; p.part(4).stroke([[142, 214], [156, 240 + f], [178, 246 + f], [172, 218]], { fill: PAPER }); p.part(5).stroke([[246, 172], [262, 150 + f], [258, 126 + f], [280, 138 + f], [300, 122 + f], [298, 150 + f], [268, 172 + f * 0.4], [250, 188]], { fill: PAPER }); p.line([264, 158 + f], [272, 142 + f]).line([272, 160 + f], [288, 140 + f]); p.part(40); for (const s of [-1, -0.4, 0.4, 1]) p.line([132, 124], [132 + s * 9, 96], [132 + s * 27, 84 + Math.abs(s) * 11], [132 + s * 34, 100 + Math.abs(s) * 6]); p.part(50); [0, 1, 2, 3].forEach((i) => { const x = 60 + i * 56; p.stroke([[x, 280], [x + 14, 273], [x + 28, 280], [x + 42, 274]], { w: 2 }); }); } },
  { id: 'golden-milk', name: 'Golden milk', size: 1, seed: 35, ink: [0.05, 0.44, 1.9], strength: 0.95, circles: gold, says: ['Rrrr', 'Rawr. Sorry', 'I have been practising'],
    draw(p, m) { p.part(5); for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + 0.1, [x, y] = [160 + cos(a) * 49, 156 + sin(a) * 47], l = 26 + (i % 2) * 10; p.stroke([[x, y], [x + cos(a + 0.2) * l * 0.6, y + sin(a + 0.2) * l * 0.6], [x + cos(a - 0.06) * l, y + sin(a - 0.06) * l]], {}); } p.part(1); eye(p, m, 142, 146, 12); p.part(2); eye(p, m, 178, 146, 12); p.part(3).stroke([[153, 164], [160, 170], [168, 164]], { close: true, fill: INK }); if (m.poked) { gape(p, 160, 187, 13, 0.95); p.stroke([[152, 178], [155, 185], [158, 178]], { fill: PAPER, w: 1.5 }); p.stroke([[163, 178], [166, 185], [169, 178]], { fill: PAPER, w: 1.5 }); } else p.line([146, 176], [153, 182], [160, 172], [168, 182], [175, 176]); for (const s of [-1, 1]) for (const k of [0, 1]) p.stroke([[160 + s * 16, 168 + k * 5], [160 + s * 40, 164 + k * 9]], { w: 1.8 }); const f = sin(m.t * 3) * 8; p.part(6).line([200, 224], [232, 232], [246, 206], [240 + f, 184]); p.stroke([[240 + f, 188], [230 + f, 172], [242 + f, 160], [252 + f, 174]], { close: true, fill: PAPER }).hatch([[[240 + f, 188], [230 + f, 172], [242 + f, 160], [252 + f, 174]]], 0.8, 3.5, 1.7); legs(p, m, gold, [160, 226], [{ x: 144, kind: 'bare' }, { x: 178, kind: 'bare' }]); } },
  { id: 'hot-chocolate', name: 'Hot chocolate', size: 1.18, seed: 41, ink: [0.5, 0.95, 1.45], strength: 1.35, circles: choc, says: ['Bring it in', 'Group hug?', 'You can keep the marshmallow'],
    draw(p, m) { p.part(5); for (const s of [-1, 1]) { p.ring(160 + s * 44, 82, 17, 17, { fill: PAPER }); p.hatch([arc(160 + s * 44, 82, 9, 9, 0, 6.2)], 0.7, 3.6, 1.8); } p.part(1); eye(p, m, 141, 118, 11); p.part(2); eye(p, m, 180, 118, 11); p.part(3).ring(160, 146, 22, 17, { fill: PAPER }); p.stroke([[153, 137], [160, 144], [168, 137]], { close: true, fill: INK }).line([160, 144], [160, 151]); smile(p, 160, 149, 9, 0.6); p.part(4).ring(160, 216, 36, 34, { w: 2 }); p.stroke([[157, 212], [163, 219]], { w: 2 }).stroke([[163, 212], [157, 219]], { w: 2 }); legs(p, m, choc, [160, 230], [{ x: 134, kind: 'bare' }, { x: 186, kind: 'bare' }]); arm(p, m, choc, [160, 172], -1, 'out'); const [x, y] = arm(p, m, choc, [160, 172], 1, 'hold'); p.part(50).stroke([[x - 2, y - 4], [x, y - 25], [x + 26, y - 25], [x + 27, y - 4], [x + 12, y + 1]], { close: true, fill: PAPER }).stroke([[x, y - 22], [x + 13, y - 17], [x + 26, y - 22]], { w: 2 }); } },
];

/* ---- crumbs: the food ---- */
const loaf = body(52, [[160, 176, 52], [124, 152, 36], [196, 152, 36], [126, 218, 36], [194, 218, 36], [160, 226, 40]], 96, 9);
const melt = body(57, [[160, 104, 28], [138, 150, 34], [182, 150, 34], [112, 210, 34], [160, 208, 46], [208, 210, 34]], 100, 8);
const moon = body(63, [[160, 150, 42], [122, 158, 38], [198, 158, 38], [92, 190, 32], [228, 190, 32], [78, 224, 22], [242, 224, 22]], 104, 9);
const what = body(68, [[160, 190, 58], [122, 206, 40], [198, 206, 40], [160, 156, 46]], 92, 9);
const mitt = (p: Pen, x: number, y: number, s: number) => { const q: P[] = [[x - 9, y + 14], [x - 13, y - 8], [x - 4, y - 21], [x + 8, y - 19], [x + 11, y - 4], [x + s * 21, y - 9], [x + s * 23, y + 1], [x + 10, y + 13]]; p.stroke(q, { close: true, fill: PAPER }).hatch([q], 0.7 * s, 5, 1.7).stroke([[x - 12, y + 15], [x + 12, y + 15]], { w: 3 }); };
export const CRUMBS: Seller[] = [
  { id: 'banana-bread', name: 'Banana bread', size: 1, seed: 52, ink: [0.22, 0.62, 1.35], strength: 0.95, circles: loaf, says: ['I’m practically a cake', 'Fresh? I’m from this morning', 'More butter'],
    draw(p, m) { p.part(5).stroke([[128, 128], [136, 104], [186, 100], [196, 126], [190, 142], [180, 134], [172, 158], [162, 140], [146, 146], [136, 136]], { close: true, fill: PAPER }).line([142, 114], [178, 111]); p.part(1); eye(p, m, 140, 178, 13, { lid: 0.3 }); p.part(2); eye(p, m, 178, 178, 13, { lid: 0.3 }); p.part(3); smile(p, 159, 203, 16, 0.45); for (const [x, y] of [[112, 206], [206, 200], [128, 234], [186, 236], [116, 164]]) p.dot(x, y, 2); legs(p, m, loaf, [160, 220], [{ x: 138, kind: 'clog' }, { x: 182, kind: 'clog' }]); arm(p, m, loaf, [160, 190], -1, 'hip'); const [x, y] = arm(p, m, loaf, [160, 190], 1, 'hold'); p.part(50).stroke([[x - 6, y - 2], [x + 4, y - 14], [x + 9, y - 34], [x + 16, y - 36], [x + 19, y - 14], [x + 8, y + 4]], { close: true, fill: PAPER }).line([x + 12, y - 34], [x + 12, y - 41]); } },
  { id: 'toastie', name: 'Cheese toastie', size: 1.02, seed: 57, ink: [0.1, 0.62, 1.7], strength: 0.95, circles: melt, says: ['Hot! Hot! Hot!', 'You’ve got some on your sleeve', 'No, the other sleeve'],
    draw(p, m) { p.part(5); for (const [a, b] of [[[128, 126], [184, 96]], [[108, 176], [130, 164]], [[196, 164], [212, 178]]] as P[][]) p.stroke([a, b], { w: 2 }).stroke([[a[0] - 2, a[1] + 8], [b[0] + 2, b[1] + 8]], { w: 2 }); p.part(1); eye(p, m, 141, 158, 15); p.part(2); eye(p, m, 179, 155, 19); p.part(3); tongue(p, 160, 188, 21); p.part(6); for (const [x, l] of [[98, 22], [118, 34], [204, 28], [222, 15]]) { const y = rim(melt, x, 210, PI / 2, 5)[1], s = sin(m.t * 1.4 + x) * 3; p.stroke([[x - 5, y - 3], [x - 3, y + l * 0.6], [x, y + l + s], [x + 4, y + l * 0.6], [x + 5, y - 3]], { fill: PAPER }); } legs(p, m, melt, [160, 216], [{ x: 144, kind: 'sneaker' }, { x: 178, kind: 'sneaker' }]); arm(p, m, melt, [160, 180], -1, 'up'); arm(p, m, melt, [160, 180], 1, 'up'); } },
  { id: 'croissant', name: 'Almond croissant', size: 1.05, seed: 63, ink: [0.2, 0.58, 1.5], strength: 1.05, circles: moon, says: ['Bof', 'I am not a “cross-ant”', 'Touch nothing'],
    draw(p, m) { p.part(5).stroke([[116, 124], [108, 158], [118, 188]], { w: 2.2 }).stroke([[206, 124], [214, 158], [204, 188]], { w: 2.2 }).stroke([[78, 160], [88, 186], [106, 204]], { w: 2.2 }).stroke([[244, 160], [234, 186], [216, 204]], { w: 2.2 }); p.part(1); eye(p, m, 143, 150, 13, { lid: 0.4 }); p.part(2); eye(p, m, 178, 150, 13, { lid: 0.4 }); p.part(3).ring(178, 150, 20, 20).line([196, 160], [203, 178], [199, 198]); tache(p, 160, 176, 19); hat(p, m, 154, 112, 1, 'beret'); p.part(6); for (const [x, y, a] of [[98, 142, 0.6], [222, 142, -0.6], [92, 210, 1.2], [230, 212, -1.2]]) p.stroke(arc(x, y, 9, 4.5, a, a + 6.28, 8).map(([u, v]) => [x + (u - x) * cos(a) - (v - y) * sin(a), y + (u - x) * sin(a) + (v - y) * cos(a)] as P), { close: true, fill: PAPER, w: 1.8 }); legs(p, m, moon, [160, 214], [{ x: 80, to: 84 }, { x: 240, to: 236 }]); } },
  { id: 'oven', name: 'Fresh from the oven', size: 1, seed: 68, ink: [0.36, 0.8, 1.5], strength: 1.1, circles: what, says: ['Guess', 'Colder. Warmer. HOT', 'Even I don’t know'],
    draw(p, m) { p.part(1); eye(p, m, 136, 160, 14); p.part(2); eye(p, m, 184, 160, 14); p.part(3); gape(p, 160, 182, 6); p.part(4).stroke([[144, 210], [150, 199], [165, 198], [173, 208], [166, 219], [159, 225], [159, 234]], { w: 4 }).dot(159, 244, 3); legs(p, m, what, [160, 216], [{ x: 138, kind: 'bare' }, { x: 184, kind: 'bare' }]); for (const s of [-1, 1] as const) { const [x, y] = rim(what, 160, 204, s > 0 ? 0 : PI, 4), w = m.poked ? sin(m.t * 9) * 8 : 0; p.part(31 + s).line([x, y], [x + s * 20, y + 4], [x + s * 26, y - 22 + w]); mitt(p, x + s * 27, y - 36 + w, -s); } p.part(50); for (const x of [130, 160, 190]) { const o = sin(m.t * 2 + x) * 4; p.line([x, 98], [x + 7 + o, 86], [x - 4 + o, 72], [x + 5, 56]); } } },
];
/** Everybody on the menu, by id */
export const CAST: Record<string, Seller> = Object.fromEntries([...REGULARS, ...CRUMBS].map((c) => [c.id, c]));

/* ---- anybody's spill ---- */
const FIRST = ['Small', 'Big', 'Uncle', 'Captain', 'Lady', 'Professor', 'Little', 'Sir', 'Damp', 'Auntie', 'Doctor', 'Young'];
const LAST = ['Kevin', 'Splosh', 'Dribble', 'Puddle', 'Mo', 'Drip', 'Blot', 'Gloop', 'Pip', 'Oops', 'Spatter', 'Bean', 'Tilda', 'Noodle'];
export function spill(seed: number): Cast {
  const r = random(seed * 7 + 13), pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)], R = 50 + r() * 14, cx = 160, cy = 152 + r() * 26;
  const core: Circle[] = [[cx, cy, R]]; const lumps = 3 + Math.floor(r() * 3), turn = r() * 6.28;
  for (let i = 0; i < lumps; i++) { const a = turn + (i / lumps) * 6.283 + (r() - 0.5) * 0.7, d = R * (0.62 + r() * 0.4), s = R * (0.42 + r() * 0.32); core.push([cx + cos(a) * d, min(236 - s * 0.6, cy + sin(a) * d * 0.85), s]); }
  const circles = [...core, ...splat(seed + 5, cx, cy, R * 1.5, 13)], eyes = pick([1, 2, 2, 2, 2, 3]), er = 14 + r() * 6, odd = r() * 5, lid = pick([0, 0, 0, 0.3]), lash = pick([0, 0, 0, 3]);
  const mouth = pick(['smile', 'grin', 'gape', 'tongue', 'tache', 'smile'] as const), top = pick(['party', 'bowler', 'beanie', 'crown', 'sprout', 'tufts', 'antenna', 'beret', 'bow', 'curl', 'horns'] as const), shoe = pick(['boot', 'sneaker', 'bird', 'bare', 'clog'] as const), n = pick([2, 2, 2, 3, 4]), left = pick(['hip', 'down', 'up', 'out'] as const), right = pick(['wave', 'wave', 'hip', 'out'] as const), hx = cx + (r() - 0.5) * 24;
  const crown = rim(core, hx, cy, -PI / 2, 5), eyeY = cy - R * 0.2, my = cy + R * 0.36;
  return { name: `${pick(FIRST)} ${pick(LAST)}`, seed: seed % 50, ink: COFFEE, strength: 0.85 + r() * 0.4, circles, says: ['Hello!', 'Was that on purpose?', 'Do that again'],
    draw(p, m) {
      if (eyes === 1) { p.part(1); eye(p, m, cx, eyeY, er * 1.45, { lid, lash }); }
      else for (let i = 0; i < eyes; i++) { p.part(1 + i); eye(p, m, cx + (i - (eyes - 1) / 2) * er * 2.35, eyeY + (i === 1 && eyes === 3 ? -7 : 0), er + (i % 2 ? odd : 0), { lid, lash }); }
      p.part(6); if (mouth === 'smile') smile(p, cx, my, R * 0.34); if (mouth === 'grin') grin(p, cx, my - 2, R * 0.4, 15); if (mouth === 'gape') gape(p, cx, my + 5, 8); if (mouth === 'tongue') tongue(p, cx, my, R * 0.32); if (mouth === 'tache') tache(p, cx, my + 2, R * 0.42);
      legs(p, m, core, [cx, cy], Array.from({ length: n }, (_, i) => { const x = cx + (i - (n - 1) / 2) * (n > 2 ? 24 : 38); return { x, to: x + (i - (n - 1) / 2) * 5, kind: shoe }; }));
      arm(p, m, core, [cx, cy], -1, left); arm(p, m, core, [cx, cy], 1, right); hat(p, m, crown[0], crown[1], 1, top);
    } };
}
/** How much ink a drawing takes, so it can be drawn on at an even speed */
export const inkOf = (c: Cast) => { const p = new Pen(null); c.draw(p, CALM); return p.used; };
