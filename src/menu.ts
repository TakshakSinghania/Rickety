// The one list of what we sell and where people sit. The website, the ordering page and the server all read it.
import type { MenuItem, OptionGroup } from '../server/types.ts';

const MILK: OptionGroup = { name: 'Milk', choices: [{ name: 'Whole', price: 0 }, { name: 'Oat', price: 40 }] };
const SHOT: OptionGroup = { name: 'Strength', choices: [{ name: 'As it comes', price: 0 }, { name: 'Extra shot', price: 50 }] };
const NONE = 'No common allergens.', DAIRY = 'Contains milk, unless you pick oat.';

export const MENU: Omit<MenuItem, 'soldOut'>[] = [
  { id: 'espresso', kind: 'drink', name: 'Espresso', note: 'Small, loud, gone in two sips.', price: 150, contains: NONE, options: [SHOT] },
  { id: 'flat-white', kind: 'drink', name: 'Flat white', note: 'Silky and sensible. Remembers your birthday.', price: 210, contains: DAIRY, options: [MILK, SHOT] },
  { id: 'cappuccino', kind: 'drink', name: 'Cappuccino', note: 'Mostly hair.', price: 210, contains: DAIRY, options: [MILK, SHOT] },
  { id: 'cold-brew', kind: 'drink', name: 'Cold brew', note: 'Sixteen hours in the fridge. Nothing bothers it.', price: 230, contains: NONE, options: [] },
  { id: 'decaf', kind: 'drink', name: 'Decaf', note: 'All of the taste, none of the plans.', price: 160, contains: 'Contains milk if you add it.', options: [{ name: 'Milk', choices: [{ name: 'Black', price: 0 }, { name: 'Whole', price: 0 }, { name: 'Oat', price: 40 }] }] },
  { id: 'matcha', kind: 'drink', name: 'Matcha latte', note: 'Very calm. Will tell you about it.', price: 240, contains: DAIRY, options: [MILK] },
  { id: 'hibiscus', kind: 'drink', name: 'Iced hibiscus', note: 'Pink, sour, and making a scene.', price: 190, contains: NONE, options: [] },
  { id: 'pea-fizz', kind: 'drink', name: 'Butterfly pea fizz', note: 'Violet, until you add lemon. Go on.', price: 220, contains: NONE, options: [{ name: 'Lemon', choices: [{ name: 'On the side', price: 0 }, { name: 'Squeezed in', price: 0 }] }] },
  { id: 'golden-milk', kind: 'drink', name: 'Golden milk', note: 'Turmeric, ginger, and one small roar.', price: 200, contains: DAIRY, options: [MILK] },
  { id: 'hot-chocolate', kind: 'drink', name: 'Hot chocolate', note: 'The big one. Comes with a marshmallow and a hug.', price: 220, contains: 'Contains milk, unless you pick oat. The marshmallow has gelatine.', options: [MILK, { name: 'Marshmallow', choices: [{ name: 'Yes', price: 0 }, { name: 'No, just the hug', price: 0 }] }] },

  { id: 'banana-bread', kind: 'crumb', name: 'Banana bread, buttered', note: 'Dense, warm, slightly smug.', price: 140, contains: 'Contains milk, gluten and egg.', options: [] },
  { id: 'toastie', kind: 'crumb', name: 'Cheese toastie, the messy kind', note: 'You’ll want a second napkin.', price: 220, contains: 'Contains milk and gluten.', options: [{ name: 'Mess', choices: [{ name: 'Normal', price: 0 }, { name: 'Extra cheese', price: 40 }] }] },
  { id: 'croissant', kind: 'crumb', name: 'Almond croissant', note: 'Always leaves evidence.', price: 190, contains: 'Contains milk, gluten, egg and nuts.', options: [] },
  { id: 'oven', kind: 'crumb', name: 'Whatever just came out of the oven', note: 'We don’t know either. It’s warm.', price: 150, contains: 'It changes all day. If you have an allergy, ask us before you order it.', options: [] },
];

export const SEATS: [name: string, note: string, seats: string][] = [
  ['By the window', 'Rocks when a bus goes past.', '2 seats'],
  ['The see-saw', 'Bring somebody your own weight.', '2 seats'],
  ['Where it started', 'Book ahead. People get emotional.', '4 seats'],
  ['Nearly level', 'We’re sorry about this one.', '4 seats'],
  ['The paperback', 'It’s holding up the leg. Don’t ask how it ends.', '2 seats'],
  ['Outside', 'The pavement wobbles as well.', '6 seats'],
];
/** The table that the website lets anybody order from, because the café is made up. For a real café, remove it. */
export const DEMO_TABLE = 3;
