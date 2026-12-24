// Behind the bar: orders as they come in, what has run out, and the codes for the tables.
import '@fontsource-variable/shantell-sans/full.css';
import './base.css';
import './bar.css';
import type { MenuItem, Order, Status, Table } from '../server/types.ts';
import { Figure } from './figure.ts';
import { Pen } from './ink.ts';
import { SEATS } from './menu.ts';
import { api, DEMO, el, live, redraw, rupees } from './page.ts';
import { table, TABLES } from './table.ts';

const app = document.querySelector('#app')!;
const COLUMNS: { title: string; status: Status; next?: Status; action?: string }[] = [
  { title: 'New', status: 'new', next: 'making', action: 'Start making' },
  { title: 'Making', status: 'making', next: 'ready', action: 'Ready to carry' },
  { title: 'To carry', status: 'ready', next: 'done', action: 'On the table' },
  { title: 'To pay', status: 'done' },
];

function login() {
  const error = el('p', { role: 'alert' }), password = el('input', { type: 'password', name: 'password', autocomplete: 'current-password', required: true });
  app.replaceChildren(el('main', { class: 'login' }, el('h1', {}, 'Behind the bar'), el('form', { onsubmit: (e: Event) => { e.preventDefault(); api('/bar/login', 'POST', { password: password.value }).then(counter, (err) => { error.textContent = err.message; password.select(); }); } },
    el('label', {}, 'Password', password), error, el('button', { class: 'btn' }, 'Come in')), el('a', { href: '/' }, 'Back to the café’s site')));
  password.focus();
}

/** Draws once, on a canvas of w by h */
function drawing(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) {
  const c = el('canvas', { width: w * 2, height: h * 2, 'aria-hidden': 'true' }), x = c.getContext('2d')!; x.scale(2, 2); draw(x); return c;
}

