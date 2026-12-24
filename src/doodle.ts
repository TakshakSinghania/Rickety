// A character on the page: a stain that spreads, then a drawing that gets drawn on it.
import { Pen, wave, type P } from './ink.ts';
import { paint, UNIT } from './stain.ts';
import { inkOf, CALM, type Cast } from './cast.ts';

export const pointer: { at: P | null } = { at: null };
export class Doodle {
  stain = document.createElement('canvas'); ink = document.createElement('canvas'); total: number;
  grow = 0; reveal = 0; began = 0; step = 0; stride = 0; poked = 0; seen = false; last = -1; painted = -1; size = 0; cast: Cast; lemon = false; off: () => void; private phase = Math.random() * 100;
  /** hand: something else (the scroll) decides how finished it is */
  constructor(public el: HTMLElement, cast: Cast, private still: () => boolean, private hand = false) {
    this.cast = cast; this.total = inkOf(cast); this.stain.className = 'stain'; el.append(this.stain, this.ink); for (const c of [this.stain, this.ink]) c.setAttribute('aria-hidden', 'true');
    const size = new ResizeObserver(() => this.fit()), view = new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; }, { rootMargin: '-6% 0px' });
    size.observe(el); view.observe(el); this.off = () => { size.disconnect(); view.disconnect(); }; this.fit();
  }
  fit() { const s = Math.round(this.el.clientWidth * Math.min(2, devicePixelRatio)); if (!s || s === this.size) return; this.size = s; for (const c of [this.stain, this.ink]) c.width = c.height = s; this.painted = this.last = -1; }
  tick(now: number) {
    if (!this.seen || !this.size) return; if (!this.began) this.began = now;
    const age = (now - this.began) / 1000;
    if (this.still()) this.grow = this.reveal = this.hand ? Math.max(this.grow, 1) : 1; else if (!this.hand) { this.grow = 1 - (1 - Math.min(1, age / 1.3)) ** 3; this.reveal = Math.min(1, Math.max(0, (age - 0.75) / 1.5)); }
    if (this.grow !== this.painted) { paint(this.stain, this.lemon && this.cast.alt ? { ...this.cast, ink: this.cast.alt } : this.cast, this.grow); this.painted = this.grow; }
    const beat = this.still() ? 0 : Math.floor(now / 110); if (beat === this.last && !(this.reveal < 1)) return; this.last = beat; this.draw(now, beat);
  }
  draw(now: number, beat: number) {
    const x = this.ink.getContext('2d')!, k = this.size / UNIT, css = this.size / Math.min(2, devicePixelRatio) / UNIT, t = now / 1000 + this.phase;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, this.size, this.size); if (this.reveal <= 0) return; x.setTransform(k, 0, 0, k, 0, 0);
    let look: P = [wave(t * 0.5, 3) * 0.8, wave(t * 0.4, 8) * 0.5];
    if (pointer.at) { const b = this.el.getBoundingClientRect(), dx = pointer.at[0] - b.left - b.width / 2, dy = pointer.at[1] - b.top - b.height / 2, d = Math.hypot(dx, dy) + 90; look = [dx / d, dy / d]; }
    const p = new Pen(x, beat % 3, Math.min(1.35, Math.max(0.72, 0.95 / css))); p.budget = this.reveal >= 1 ? Infinity : this.reveal * this.total;
    this.cast.draw(p, this.still() ? CALM : { look, blink: this.reveal >= 1 && wave(t * 1.7, 5) > 0.9, t, step: this.step, stride: this.stride, poked: now < this.poked });
  }
  poke() { this.poked = performance.now() + 1100; this.last = -1; if (this.cast.alt) { this.lemon = !this.lemon; this.painted = -1; } if (!this.still()) this.el.animate([{ transform: 'none' }, { transform: 'scale(1.08,.88)', offset: 0.16 }, { transform: 'translateY(-11%) scale(.95,1.07)', offset: 0.45 }, { transform: 'scale(1.06,.93)', offset: 0.76 }, { transform: 'none' }], { duration: 620, easing: 'ease-out' }); }
}
