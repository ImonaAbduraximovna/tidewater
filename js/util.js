export const money = (n) => `$${n.toFixed(2)}`;

export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

let teasPromise;
export function loadTeas() {
  teasPromise ??= fetch('data/teas.json').then((r) => {
    if (!r.ok) throw new Error(`Catalog request failed (${r.status})`);
    return r.json();
  });
  return teasPromise;
}
