import { randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { MENU, SEATS } from '../src/menu.ts';
import type { CartLine, MenuItem, Order, OrderLine, Status, Table } from './types.ts';

export const newToken = () => randomBytes(16).toString('hex');

/** A mistake in what the guest sent. Its message is safe to show them. */
export class BadOrder extends Error {}

export function openDb(file: string) {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS tables (number INTEGER PRIMARY KEY, token TEXT NOT NULL UNIQUE);
    CREATE TABLE IF NOT EXISTS sold_out (item_id TEXT PRIMARY KEY);
    CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS orders (
      number INTEGER PRIMARY KEY AUTOINCREMENT,
      id TEXT NOT NULL UNIQUE,
      request_key TEXT NOT NULL,
      table_number INTEGER NOT NULL REFERENCES tables(number),
      status TEXT NOT NULL DEFAULT 'new',
      paid INTEGER NOT NULL DEFAULT 0,
      note TEXT NOT NULL,
      lines TEXT NOT NULL,
      total INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      UNIQUE (table_number, request_key)
    );
  `);
  const addTable = db.prepare('INSERT OR IGNORE INTO tables VALUES (?, ?)');
  for (let n = 1; n <= SEATS.length; n++) addTable.run(n, newToken());

  const toOrder = (row: any): Order => ({
    id: row.id, number: row.number, table: row.table_number, status: row.status, paid: !!row.paid,
    note: row.note, lines: JSON.parse(row.lines), total: row.total, createdAt: row.created_at,
  });
  const getOrder = (id: string) => {
    const row = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
    return row && toOrder(row);
  };
  const menu = (): MenuItem[] => {
    const out = new Set(db.prepare('SELECT item_id FROM sold_out').all().map((r) => r.item_id));
    return MENU.map((item) => ({ ...item, soldOut: out.has(item.id) }));
  };

  return {
    menu,
    getOrder,
    close: () => db.close(),
    tables: () => db.prepare('SELECT * FROM tables ORDER BY number').all() as unknown as Table[],
    tableByToken: (token: string) =>
      db.prepare('SELECT * FROM tables WHERE token = ?').get(token) as unknown as Table | undefined,
    renewTable: (n: number) => db.prepare('UPDATE tables SET token = ? WHERE number = ?').run(newToken(), n).changes > 0,

    setSoldOut(id: string, soldOut: boolean) {
      if (!MENU.some((m) => m.id === id)) return false;
      db.prepare(soldOut ? 'INSERT OR IGNORE INTO sold_out VALUES (?)' : 'DELETE FROM sold_out WHERE item_id = ?').run(id);
      return true;
    },

    /** Prices always come from our own menu, never from the phone. Sending the same key twice gives the same order. */
    placeOrder(table: number, key: string, cart: CartLine[], note: string): Order {
      const existing = db.prepare('SELECT * FROM orders WHERE table_number = ? AND request_key = ?').get(table, key);
      if (existing) return toOrder(existing);

      const items = new Map(menu().map((m) => [m.id, m]));
      const lines = cart.map(({ itemId, quantity, choices }): OrderLine => {
        const item = items.get(itemId);
        if (!item) throw new BadOrder('Something in your order is no longer on the menu.');
        if (item.soldOut) throw new BadOrder(`${item.name} just sold out. Take it off and try again.`);
        const picked = item.options.map((group, i) => {
          const choice = group.choices[choices[i] ?? 0];
          if (!choice) throw new BadOrder(`Choose the options for ${item.name} again.`);
          return choice;
        });
        return {
          itemId, name: item.name, quantity,
          options: item.options.flatMap((g, i) => (choices[i] ? [`${g.name}: ${picked[i].name}`] : [])),
          unitPrice: item.price + picked.reduce((sum, c) => sum + c.price, 0),
        };
      });
      const total = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
      const id = newToken();
      db.prepare('INSERT INTO orders (id, request_key, table_number, note, lines, total, created_at) VALUES (?,?,?,?,?,?,?)')
        .run(id, key, table, note, JSON.stringify(lines), total, Date.now());
      return getOrder(id)!;
    },

    updateOrder(id: string, change: { status?: Status; paid?: boolean }) {
      if (change.status) db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(change.status, id);
      if (change.paid !== undefined) db.prepare('UPDATE orders SET paid = ? WHERE id = ?').run(change.paid ? 1 : 0, id);
      return getOrder(id);
    },
    /** Everything the bar still has to act on: not served yet, or served but not paid. */
    openOrders: () =>
      db.prepare("SELECT * FROM orders WHERE status != 'done' OR paid = 0 ORDER BY number").all().map(toOrder),

    addSession(token: string, expires: number) {
      db.prepare('DELETE FROM sessions WHERE expires < ?').run(Date.now());
      db.prepare('INSERT INTO sessions VALUES (?, ?)').run(token, expires);
    },
    hasSession: (token: string) =>
      !!db.prepare('SELECT 1 FROM sessions WHERE token = ? AND expires > ?').get(token, Date.now()),
    removeSession: (token: string) => void db.prepare('DELETE FROM sessions WHERE token = ?').run(token),
  };
}
export type Db = ReturnType<typeof openDb>;
