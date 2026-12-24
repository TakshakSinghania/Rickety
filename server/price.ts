import type { CartLine, MenuItem, OrderLine } from './types.ts';

/** A mistake in what the guest sent. Its message is safe to show them. */
export class BadOrder extends Error {}

/** Turns a cart into order lines. Shared by the server and the browser-only demo. */
export function priced(cart: CartLine[], menu: MenuItem[]): { lines: OrderLine[]; total: number } {
  const items = new Map(menu.map((m) => [m.id, m]));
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
  return { lines, total: lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0) };
}
