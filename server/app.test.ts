import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApp, onError } from './app.ts';
import { openDb } from './db.ts';

const db = openDb(':memory:');
const PASSWORD = 'test-only';
let server: Server, base: string, cookie = '';
const token = db.tables()[0].token;
const key = () => crypto.randomUUID();

const call = (path: string, method = 'GET', body?: unknown) =>
  fetch(base + path, { method, headers: { 'Content-Type': 'application/json', cookie }, body: body === undefined ? undefined : JSON.stringify(body) });
const order = (cart: unknown, k: string = key(), extra = {}) => call(`/api/tables/${token}/orders`, 'POST', { key: k, cart, ...extra });

before(async () => {
  const app = createApp(db, PASSWORD);
  app.use(onError);
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://localhost:${(server.address() as AddressInfo).port}`;
});
after(() => { server.closeAllConnections(); server.close(); db.close(); });

test('prices come from the menu, not from the phone', async () => {
  const res = await order([{ itemId: 'flat-white', quantity: 2, choices: [1, 1], unitPrice: 1, price: 1 }]);
  assert.equal(res.status, 201);
  const saved = db.getOrder((await res.json()).id)!;
  assert.equal(saved.total, (210 + 40 + 50) * 2);
  assert.deepEqual(saved.lines[0].options, ['Milk: Oat', 'Strength: Extra shot']);
  assert.equal(saved.table, 1);
});

test('sending the same order twice makes one order', async () => {
  const k = key(), cart = [{ itemId: 'croissant', quantity: 1, choices: [] }];
  const a = await (await order(cart, k)).json(), b = await (await order(cart, k)).json();
  assert.equal(a.id, b.id);
});

test('bad orders are refused', async () => {
  const good = { itemId: 'croissant', quantity: 1, choices: [] };
  for (const cart of [[], 'x', [{ ...good, quantity: 0 }], [{ ...good, quantity: -3 }], [{ ...good, quantity: 1.5 }],
    [{ ...good, itemId: 'nope' }], [{ itemId: 'flat-white', quantity: 1, choices: [9, 0] }], [{ ...good, choices: [-1] }]])
    assert.equal((await order(cart)).status, 400, JSON.stringify(cart));
  assert.equal((await order([good], 'short')).status, 400);
  assert.equal((await call('/api/tables/wrong/orders', 'POST', { key: key(), cart: [good] })).status, 404);
});

test('the bar needs the password', async () => {
  for (const [path, method] of [['live', 'GET'], ['tables', 'GET'], ['orders/x', 'PATCH'], ['menu/croissant', 'PATCH'], ['tables/1/renew', 'POST']])
    assert.equal((await call(`/api/bar/${path}`, method, method === 'GET' ? undefined : {})).status, 401, path);
  assert.equal((await call('/api/bar/login', 'POST', { password: 'guess' })).status, 401);
  const res = await call('/api/bar/login', 'POST', { password: PASSWORD });
  assert.equal(res.status, 200);
  cookie = res.headers.get('set-cookie')!.split(';')[0];
  assert.equal((await call('/api/bar/tables')).status, 200);
});

test('a guest sees their order move, live', async () => {
  const { id } = await (await order([{ itemId: 'croissant', quantity: 1, choices: [] }])).json();
  const reader = (await call(`/api/orders/${id}/live`)).body!.getReader();
  const read = async () => JSON.parse(new TextDecoder().decode((await reader.read()).value).slice(6));
  assert.equal((await read()).status, 'new');
  await call(`/api/bar/orders/${id}`, 'PATCH', { status: 'making' });
  assert.equal((await read()).status, 'making');
  await reader.cancel();
  assert.equal((await call(`/api/bar/orders/${id}`, 'PATCH', { status: 'eaten' })).status, 400);
});

test('served but unpaid orders stay on the bar screen', () => {
  const o = db.placeOrder(2, key(), [{ itemId: 'croissant', quantity: 1, choices: [] }], '');
  db.updateOrder(o.id, { status: 'done' });
  assert.ok(db.openOrders().some((x) => x.id === o.id));
  db.updateOrder(o.id, { paid: true });
  assert.ok(!db.openOrders().some((x) => x.id === o.id));
});

test('sold out items cannot be ordered, and a renewed table code kills the old one', async () => {
  await call('/api/bar/menu/croissant', 'PATCH', { soldOut: true });
  const res = await order([{ itemId: 'croissant', quantity: 1, choices: [] }]);
  assert.equal(res.status, 400);
  assert.match((await res.json()).error, /sold out/);
  await call('/api/bar/tables/1/renew', 'POST', {});
  assert.equal((await call(`/api/tables/${token}`)).status, 404);
});