function counter() {
  const problem = el('p', { role: 'alert', class: 'warn', hidden: true }), lost = el('p', { role: 'alert', class: 'warn', hidden: true }, 'Connection lost. New orders will not show until it’s back. If this stays, refresh the page.');
  const fail = (e: Error) => { problem.textContent = e.message; problem.hidden = false; }, act = (path: string, body: unknown) => { problem.hidden = true; api(path, 'PATCH', body).catch(fail); };

  /* ---- orders ---- */
  const kept = new Map<string, { was: string; node: HTMLElement }>(); // a ticket that did not change stays put under the finger
  const ticket = (o: Order, { next, action }: (typeof COLUMNS)[number]) => {
    const was = JSON.stringify(o), old = kept.get(o.id); if (old?.was === was) return old.node; const at = new Date(o.createdAt);
    const node = el('article', {}, el('h3', {}, `Table ${o.table}`, el('small', {}, `Order ${o.number}, `, el('time', { dateTime: at.toISOString() }, at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })))),
      el('ul', {}, ...o.lines.map((l) => el('li', {}, el('b', {}, l.quantity), el('span', {}, l.name, l.options.length > 0 && el('small', {}, l.options.join(', ')))))), o.note && el('p', { class: 'say-so' }, o.note),
      el('div', { class: 'actions' }, next && el('button', { type: 'button', class: 'btn', 'data-f': `n${o.id}`, onclick: () => act(`/bar/orders/${o.id}`, { status: next }) }, action), el('button', { type: 'button', 'data-f': `p${o.id}`, onclick: () => act(`/bar/orders/${o.id}`, { paid: !o.paid }) }, o.paid ? `${rupees(o.total)} paid, undo` : `Take ${rupees(o.total)}`)));
    kept.set(o.id, { was, node }); return node;
  };
  const columns = COLUMNS.map((c) => ({ ...c, count: el('span'), list: el('div', { class: 'list' }) })), orders = el('main', { class: 'columns' }, ...columns.map((c) => el('section', {}, el('h2', {}, `${c.title} `, c.count), c.list)));

  /* ---- what is left ---- */
  const stock = el('ul'), left = el('main', { class: 'stock' }, el('h2', {}, 'What’s left'), el('p', {}, 'Switch something off and guests can’t order it any more.'), stock); let stocked = '';
  const showStock = (items: MenuItem[]) => {
    const now = JSON.stringify(items); if (now === stocked) return; stocked = now;
    redraw(stock, ...items.map((i) => el('li', {}, el('label', {}, drawing(84, 84, (x) => new Figure({ id: i.id }).draw(x, [42, 78], 82, { now: 0, still: true, grow: i.soldOut ? 0 : 1 })), el('b', {}, i.name), el('span', {}, i.soldOut ? 'All gone' : 'On sale'), el('input', { type: 'checkbox', role: 'switch', checked: !i.soldOut, 'aria-label': `${i.name}, on sale`, 'data-f': i.id, onchange: () => act(`/bar/menu/${i.id}`, { soldOut: !i.soldOut }) })))));
  };

  /* ---- codes for the tables ---- */
  const cards = el('ul'), codes = el('main', { class: 'codes' }, el('div', { class: 'no-print' }, el('h2', {}, 'Table codes'), el('p', {}, 'These codes open ', el('b', {}, location.origin), '. Print them from the address your guests will use.'), el('button', { type: 'button', class: 'btn', onclick: () => print() }, 'Print all')), cards);
  const showCodes = async (load: Promise<Table[]>) => {
    try {
      const [list, qr] = await Promise.all([load, import('qrcode')]);
      redraw(cards, ...(await Promise.all(list.map(async (t) => {
        const link = el('a', { href: `/t/${t.token}`, 'aria-label': `Open table ${t.number}` }), spec = TABLES[t.number - 1]; link.innerHTML = await qr.toString(`${location.origin}/t/${t.token}`, { type: 'svg', margin: 0 }); // our own address, nothing a guest wrote
        return el('li', {}, drawing(150, 112, (x) => { x.scale(0.5, 0.5); x.translate(150, 214); const p = new Pen(x, 0, 1.7); p.part(9).stroke([[-140, 3], [0, 2], [140, 3]], { w: 2 }); spec.under?.(p.part(8), spec.short * 102); table(p, 236, 104, spec.short, 13); spec.prop(p.part(12), 104, 236); }),
          el('h3', {}, `Table ${t.number}`), el('p', {}, SEATS[t.number - 1][0]), link, el('p', {}, el('b', {}, 'Scan. Order. Don’t lean.')),
          el('button', { type: 'button', class: 'no-print', 'data-f': `r${t.number}`, onclick: () => { if (confirm(`Make a new code for table ${t.number}? The printed one stops working.`)) showCodes(api(`/bar/tables/${t.number}/renew`, 'POST', {})); } }, 'New code'));
      }))));
    } catch (e) { fail(e as Error); }
  };

  const TABS = { Orders: orders, Stock: left, Tables: codes }, slot = el('div'), tabs = Object.entries(TABS).map(([name, view]) => el('button', { type: 'button', onclick: () => open(name, view) }, name));
  const open = (name: string, view: HTMLElement) => { slot.replaceChildren(view); for (const t of tabs) t.setAttribute('aria-current', String(t.textContent === name)); if (view === codes && !cards.children.length) showCodes(api('/bar/tables')); };
  let newest = -1;
  const leave = live<{ orders: Order[]; items: MenuItem[] }>('/bar/live', (data) => {
    lost.hidden = true;
    for (const c of columns) { const list = data.orders.filter((o) => o.status === c.status).map((o) => ticket(o, c)); c.count.textContent = String(list.length); if (list.length !== c.list.children.length || list.some((n, i) => n !== c.list.children[i])) redraw(c.list, ...list); }
    for (const id of kept.keys()) if (!data.orders.some((o) => o.id === id)) kept.delete(id);
    showStock(data.items); document.title = `${columns[0].count.textContent} new, Rickety bar`;
    const last = Math.max(0, ...data.orders.map((o) => o.number)); if (newest >= 0 && last > newest) ring(); newest = Math.max(newest, last);
  }, () => { lost.hidden = false; });
  app.replaceChildren(el('div', { class: 'head no-print' }, el('nav', { 'aria-label': 'Bar' }, ...tabs), el('button', { type: 'button', onclick: () => api('/bar/logout', 'POST', {}).then(() => { leave(); login(); }, fail) }, 'Sign out')), ...(DEMO ? [el('p', { class: 'demo no-print' }, 'This is a demo. Orders stay in your own browser, so ordering from another phone won’t show up here.')] : []), lost, problem, slot);
  open('Orders', orders);
}

/** A spoon on a cup, twice. The browser only allows it after the first click on the page. */
let audio: AudioContext | undefined;
function ring() {
  audio ??= new AudioContext(); const now = audio.currentTime;
  [1320, 1760].forEach((hz, i) => { const tone = audio!.createOscillator(), volume = audio!.createGain(), at = now + i * 0.17; tone.frequency.value = hz; volume.gain.setValueAtTime(0.25, at); volume.gain.exponentialRampToValueAtTime(0.001, at + 0.6); tone.connect(volume).connect(audio!.destination); tone.start(at); tone.stop(at + 0.6); });
}
api('/bar/tables').then(counter, login);
