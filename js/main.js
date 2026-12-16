import { loadTeas, money, esc } from './util.js';
import * as cart from './cart.js';
import { tin } from './tin.js';
import { shopView, productView, checkoutView, orderView, notFound } from './views.js';

const app = document.getElementById('app');
const drawer = document.getElementById('drawer');
const cartBtn = document.getElementById('cartBtn');
let teas = [];

// ---------------------------------------------------------------- routing

const routes = [
  [/^#?\/?$/, () => shopView(app, teas)],
  [/^#\/tea\/([\w-]+)$/, (m) => productView(app, teas, m[1])],
  [/^#\/checkout$/, () => checkoutView(app, teas)],
  [/^#\/order\/([\w-]+)$/, (m) => orderView(app, m[1])],
];

function route() {
  const hash = location.hash || '#/';
  let title = null;
  for (const [pattern, view] of routes) {
    const match = hash.match(pattern);
    if (match) { title = view(match); break; }
  }
  if (title === null) title = notFound(app);

  document.title = title === 'Tidewater Tea Co.' ? title : `${title} | Tidewater Tea Co.`;
  closeDrawer(false);
  window.scrollTo(0, 0);
  // move focus to the new page's heading so screen readers announce the change
  const h1 = app.querySelector('h1');
  if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
}

// ---------------------------------------------------------------- cart drawer

function renderCart(note) {
  const { lines, subtotal } = cart.totals(teas);
  const n = cart.count();
  cartBtn.querySelector('.count').textContent = n;
  cartBtn.setAttribute('aria-label', `Cart, ${n} ${n === 1 ? 'item' : 'items'}`);

  const body = drawer.querySelector('.drawer-body');
  if (!lines.length) {
    body.innerHTML = '<p class="drawer-empty">Nothing here yet.</p>';
    drawer.querySelector('.drawer-foot').hidden = true;
    return;
  }

  const toFree = cart.FREE_SHIPPING - subtotal;
  body.innerHTML = `
    ${note ? `<p class="drawer-note">${esc(note)} added.</p>` : ''}
    <ul class="lines">
      ${lines.map((l) => `
        <li data-slug="${l.slug}" data-grams="${l.grams}">
          <div class="line-tin">${tin(l.tea, { size: 'xs' })}</div>
          <div class="line-info">
            <a href="#/tea/${l.slug}">${esc(l.tea.name)}</a>
            <span class="muted">${l.grams} g, ${money(l.unit)} each</span>
            <div class="stepper small">
              <button data-step="-1" aria-label="Remove one">−</button>
              <output>${l.qty}</output>
              <button data-step="1" aria-label="Add one">+</button>
            </div>
          </div>
          <span class="line-total">${money(l.line)}</span>
        </li>`).join('')}
    </ul>`;

  const foot = drawer.querySelector('.drawer-foot');
  foot.hidden = false;
  foot.querySelector('.subtotal').textContent = money(subtotal);
  foot.querySelector('.ship-hint').textContent = toFree > 0
    ? `Spend ${money(toFree)} more for free standard shipping.`
    : 'Standard shipping is free on this order.';
}

let lastFocus = null;

function openDrawer(note) {
  renderCart(note);
  lastFocus = document.activeElement;
  drawer.hidden = false;
  document.body.classList.add('drawer-open');
  requestAnimationFrame(() => drawer.classList.add('open'));
  drawer.querySelector('.drawer-close').focus();
}

function closeDrawer(restoreFocus = true) {
  if (drawer.hidden) return;
  drawer.classList.remove('open');
  document.body.classList.remove('drawer-open');
  drawer.hidden = true;
  if (restoreFocus && lastFocus) lastFocus.focus();
}

cartBtn.addEventListener('click', () => openDrawer());
drawer.querySelector('.drawer-close').addEventListener('click', () => closeDrawer());
drawer.querySelector('.scrim').addEventListener('click', () => closeDrawer());
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });
document.addEventListener('cart:open', (e) => openDrawer(e.detail?.added));

drawer.addEventListener('click', (e) => {
  const step = Number(e.target.dataset.step);
  if (!step) return;
  const li = e.target.closest('li');
  const item = cart.getItems().find((i) => i.slug === li.dataset.slug && i.grams === Number(li.dataset.grams));
  cart.setQty(item.slug, item.grams, item.qty + step);
});

// keep Tab inside the open drawer
drawer.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab') return;
  const focusable = [...drawer.querySelectorAll('button, a[href]')].filter((el) => el.offsetParent);
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});

cart.onChange(() => renderCart());

// ---------------------------------------------------------------- start

loadTeas()
  .then((data) => {
    teas = data;
    renderCart();
    window.addEventListener('hashchange', route);
    route();
  })
  .catch((err) => {
    app.innerHTML = `<div class="empty-page"><h1>The shop didn't load</h1><p>${esc(err.message)}. Refresh the page to try again.</p></div>`;
  });
