// The café without a server, for static hosting (VITE_DEMO=1). It answers the same calls as server/app.ts,
// but orders live in the visitor's own browser, and nobody has to stand behind the bar: drinks move on by themselves.
import { priced } from '../server/price.ts';
import { STATUSES, type CartLine, type MenuItem, type Order } from '../server/types.ts';
import { DEMO_TABLE, MENU, SEATS } from './menu.ts';

type Saved = Order & { key: string };
interface Cafe { orders: Saved[]; gone: string[]; codes: string[] }
const KEY = 'rickety-demo', PACE = { new: 3000, making: 5000, ready: 6000, done: 0 };
const watching = new Set<() => void>(), token = () => [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, '0')).join('');

const load = (): Cafe => { try { return JSON.parse(localStorage.getItem(KEY) ?? '') as Cafe; } catch { return { orders: [], gone: [], codes: SEATS.map((_, i) => `table${i + 1}`) }; } };
const save = (cafe: Cafe) => { localStorage.setItem(KEY, JSON.stringify({ ...cafe, orders: cafe.orders.slice(-40) })); for (const w of watching) w(); };
const menu = (cafe: Cafe): MenuItem[] => MENU.map((m) => ({ ...m, soldOut: cafe.gone.includes(m.id) }));
const tables = (cafe: Cafe) => cafe.codes.map((code, i) => ({ number: i + 1, token: code }));

function place(cafe: Cafe, table: number, key: string, cart: CartLine[], note = '', change: Partial<Order> = {}) {
  const same = cafe.orders.find((o) => o.key === key); if (same) return same;
  const order: Saved = { id: token(), key, number: (cafe.orders.at(-1)?.number ?? 0) + 1, table, status: 'new', paid: false, note: note.trim(), ...priced(cart, menu(cafe)), createdAt: Date.now(), ...change };
  cafe.orders.push(order); return order;
}
/** Somebody has to be sitting there when a visitor looks behind the bar first */
function fill(cafe: Cafe) {
  const one = (itemId: string, quantity = 1, ...choices: number[]) => ({ itemId, quantity, choices }), ago = (min: number) => Date.now() - min * 60_000;
  place(cafe, 1, 'a', [one('flat-white', 2), one('banana-bread')], '', { status: 'done', createdAt: ago(21) });
  place(cafe, 6, 'b', [one('matcha'), one('hibiscus')], '', { status: 'ready', createdAt: ago(9) });
  place(cafe, 4, 'c', [one('cappuccino', 1, 1), one('toastie', 1, 1)], 'Extra napkins, we know which table this is', { status: 'making', createdAt: ago(6) });
  place(cafe, 5, 'd', [one('hot-chocolate'), one('golden-milk')], 'No nuts, please', { createdAt: ago(2) });
}

export async function call(path: string, body: any): Promise<unknown> {
  const cafe = load(), [, area, a, b] = path.split('/');
  if (area === 'menu') return { items: menu(cafe), demo: { table: DEMO_TABLE, path: `/t/${cafe.codes[DEMO_TABLE - 1]}` } };
  if (area === 'tables') {
    const table = cafe.codes.indexOf(a) + 1; if (!table) throw new Error('We don’t recognise this table code. Scan it again, or ask us at the bar.');
    if (!b) return { table, items: menu(cafe) };
    const { id } = place(cafe, table, body.key, body.cart, body.note); save(cafe); return { id };
  }
  if (a === 'tables') { if (b) { cafe.codes[Number(b) - 1] = token(); save(cafe); } return tables(cafe); }
  if (a === 'menu') { cafe.gone = cafe.gone.filter((id) => id !== b); if (body.soldOut) cafe.gone.push(b); save(cafe); }
  if (a === 'orders') { const order = cafe.orders.find((o) => o.id === b); if (!order) throw new Error('No such order.'); Object.assign(order, body); save(cafe); }
  return { ok: true }; // signing in and out: there is nothing here to protect
}

export function watch(path: string, show: (data: any) => void, lost: () => void) {
  const [, area, id] = path.split('/'); let timer = 0, status = '';
  if (area === 'bar') { const cafe = load(); if (!cafe.orders.length) { fill(cafe); save(cafe); } }
  const look = () => {
    const cafe = load(); if (area === 'bar') return show({ orders: cafe.orders.filter((o) => o.status !== 'done' || !o.paid), items: menu(cafe) });
    const order = cafe.orders.find((o) => o.id === id); if (!order) return lost(); show(order);
    if (order.status === status) return; status = order.status; clearTimeout(timer);
    if (order.status !== 'done') timer = setTimeout(() => call(`/bar/orders/${id}`, { status: STATUSES[STATUSES.indexOf(order.status) + 1] }), PACE[order.status]) as unknown as number;
  };
  watching.add(look); addEventListener('storage', look); look(); // storage: another tab changed something
  return () => { watching.delete(look); removeEventListener('storage', look); clearTimeout(timer); };
}
