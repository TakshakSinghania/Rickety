import assert from 'node:assert/strict';
import { test } from 'node:test';

const kept = new Map<string, string>();
Object.assign(globalThis, { localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) }, addEventListener() {}, removeEventListener() {} });
const { call, watch } = await import('./demo.ts');
const cart = [{ itemId: 'flat-white', quantity: 2, choices: [1, 1] }], order = (key: string) => call('/tables/table3/orders', { key, cart, note: '' }) as Promise<{ id: string }>;

test('the demo prices from the menu, takes an order once, and moves it along by itself', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { id } = await order('k1'); assert.equal((await order('k1')).id, id);
  const seen: string[] = []; let total = 0; const stop = watch(`/orders/${id}/live`, (o) => { if (seen.at(-1) !== o.status) seen.push(o.status); total = o.total; }, () => assert.fail('lost'));
  for (let i = 0; i < 4; i++) t.mock.timers.tick(6000);
  stop(); assert.deepEqual(seen, ['new', 'making', 'ready', 'done']); assert.equal(total, (210 + 40 + 50) * 2);
});
test('the demo refuses sold out items and unknown tables', async () => {
  await call('/bar/menu/flat-white', { soldOut: true }); await assert.rejects(order('k2'), /sold out/);
  await call('/bar/menu/flat-white', { soldOut: false }); await order('k2');
  await assert.rejects(call('/tables/nope', undefined), /recognise/);
});
