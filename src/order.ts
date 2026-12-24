// What a guest sees after scanning a table: /t/<table code> to order, /o/<order id> to watch it happen.
import '@fontsource-variable/shantell-sans/full.css';
import './base.css';
import './order.css';
import { STATUSES, type CartLine, type MenuItem, type Order } from '../server/types.ts';
import { CAST } from './cast.ts';
import { Doodle, pointer } from './doodle.ts';
import { Tray, Walk, type Who } from './figure.ts';
import { SEATS } from './menu.ts';
import { api, el, live, redraw, rupees, still } from './page.ts';
import { Wobbler } from './table.ts';

const app = document.querySelector('#app')!, [, kind, code = ''] = location.pathname.split('/');
const moving = new Set<{ tick(now: number, dt: number): void }>(); let before = performance.now();
const frame = (now: number) => { const dt = Math.min(0.033, (now - before) / 1000); before = now; for (const m of moving) m.tick(now, dt); requestAnimationFrame(frame); };
requestAnimationFrame(frame);
addEventListener('pointermove', (e) => { pointer.at = e.pointerType === 'mouse' ? [e.clientX, e.clientY] : null; }, { passive: true });

const stop = (title: string, ...kids: (Node | string)[]) => app.replaceChildren(el('main', { class: 'stop' }, el('h1', {}, title), el('div', { role: 'status' }, ...kids)));
const home = () => el('a', { href: '/' }, 'Go to the café’s site');
/** The violet drink is pink once the lemon is in */
const lemon = (id: string, options: string[]) => id === 'pea-fizz' && options.some((o) => o.includes('Squeezed'));

/* ---- ordering ---- */
interface Cart { key: string; lines: CartLine[]; note: string }
// crypto.randomUUID only exists on https, and a phone may reach a test server over plain http
const newKey = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
const empty = (): Cart => ({ key: newKey(), lines: [], note: '' });
const read = <T>(name: string, fallback: T): T => { try { return JSON.parse(sessionStorage.getItem(name) ?? '') ?? fallback; } catch { return fallback; } };
const priceOf = (item: MenuItem, choices: number[]) => item.price + item.options.reduce((sum, g, i) => sum + (g.choices[choices[i] ?? 0]?.price ?? 0), 0);
const picked = (item: MenuItem, choices: number[]) => item.options.flatMap((g, i) => (choices[i] ? [`${g.name}: ${g.choices[choices[i]]?.name}`] : []));

const stepper = (value: number, min: number, name: string, f: string, change: (v: number) => void) => el('span', { class: 'stepper' },
  el('button', { type: 'button', disabled: value <= min, 'aria-label': `One less ${name}`, 'data-f': `${f}-`, onclick: () => change(value - 1) }, '−'),
  el('output', { 'aria-label': `${name}, quantity` }, value),
  el('button', { type: 'button', disabled: value >= 20, 'aria-label': `One more ${name}`, 'data-f': `${f}+`, onclick: () => change(value + 1) }, '+'));

function sheet(label: string, onclose = () => {}) {
  const body = el('div', { class: 'sheet-body' }), d = el('dialog', { class: 'sheet', 'aria-label': label }, el('button', { type: 'button', class: 'close', 'aria-label': 'Close', onclick: () => d.close() }, '×'), body);
  d.addEventListener('close', () => { d.remove(); onclose(); }); d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  document.body.append(d); d.showModal(); return { body, close: () => d.close() };
}

