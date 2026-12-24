import { createHash, timingSafeEqual } from 'node:crypto';
import { EventEmitter } from 'node:events';
import express, { type NextFunction, type Request, type Response } from 'express';
import { newToken, type Db } from './db.ts';
import { BadOrder } from './price.ts';
import { DEMO_TABLE } from '../src/menu.ts';
import { STATUSES, type CartLine } from './types.ts';

const SESSION_MS = 12 * 60 * 60 * 1000;
const sha = (s: string) => createHash('sha256').update(s).digest();

/** shortcut: counts live in this process only, move to a shared store when running more than one server. */
function limit(max: number, windowMs: number) {
  const hits = new Map<string, { count: number; reset: number }>();
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    if (hits.size > 5000) for (const [ip, h] of hits) if (h.reset < now) hits.delete(ip);
    const ip = req.ip ?? '';
    const hit = hits.get(ip);
    if (!hit || hit.reset < now) hits.set(ip, { count: 1, reset: now + windowMs });
    else if (++hit.count > max) return void res.status(429).json({ error: 'That was a lot of tries. Wait a little and go again.' });
    next();
  };
}

function readCart(body: any): { key: string; cart: CartLine[]; note: string } {
  const { key, cart, note = '' } = body ?? {};
  if (typeof key !== 'string' || !/^[\w-]{16,64}$/.test(key)) throw new BadOrder('Refresh the page and try again.');
  if (!Array.isArray(cart) || cart.length < 1 || cart.length > 30) throw new BadOrder('Your order is empty.');
  if (typeof note !== 'string' || note.length > 200) throw new BadOrder('Keep the note under 200 characters.');
  for (const line of cart) {
    const ok = typeof line?.itemId === 'string'
      && Number.isInteger(line.quantity) && line.quantity >= 1 && line.quantity <= 20
      && Array.isArray(line.choices) && line.choices.length <= 10
      && line.choices.every((c: unknown) => Number.isInteger(c) && (c as number) >= 0);
    if (!ok) throw new BadOrder('Something in your order looks wrong. Remove it and add it again.');
  }
  return { key, cart, note: note.trim() };
}

export function createApp(db: Db, barPassword: string) {
  const app = express();
  const changes = new EventEmitter().setMaxListeners(0);
  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY) app.set('trust proxy', 1);
  app.use(express.json({ limit: '20kb' }));

  /** Sends the current value at once, then again each time `event` fires. */
  const live = (req: Request, res: Response, event: string, read: () => unknown) => {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'X-Accel-Buffering': 'no' });
    const send = () => res.write(`data: ${JSON.stringify(read())}\n\n`);
    const beat = setInterval(() => res.write(':\n\n'), 25_000);
    changes.on(event, send);
    req.on('close', () => { clearInterval(beat); changes.off(event, send); });
    send();
  };

  // ---- Guests ----
  app.get('/api/menu', (_req, res) => {
    const demo = db.tables().find((t) => t.number === DEMO_TABLE);
    res.json({ items: db.menu(), demo: demo && { table: demo.number, path: `/t/${demo.token}` } });
  });
  app.get('/api/tables/:token', limit(60, 60_000), (req, res) => {
    const table = db.tableByToken(String(req.params.token));
    if (!table) return void res.status(404).json({ error: 'We don’t recognise this table code. Scan it again, or ask us at the bar.' });
    res.json({ table: table.number, items: db.menu() });
  });
  app.post('/api/tables/:token/orders', limit(20, 60_000), (req, res) => {
    const table = db.tableByToken(String(req.params.token));
    if (!table) return void res.status(404).json({ error: 'We don’t recognise this table code. Scan it again, or ask us at the bar.' });
    const { key, cart, note } = readCart(req.body);
    const order = db.placeOrder(table.number, key, cart, note);
    changes.emit('bar');
    res.status(201).json({ id: order.id });
  });
  app.get('/api/orders/:id/live', (req, res) => {
    const id = String(req.params.id);
    if (!db.getOrder(id)) return void res.status(404).json({ error: 'No such order.' });
    live(req, res, id, () => db.getOrder(id));
  });

  // ---- The bar ----
  const cookie = { httpOnly: true, sameSite: 'strict', path: '/api/bar' } as const;
  const sessionOf = (req: Request) => /(?:^|; )bar=([a-f0-9]{32})/.exec(req.headers.cookie ?? '')?.[1] ?? '';

  app.post('/api/bar/login', limit(10, 15 * 60_000), (req, res) => {
    const given = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!timingSafeEqual(sha(given), sha(barPassword))) return void res.status(401).json({ error: 'That’s not the password.' });
    const token = newToken();
    db.addSession(token, Date.now() + SESSION_MS);
    res.cookie('bar', token, { ...cookie, maxAge: SESSION_MS, secure: req.secure }).json({ ok: true });
  });

  const bar = express.Router();
  bar.use((req, res, next) => {
    if (!db.hasSession(sessionOf(req))) return void res.status(401).json({ error: 'Sign in first.' });
    next();
  });
  bar.post('/logout', (req, res) => {
    db.removeSession(sessionOf(req));
    res.clearCookie('bar', cookie).json({ ok: true });
  });
  bar.get('/live', (req, res) => live(req, res, 'bar', () => ({ orders: db.openOrders(), items: db.menu() })));
  bar.get('/tables', (_req, res) => void res.json(db.tables()));
  bar.post('/tables/:number/renew', (req, res) => {
    if (!db.renewTable(Number(req.params.number))) return void res.status(404).json({ error: 'No such table.' });
    res.json(db.tables());
  });
  bar.patch('/orders/:id', (req, res) => {
    const { status, paid } = req.body ?? {};
    if ((status !== undefined && !STATUSES.includes(status)) || (paid !== undefined && typeof paid !== 'boolean'))
      return void res.status(400).json({ error: 'Unknown change.' });
    const order = db.updateOrder(req.params.id, { status, paid });
    if (!order) return void res.status(404).json({ error: 'No such order.' });
    changes.emit('bar');
    changes.emit(order.id);
    res.json(order);
  });
  bar.patch('/menu/:id', (req, res) => {
    if (typeof req.body?.soldOut !== 'boolean') return void res.status(400).json({ error: 'Unknown change.' });
    if (!db.setSoldOut(req.params.id, req.body.soldOut)) return void res.status(404).json({ error: 'No such item.' });
    changes.emit('bar');
    res.json({ ok: true });
  });
  app.use('/api/bar', bar);

  app.use('/api', (_req, res) => void res.status(404).json({ error: 'Not found.' }));
  return app;
}

/** Goes last, after the pages are attached. */
export function onError(err: any, _req: Request, res: Response, next: NextFunction) {
  if (res.headersSent) return next(err);
  if (err instanceof BadOrder) return void res.status(400).json({ error: err.message });
  if (err.status >= 400 && err.status < 500) return void res.status(err.status).json({ error: 'We couldn’t read that request.' });
  console.error(err);
  res.status(500).json({ error: 'Something broke on our side. Please try again.' });
}
