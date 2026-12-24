// What the pages share: talking to the server, and building elements.
import * as demo from './demo.ts';

/** Built for static hosting: the café runs in the visitor's browser */
export const DEMO = import.meta.env.VITE_DEMO === '1';
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  if (DEMO) return demo.call(path, body) as Promise<T>;
  let res: Response;
  try {
    res = await fetch('/api' + path, { method, headers: body === undefined ? undefined : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch { throw new Error('We can’t reach the café. Check your connection and try again.'); }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error ?? 'Something broke on our side. Please try again.');
  return data;
}

/** Calls `show` now and after every change. The browser reconnects by itself, unless the server answered with an error. */
export function live<T>(path: string, show: (data: T) => void, lost: () => void) {
  if (DEMO) return demo.watch(path, show, lost);
  let source: EventSource, timer = 0;
  const open = () => {
    source = new EventSource('/api' + path); source.onmessage = (e) => show(JSON.parse(e.data));
    source.onerror = () => { lost(); if (source.readyState === EventSource.CLOSED) timer = window.setTimeout(open, 5000); };
  };
  open(); return () => { clearTimeout(timer); source.close(); };
}
export const rupees = (n: number) => '₹' + n.toLocaleString('en-IN');

type Kid = Node | string | number | false | null | undefined;
/** Text always goes in as text, so a note from a guest can never become part of the page */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, unknown> = {}, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) if (v !== undefined && v !== false) { if (k in node) (node as unknown as Record<string, unknown>)[k] = v; else node.setAttribute(k, v === true ? '' : String(v)); }
  node.append(...kids.filter((k) => k || k === 0).map((k) => (k instanceof Node ? k : String(k)))); return node;
}
/** Replaces what is inside, and keeps the keyboard where it was (elements say who they are with data-f) */
export function redraw(root: Element, ...kids: Node[]) {
  const at = root.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.f : undefined; root.replaceChildren(...kids);
  if (at) (root.querySelector<HTMLElement>(`[data-f="${at}"]:not(:disabled)`) ?? root.querySelector<HTMLElement>('[data-f]:not(:disabled)'))?.focus();
}
export const quiet = matchMedia('(prefers-reduced-motion: reduce)'), still = () => quiet.matches;