async function ordering() {
  stop('One second', 'Wiping your table.');
  let table: number, items: MenuItem[]; const load = async () => { ({ table, items } = await api<{ table: number; items: MenuItem[] }>(`/tables/${encodeURIComponent(code)}`)); };
  try { await load(); } catch (e) { return stop('Hm.', (e as Error).message, el('button', { type: 'button', class: 'btn', onclick: ordering }, 'Try again'), home()); }
  let cart = read<Cart>(`cart:${code}`, empty()); const orders = read<string[]>(`orders:${code}`, []);
  const find = (id: string) => items.find((i) => i.id === id), lines = () => cart.lines.flatMap((line, index) => { const item = find(line.itemId); return item ? [{ ...line, item, index }] : []; });
  const [place, about] = SEATS[table! - 1] ?? ['', '']; document.title = `Table ${table!}, Rickety`;

  const wobble = el('button', { type: 'button', class: 'mine', 'aria-label': 'Wobble your table' }, el('canvas', { 'aria-hidden': 'true' }));
  const grid = el('main'), canvas = el('canvas', { 'aria-hidden': 'true' }), sum = el('button', { type: 'button', class: 'btn' }), tray = el('div', { class: 'tray', hidden: true }, canvas, sum), stand = new Tray(canvas, still);
  app.replaceChildren(el('div', { class: 'top' }, el('div', { class: 'links' }, el('a', { href: '/' }, 'Rickety'), orders.length > 0 && el('a', { href: `/o/${orders.at(-1)}` }, 'Your last order')), wobble, el('h1', {}, `Table ${table!}`), el('p', {}, el('b', {}, `${place}. `), about)), grid, tray);
  moving.add(new Wobbler(wobble, table! - 1, still)); moving.add(stand);

  const showTray = () => {
    const all = lines(), count = all.reduce((n, l) => n + l.quantity, 0), total = all.reduce((n, l) => n + priceOf(l.item, l.choices) * l.quantity, 0);
    tray.hidden = !count; document.body.classList.toggle('carrying', count > 0); sum.replaceChildren(el('span', {}, `${count} ${count === 1 ? 'thing' : 'things'}`), el('b', {}, 'See your order'), el('span', {}, rupees(total)));
    stand.set(all.flatMap((l): Who[] => Array(l.quantity).fill({ id: l.itemId, lemon: lemon(l.itemId, picked(l.item, l.choices)) })));
  };
  // Any change makes it a different order, so it gets a new key. Sending the same one again can't order twice.
  const change = (next: Partial<Cart>) => { cart = { ...cart, ...next, key: newKey() }; sessionStorage.setItem(`cart:${code}`, JSON.stringify(cart)); showTray(); };
  const setQuantity = (index: number, q: number) => change({ lines: q < 1 ? cart.lines.filter((_, i) => i !== index) : cart.lines.map((l, i) => (i === index ? { ...l, quantity: Math.min(20, q) } : l)) });

  let doodles: Doodle[] = [];
  const showMenu = () => {
    for (const d of doodles) { d.off(); moving.delete(d); } doodles = [];
    const card = (item: MenuItem) => {
      const face = el('span', { class: 'face' }), c = CAST[item.id]; const li = el('li', { style: `--size:${c.size}` }, el('button', { type: 'button', disabled: item.soldOut, onclick: () => choose(item) }, face, el('strong', {}, item.name), el('span', {}, item.soldOut ? 'All gone' : rupees(item.price)))); li.classList.toggle('gone', item.soldOut);
      const d = new Doodle(face, c, still); doodles.push(d); moving.add(d); return li;
    };
    grid.replaceChildren(...(['drink', 'crumb'] as const).map((k) => el('section', {}, el('h2', {}, k === 'drink' ? 'Drinks' : 'Crumbs'), el('ul', {}, ...items.filter((i) => i.kind === k).map(card)))));
  };

  const choose = (item: MenuItem) => {
    const c = CAST[item.id], choices = item.options.map(() => 0); let quantity = 1;
    const face = el('div', { class: 'face' }), say = el('p', { class: 'say on', 'aria-hidden': 'true' }, c.says[Math.floor(Math.random() * c.says.length)]), foot = el('div', { class: 'add' });
    const { body, close } = sheet(item.name, () => { d.off(); moving.delete(d); });
    const buy = () => redraw(foot, stepper(quantity, 1, item.name, 'q', (q) => { quantity = q; buy(); }), el('button', { type: 'button', class: 'btn', 'data-f': 'add', onclick: () => {
      const same = cart.lines.findIndex((l) => l.itemId === item.id && l.choices.join() === choices.join());
      if (same < 0) change({ lines: [...cart.lines, { itemId: item.id, choices, quantity }] }); else setQuantity(same, cart.lines[same].quantity + quantity);
      close();
    } }, `Add for ${rupees(priceOf(item, choices) * quantity)}`));
    body.append(el('div', { class: 'who' }, face, say), el('h2', {}, item.name), el('p', {}, item.note), el('p', { class: 'fine' }, item.contains),
      ...item.options.map((group, g) => el('fieldset', {}, el('legend', {}, group.name), ...group.choices.map((choice, i) => el('label', {}, el('input', { type: 'radio', name: group.name, checked: !i, onchange: () => { choices[g] = i; buy(); if (c.alt) { d.lemon = lemon(item.id, picked(item, choices)); d.painted = d.last = -1; } else d.poke(); } }), el('span', {}, choice.name, choice.price > 0 && el('small', {}, ` +${rupees(choice.price)}`)))))), foot);
    const d = new Doodle(face, c, still); moving.add(d); buy();
  };

  sum.onclick = () => {
    const { body, close } = sheet('Your order'); let sending = false, problem = '';
    const note = el('textarea', { rows: 2, maxLength: 200, value: cart.note, placeholder: 'Allergies, extra spoons', 'data-f': 'note', oninput: () => change({ note: note.value }) });
    const send = async () => {
      sending = true; problem = ''; show();
      try {
        const { id } = await api<{ id: string }>(`/tables/${encodeURIComponent(code)}/orders`, 'POST', { key: cart.key, cart: lines().map(({ itemId, quantity, choices }) => ({ itemId, quantity, choices })), note: cart.note });
        sessionStorage.setItem(`orders:${code}`, JSON.stringify([...orders.filter((o) => o !== id), id])); sessionStorage.setItem('table', code); sessionStorage.setItem(`cart:${code}`, JSON.stringify(empty())); location.href = `/o/${id}`;
      } catch (e) { problem = (e as Error).message; sending = false; show(); load().then(showMenu, () => {}); } // something may have sold out meanwhile
    };
    const show = () => {
      const all = lines(); if (!all.length) return close();
      redraw(body, el('h2', {}, 'Your order'),
        el('ul', { class: 'lines' }, ...all.map(({ item, choices, quantity, index }) => el('li', {}, el('span', {}, el('strong', {}, item.name), picked(item, choices).length > 0 && el('small', {}, picked(item, choices).join(', '))), stepper(quantity, 0, item.name, `l${index}`, (q) => { problem = ''; setQuantity(index, q); show(); }), el('span', { class: 'price' }, rupees(priceOf(item, choices) * quantity))))),
        el('label', { class: 'note' }, 'Anything we should know?', note), el('p', { role: 'alert', class: 'problem', hidden: !problem }, problem),
        el('button', { type: 'button', class: 'btn', disabled: sending, 'data-f': 'send', onclick: send }, sending ? 'Sending' : `Order for ${rupees(all.reduce((n, l) => n + priceOf(l.item, l.choices) * l.quantity, 0))}`), el('p', { class: 'fine' }, 'Nothing to pay now. Settle up at the bar when you leave.'));
    };
    show();
  };
  showMenu(); showTray();
}

