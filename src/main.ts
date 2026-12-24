import '@fontsource-variable/shantell-sans/full.css';
import './base.css';
import './style.css';
import { hero } from './hero.ts';
import { Doodle, pointer } from './doodle.ts';
import { REGULARS, spill, type Cast } from './cast.ts';
import { Pen, INK, PAPER } from './ink.ts';
import { paint, COFFEE } from './stain.ts';
import { Wobbler } from './table.ts';
import { MENU, SEATS } from './menu.ts';
import { api } from './page.ts';

const $ = <T extends HTMLElement>(q: string) => document.querySelector<T>(q)!;
const quiet = matchMedia('(prefers-reduced-motion: reduce)'), still = () => quiet.matches, touch = matchMedia('(hover: none)');
const all: Doodle[] = [], clamp = (n: number) => Math.min(1, Math.max(0, n));

/* ---- your spills ---- */
const slots = $('#slots'), who = $('#who'), save = $('#save'); let mine: Cast | null = null, count = 0, pal: Doodle | null = null, turn = 0;
const spots = () => (innerWidth < 1240 ? 1 : 2);
const seat = (n: number) => { let s = slots.children[n] as HTMLElement | undefined; while (!s) { slots.append(Object.assign(document.createElement('div'), { className: 'slot' })); s = slots.children[n] as HTMLElement | undefined; } return s; };
const swap = (el: HTMLElement, cast: Cast) => { const old = all.findIndex((d) => d.el === el); if (old >= 0) all.splice(old, 1)[0].off(); el.replaceChildren(); const d = new Doodle(el, cast, still); all.push(d); return d; };
const spilled = () => {
  mine = spill(Math.floor(Math.random() * 9000) + 1); const s = seat(turn++ % spots()); swap(s, mine);
  const label = Object.assign(document.createElement('p'), { className: 'tag', textContent: mine.name }); s.append(label);
  count++; who.textContent = count === 1 ? `Meet ${mine.name}.` : `That’s ${mine.name}. Spill number ${count}.`;
  pal = swap($('#pal'), mine); pal.began = 1; swap($('#mine'), mine); // pal: already drawn by the time it walks in
  $('#mine-name').textContent = mine.name;
  $('#mine-note').textContent = `Spilled at Rickety, ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}`; save.textContent = `Keep ${mine.name}`;
};
const top = $('#top'), table1 = hero($<HTMLCanvasElement>('#hero'), top, still, () => { const s = seat(turn % spots()), b = s.getBoundingClientRect(), t = top.getBoundingClientRect(); return [b.left - t.left + b.width / 2, b.top - t.top + b.height * 0.5]; }, spilled);
$('#lean').addEventListener('click', () => table1.shove());
// A click, not a press: a finger that is only scrolling past should not spill anything
top.addEventListener('click', (e) => { if (!(e.target as Element).closest('a,button')) table1.shove(e.clientX < innerWidth / 2 ? -1 : 1); });
const leanTo = (e: PointerEvent, hard: number) => table1.lean(Math.max(-1, Math.min(1, ((e.clientX - innerWidth / 2) / innerWidth) * 2.6)), hard);
let held = false;
addEventListener('pointermove', (e) => { pointer.at = [e.clientX, e.clientY]; if (e.pointerType === 'mouse' || held) leanTo(e, held ? 1 : 0); }, { passive: true });
top.addEventListener('pointerdown', (e) => { if ((e.target as Element).closest('a,button')) return; held = true; pointer.at = [e.clientX, e.clientY]; leanTo(e, 1); table1.kick(((e.clientX - innerWidth / 2) / innerWidth) * 2.4); });
for (const n of ['pointerup', 'pointercancel'] as const) addEventListener(n, () => { if (held) { held = false; table1.lean(0, 0); } if (touch.matches) pointer.at = null; });
document.addEventListener('pointerleave', () => { pointer.at = null; table1.lean(0, 0); });

