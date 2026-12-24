import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spill, inkOf, CAST, GROUND } from './cast.ts';
import { MENU } from './menu.ts';
import { edge, MAX, UNIT } from './stain.ts';

test('every random spill can hold a face and stand on the ground', () => {
  for (let seed = 1; seed <= 600; seed++) {
    const s = spill(seed), [cx, cy, r] = s.circles[0];
    for (const [dx, dy] of [[0, 0], [-0.5, -0.2], [0.5, -0.2], [0, 0.4]]) assert.ok(edge(s.circles, cx + dx * r, cy + dy * r) < 0, `seed ${seed}: face hangs off the stain`);
    assert.ok(s.circles.length <= MAX && s.circles.every(([x, y]) => x > 0 && x < UNIT && y > 0 && y < UNIT), `seed ${seed}: off the sheet`);
    const body = s.circles.filter((c) => c[2] > 12); // not the loose droplets
    for (const dx of [-24, 0, 24]) assert.ok(edge(body, cx + dx, GROUND - 24) > 0, `seed ${seed}: no room for legs`);
    assert.ok(Number.isFinite(inkOf(s)) && inkOf(s) > 400, `seed ${seed}: nothing drawn`);
  }
});
test('the same seed always gives the same character', () => assert.equal(spill(42).name, spill(42).name));
test('everything on the menu has a character that the stain painter can take', () => {
  assert.deepEqual(Object.keys(CAST), MENU.map((m) => m.id));
  for (const c of Object.values(CAST)) assert.ok(c.circles.length <= MAX && inkOf(c) > 400, c.name);
});
