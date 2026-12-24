/** Shapes shared by the server and the browser. Money is whole rupees. */
export interface Choice { name: string; price: number }
export interface OptionGroup { name: string; choices: Choice[] }
export interface MenuItem {
  id: string;
  kind: 'drink' | 'crumb';
  name: string;
  note: string;
  /** A whole sentence about allergens */
  contains: string;
  price: number;
  options: OptionGroup[];
  soldOut: boolean;
}

export const STATUSES = ['new', 'making', 'ready', 'done'] as const;
export type Status = (typeof STATUSES)[number];

export interface OrderLine { itemId: string; name: string; options: string[]; quantity: number; unitPrice: number }
export interface Order {
  id: string;
  number: number;
  table: number;
  status: Status;
  paid: boolean;
  note: string;
  lines: OrderLine[];
  total: number;
  createdAt: number;
}

export interface CartLine { itemId: string; quantity: number; choices: number[] }
export interface Table { number: number; token: string }