/* ---- the first one, drawn by scrolling ---- */
const story = $('#story'), first = new Doodle($('#first'), { ...REGULARS[1], circles: REGULARS[1].circles }, still, true), steps = [...story.querySelectorAll('li')]; all.push(first);

/* ---- the menu ---- */
const cast = $('#cast');
REGULARS.forEach((r, i) => {
  const li = document.createElement('li'), { note, price } = MENU.find((m) => m.id === r.id)!; li.style.setProperty('--size', String(r.size));
  li.innerHTML = `<button type="button" class="face" aria-label="Poke the ${r.name.toLowerCase()}"></button><p class="say" role="status"></p><h3>${r.name}</h3><p>${note}</p><b>₹${price}</b>`;
  cast.append(li); const b = li.querySelector<HTMLElement>('button')!, say = li.querySelector<HTMLElement>('.say')!, d = new Doodle(b, r, still); all.push(d); let n = i, timer = 0;
  b.addEventListener('click', () => { d.poke(); say.textContent = r.says[n++ % r.says.length]; say.classList.add('on'); clearTimeout(timer); timer = window.setTimeout(() => say.classList.remove('on'), 2400); });
});

$('#crumbs').innerHTML = MENU.filter((m) => m.kind === 'crumb').map((m) => `<li><span>${m.name}</span><b>₹${m.price}</b></li>`).join('');

/* ---- ordering, if the server is there (the site also works as plain files) ---- */
api<{ demo?: { table: number; path: string } }>('/menu').then(({ demo }) => {
  if (!demo) return; for (const a of document.querySelectorAll<HTMLAnchorElement>('a.order')) { a.href = demo.path; a.hidden = false; }
  $('.sit span').textContent = `You’ll be at table ${demo.table}. In the café, the code on your table does this.`; $('.sit').hidden = false;
}, () => {});

/* ---- the six tables ---- */
const wobblers = SEATS.map(([name, note, seats], i) => {
  const li = document.createElement('li'); li.innerHTML = `<button type="button" aria-label="Wobble table ${i + 1}"><canvas aria-hidden="true"></canvas></button><h3><i>${i + 1}</i>${name}</h3><p>${note} <span>${seats}.</span></p>`; $('#six').append(li);
  return new Wobbler(li.querySelector('button')!, i, still);
});

/* ---- a clock with a gap in it ---- */
const clock = $<HTMLCanvasElement>('#clock'), ring = document.createElement('canvas'); let clockSeen = false, clockBeat = -1; new IntersectionObserver(([e]) => { clockSeen = e.isIntersecting; }).observe(clock);
const tellTime = (now: number) => {
  const beat = still() ? Math.floor(now / 60000) : Math.floor(now / 140); if (!clockSeen || beat === clockBeat) return; clockBeat = beat; const s = Math.round(clock.clientWidth * Math.min(2, devicePixelRatio));
  if (clock.width !== s) { clock.width = clock.height = ring.width = ring.height = s; paint(ring, { circles: [[262, 66, 8], [282, 84, 3], [52, 250, 5], [40, 236, 2.5]], ink: COFFEE, strength: 1.5, seed: 14, ring: [160, 160, 118, 7, Math.PI, (Math.PI * 4) / 3] }); }
  const x = clock.getContext('2d')!, k = s / 320, p = new Pen(x, still() ? 0 : beat % 3, Math.max(0.8, Math.min(1.3, 320 / clock.clientWidth))), d = new Date(), m = d.getMinutes(), h = d.getHours() % 12; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, s, s); x.drawImage(ring, 0, 0); x.setTransform(k, 0, 0, k, 0, 0);
  x.fillStyle = INK; x.font = "700 21px 'Shantell Sans Variable'"; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; x.fillText(String(i), 160 + Math.sin(a) * 91, 161 - Math.cos(a) * 91); }
  const hand = (a: number, l: number, w: number) => p.stroke([[160 - Math.sin(a) * 12, 160 + Math.cos(a) * 12], [160 + Math.sin(a) * l, 160 - Math.cos(a) * l]], { w }); p.part(1); hand(((h + m / 60) / 12) * Math.PI * 2, 48, 5); hand((m / 60) * Math.PI * 2, 72, 3.4); p.dot(160, 160, 5);
  x.font = "700 19px 'Shantell Sans Variable'"; x.fillText('zzz', 98, 262);
};

