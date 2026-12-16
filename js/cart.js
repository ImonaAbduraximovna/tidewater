const KEY = 'tidewater.cart';

export const SIZES = [
  { grams: 50, factor: 1 },
  { grams: 100, factor: 1.85 },
  { grams: 250, factor: 4.2 },
];

export const FREE_SHIPPING = 45;

export function unitPrice(tea, grams) {
  const size = SIZES.find((s) => s.grams === grams) || SIZES[0];
  return Math.round(tea.price * size.factor * 100) / 100;
}

let items = read();
const listeners = new Set();

function read() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
}

function save() {
  localStorage.setItem(KEY, JSON.stringify(items));
  listeners.forEach((fn) => fn(items));
}

export const onChange = (fn) => listeners.add(fn);
export const getItems = () => items;
export const count = () => items.reduce((n, i) => n + i.qty, 0);

export function add(slug, grams, qty = 1) {
  const existing = items.find((i) => i.slug === slug && i.grams === grams);
  if (existing) existing.qty = Math.min(existing.qty + qty, 20);
  else items.push({ slug, grams, qty });
  save();
}

export function setQty(slug, grams, qty) {
  if (qty <= 0) items = items.filter((i) => !(i.slug === slug && i.grams === grams));
  else items.find((i) => i.slug === slug && i.grams === grams).qty = Math.min(qty, 20);
  save();
}

export function clear() {
  items = [];
  save();
}

export function totals(teas) {
  const lines = items
    .map((i) => {
      const tea = teas.find((t) => t.slug === i.slug);
      return tea ? { ...i, tea, unit: unitPrice(tea, i.grams), line: unitPrice(tea, i.grams) * i.qty } : null;
    })
    .filter(Boolean);
  const subtotal = Math.round(lines.reduce((s, l) => s + l.line, 0) * 100) / 100;
  return { lines, subtotal };
}