/* ---- watching it happen ---- */
const STEPS = { new: ['Only a sketch', 'The bar has your order. Nothing is poured yet.'], making: ['Being poured', 'Somebody is making it right now.'], ready: ['On its way', 'Walking to your table, slowly, because of the tables.'], done: ['On your table', 'Enjoy. Try not to lean.'] } as const;
function tracking() {
  stop('One second', 'Looking for your order.');
  let walk: Walk | undefined, order: Order | undefined; const title = el('h1'), now = el('p'), lost = el('p', { class: 'problem', hidden: true }, 'The connection dropped. This page catches up by itself when it’s back.'), bill = el('div', { class: 'receipt' });
  const table = sessionStorage.getItem('table');
  live<Order>(`/orders/${encodeURIComponent(code)}/live`, (o) => {
    if (!walk) {
      const canvas = el('canvas', { class: 'walk', 'aria-hidden': 'true' });
      app.replaceChildren(el('div', { class: 'links' }, el('a', { href: '/' }, 'Rickety'), el('span', {}, `Table ${o.table}, order ${o.number}`)), canvas, el('main', { class: 'track' }, el('div', { role: 'status' }, title, now), lost, bill, table && el('a', { class: 'btn', href: `/t/${table}` }, 'Order something else')));
      walk = new Walk(canvas, o.table, o.lines.flatMap((l): Who[] => Array(l.quantity).fill({ id: l.itemId, lemon: lemon(l.itemId, l.options) })), still); moving.add(walk);
    }
    if (o.status !== order?.status) { [title.textContent, now.textContent] = STEPS[o.status]; document.title = `${STEPS[o.status][0]}, order ${o.number}`; }
    order = o; lost.hidden = true; walk.set(STATUSES.indexOf(o.status));
    bill.replaceChildren(el('ul', {}, ...o.lines.map((l) => el('li', {}, el('span', {}, `${l.quantity} × ${l.name}`, l.options.length > 0 && el('small', {}, l.options.join(', '))), el('span', {}, rupees(l.unitPrice * l.quantity))))), el('p', {}, el('span', {}, o.paid ? 'Paid, thank you' : 'Pay at the bar'), el('span', {}, rupees(o.total))));
  }, () => { lost.hidden = false; if (!order) stop('Lost it.', 'We can’t find this order, or the connection dropped. Refresh the page, or ask at the bar.', home()); });
}
if (kind === 'o') tracking(); else ordering();