/* ---- take it home ---- */
save.addEventListener('click', async () => {
  if (!mine) { scrollTo({ top: 0 }); setTimeout(() => table1.shove(), still() ? 0 : 900); return; }
  await document.fonts.ready; const c = document.createElement('canvas'); c.width = 1000; c.height = 1240; const x = c.getContext('2d')!, a = document.createElement('canvas'); a.width = a.height = 900; paint(a, mine);
  x.fillStyle = PAPER; x.fillRect(0, 0, 1000, 1240); x.drawImage(a, 50, 60); x.save(); x.translate(50, 60); x.scale(900 / 320, 900 / 320); mine.draw(new Pen(x, 0, 0.85), { look: [0.1, 0.1], blink: false, t: 0.4, step: 0, stride: 0, poked: false }); x.restore();
  x.fillStyle = INK; x.textAlign = 'center'; x.font = "800 82px 'Shantell Sans Variable'"; x.fillText(mine.name, 500, 1070); x.font = "500 32px 'Shantell Sans Variable'"; x.fillText($('#mine-note').textContent!, 500, 1140);
  const l = document.createElement('a'); l.download = `${mine.name.toLowerCase().replace(' ', '-')}.png`; l.href = c.toDataURL('image/png'); l.click();
});

/* ---- everything moves from here ---- */
let before = performance.now(), lastY = scrollY, palX = 1, speed = 0;
const tick = (now: number) => {
  const dt = Math.min(0.033, (now - before) / 1000); before = now; const y = scrollY, vh = innerHeight; table1.frame(now);
  const s = story.getBoundingClientRect(), p = clamp(-s.top / (s.height - vh)), near = clamp((vh * 0.75 - s.top) / (vh * 0.75));
  if (!still()) { first.grow = clamp(near * 0.75 + p * 1.6); first.reveal = clamp((p - 0.3) / 0.5); } else if (s.top < vh) first.grow = first.reveal = 1;
  const at = p < 0.3 ? 0 : p < 0.72 ? 1 : 2; steps.forEach((li, i) => li.classList.toggle('on', still() || i === at));
  // Your spill walks along the bottom of the window while you read
  if (pal) {
    const home = $('#visit').getBoundingClientRect().top < vh * 0.55, blue = $('#tables').getBoundingClientRect(), away = y < top.offsetHeight * 0.75 || home || (blue.top < vh && blue.bottom > vh * 0.8) || innerWidth < 760 || (innerWidth < 1100 && $('#menu').getBoundingClientRect().top < vh) || still(), to = away ? 1 : 0, was = palX; palX += (to - palX) * (1 - Math.exp(-dt * 2.6)); speed += (Math.abs(y - lastY) - speed) * 0.12;
    const walk = Math.min(1, Math.abs(palX - was) * 160 + speed * 0.06); pal.stride = walk < 0.05 ? 0 : walk; pal.step += dt * (5 + 6 * walk) * (walk > 0.05 ? 1 : 0); pal.el.style.transform = `translateX(${palX * 125}%)`; pal.el.style.visibility = palX > 0.985 ? 'hidden' : '';
  }
  lastY = y; for (const d of all) d.tick(now); for (const w of wobblers) w.tick(now, dt); tellTime(now); document.documentElement.classList.toggle('past', y > top.offsetHeight * 0.6); requestAnimationFrame(tick);
};
seat(0); document.fonts.load("700 20px 'Shantell Sans Variable'").finally(() => { clockBeat = -1; }); requestAnimationFrame(tick);
// Nobody has touched it yet, so it wobbles by itself. That is the whole problem with these tables.
setTimeout(() => { if (!count && scrollY < innerHeight * 0.4) table1.shove(); }, still() ? 0 : 2600);
