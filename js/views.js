import { tin } from './tin.js';
import * as cart from './cart.js';
import { money, esc, cap } from './util.js';

const TYPES = ['black', 'green', 'oolong', 'white', 'herbal'];
const CAFFEINE = { none: 'Caffeine-free', low: 'Low caffeine', medium: 'Some caffeine', high: 'High caffeine' };

// Shop filters survive navigating to a product and back.
const filters = { type: 'all', caffeine: 'any', sort: 'popular', q: '' };

// ---------------------------------------------------------------- shop

export function shopView(root, teas) {
  const shelf = [...teas].sort((a, b) => b.popularity - a.popularity).slice(0, 5);

  root.innerHTML = `
    <section class="intro">
      <div class="intro-text">
        <h1>Loose-leaf tea, packed the week it ships.</h1>
        <p>Twelve teas we buy directly from small gardens, sold in 50, 100 and 250 g tins. Every order is weighed and sealed by hand in our Portland back room.</p>
      </div>
      <div class="shelf" aria-hidden="true">
        ${shelf.map((t) => `<a href="#/tea/${t.slug}" tabindex="-1">${tin(t)}</a>`).join('')}
      </div>
    </section>

    <section class="catalog" aria-labelledby="catalogTitle">
      <div class="catalog-head">
        <h2 id="catalogTitle">All teas</h2>
        <div class="chips" role="group" aria-label="Tea type">
          ${['all', ...TYPES].map((t) => `<button class="chip" data-type="${t}" aria-pressed="${filters.type === t}">${t === 'all' ? 'All' : cap(t)}</button>`).join('')}
        </div>
        <div class="controls">
          <input type="search" id="q" placeholder="Search by name or flavour" value="${esc(filters.q)}" aria-label="Search teas">
          <select id="caffeine" aria-label="Caffeine">
            <option value="any">Any caffeine</option>
            ${Object.entries(CAFFEINE).map(([k, v]) => `<option value="${k}" ${filters.caffeine === k ? 'selected' : ''}>${v}</option>`).join('')}
          </select>
          <select id="sort" aria-label="Sort">
            <option value="popular">Most popular</option>
            <option value="price-asc">Price, low to high</option>
            <option value="price-desc">Price, high to low</option>
            <option value="name">Name</option>
          </select>
        </div>
      </div>
      <p class="result-count" id="resultCount" aria-live="polite"></p>
      <ul class="grid" id="grid"></ul>
    </section>`;

  root.querySelector('#sort').value = filters.sort;
  const grid = root.querySelector('#grid');

  function draw() {
    const q = filters.q.toLowerCase();
    const list = teas
      .filter((t) => filters.type === 'all' || t.type === filters.type)
      .filter((t) => filters.caffeine === 'any' || t.caffeine === filters.caffeine)
      .filter((t) => !q || [t.name, t.origin, ...t.notes].join(' ').toLowerCase().includes(q))
      .sort({
        popular: (a, b) => b.popularity - a.popularity,
        'price-asc': (a, b) => a.price - b.price,
        'price-desc': (a, b) => b.price - a.price,
        name: (a, b) => a.name.localeCompare(b.name),
      }[filters.sort]);

    root.querySelector('#resultCount').textContent = `${list.length} ${list.length === 1 ? 'tea' : 'teas'}`;

    grid.innerHTML = list.length
      ? list.map((t) => `
        <li class="card ${t.stock === 0 ? 'sold-out' : ''}">
          <a href="#/tea/${t.slug}">
            <div class="card-tin">${tin(t, { size: 'sm' })}</div>
            <h3>${esc(t.name)}</h3>
            <p class="card-origin">${esc(t.origin)}</p>
            <p class="card-notes">${t.notes.map(esc).join(', ')}</p>
            <p class="card-price">${t.stock === 0 ? 'Sold out' : `from ${money(t.price)}`}</p>
          </a>
        </li>`).join('')
      : `<li class="no-results">No teas match. <button class="link" id="resetFilters">Clear filters</button></li>`;
  }

  root.querySelector('.chips').addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    filters.type = chip.dataset.type;
    root.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', c === chip));
    draw();
  });
  root.querySelector('#q').addEventListener('input', (e) => { filters.q = e.target.value.trim(); draw(); });
  root.querySelector('#caffeine').addEventListener('change', (e) => { filters.caffeine = e.target.value; draw(); });
  root.querySelector('#sort').addEventListener('change', (e) => { filters.sort = e.target.value; draw(); });
  grid.addEventListener('click', (e) => {
    if (e.target.id !== 'resetFilters') return;
    Object.assign(filters, { type: 'all', caffeine: 'any', q: '' });
    shopView(root, teas);
  });

  draw();
  return 'Tidewater Tea Co.';
}

// ---------------------------------------------------------------- product

export function productView(root, teas, slug) {
  const tea = teas.find((t) => t.slug === slug);
  if (!tea) return notFound(root);

  const related = teas.filter((t) => t.type === tea.type && t.slug !== tea.slug).slice(0, 3);
  let grams = 50;
  let qty = 1;

  root.innerHTML = `
    <a class="back" href="#/">Back to all teas</a>
    <article class="product">
      <div class="product-tin">${tin(tea, { size: 'lg' })}</div>
      <div class="product-info">
        <p class="product-kicker">${cap(tea.type)} tea from ${esc(tea.origin)}</p>
        <h1>${esc(tea.name)}</h1>
        <p class="product-desc">${esc(tea.description)}</p>
        <p class="tasting">Tastes like ${tea.notes.map((n) => `<span>${esc(n)}</span>`).join('')}</p>

        <fieldset class="sizes" ${tea.stock === 0 ? 'disabled' : ''}>
          <legend>Size</legend>
          ${cart.SIZES.map((s, i) => `
            <label>
              <input type="radio" name="size" value="${s.grams}" ${i === 0 ? 'checked' : ''}>
              <span class="size-g">${s.grams} g</span>
              <span class="size-p">${money(cart.unitPrice(tea, s.grams))}</span>
            </label>`).join('')}
        </fieldset>

        ${tea.stock === 0
          ? `<p class="stock out">Sold out. The next harvest usually arrives in spring.</p>`
          : `<div class="buy">
              <div class="stepper" aria-label="Quantity">
                <button type="button" data-step="-1" aria-label="Fewer">−</button>
                <output id="qty">1</output>
                <button type="button" data-step="1" aria-label="More">+</button>
              </div>
              <button class="primary" id="addBtn">Add to cart</button>
              <span class="buy-total" id="addPrice">${money(tea.price)}</span>
            </div>
            ${tea.stock < 10 ? `<p class="stock">Only ${tea.stock} tins left.</p>` : ''}`}

        <section class="brew">
          <h2>How to brew it</h2>
          <dl>
            <div><dt>Water</dt><dd>${tea.brew.temp} °C</dd></div>
            <div><dt>Steep</dt><dd>${tea.brew.minutes} min</dd></div>
            <div><dt>Leaf</dt><dd>${tea.brew.grams} g per cup</dd></div>
          </dl>
          <p>A 50 g tin makes about ${Math.floor(50 / tea.brew.grams)} cups.</p>
        </section>
      </div>
    </article>

    ${related.length ? `
      <section class="related">
        <h2>Other ${tea.type} teas</h2>
        <ul class="grid grid-small">
          ${related.map((t) => `
            <li class="card"><a href="#/tea/${t.slug}">
              <div class="card-tin">${tin(t, { size: 'sm' })}</div>
              <h3>${esc(t.name)}</h3>
              <p class="card-price">from ${money(t.price)}</p>
            </a></li>`).join('')}
        </ul>
      </section>` : ''}`;

  if (tea.stock === 0) return tea.name;

  const priceEl = root.querySelector('#addPrice');
  const update = () => {
    root.querySelector('#qty').textContent = qty;
    priceEl.textContent = money(cart.unitPrice(tea, grams) * qty);
  };

  root.querySelector('.sizes').addEventListener('change', (e) => { grams = Number(e.target.value); update(); });
  root.querySelector('.stepper').addEventListener('click', (e) => {
    const step = Number(e.target.dataset.step);
    if (!step) return;
    qty = Math.max(1, Math.min(10, qty + step));
    update();
  });
  root.querySelector('#addBtn').addEventListener('click', () => {
    cart.add(tea.slug, grams, qty);
    document.dispatchEvent(new CustomEvent('cart:open', { detail: { added: tea.name } }));
  });

  return tea.name;
}

// ---------------------------------------------------------------- checkout

const SHIPPING = {
  standard: { label: 'Standard', days: '3–5 business days', price: 4.9 },
  express: { label: 'Express', days: '1–2 business days', price: 9.9 },
};

export function shippingCost(method, subtotal) {
  if (method === 'standard' && subtotal >= cart.FREE_SHIPPING) return 0;
  return SHIPPING[method].price;
}

export function checkoutView(root, teas) {
  const { lines, subtotal } = cart.totals(teas);
  if (!lines.length) {
    root.innerHTML = `
      <div class="empty-page">
        <h1>Your cart is empty</h1>
        <p>Add a tea or two, then come back here to check out.</p>
        <a class="primary" href="#/">Browse teas</a>
      </div>`;
    return 'Checkout';
  }

  root.innerHTML = `
    <h1 class="page-title">Checkout</h1>
    <div class="checkout">
      <form id="checkoutForm" novalidate>
        <fieldset>
          <legend>Contact</legend>
          ${field('email', 'Email', 'email', 'email')}
        </fieldset>
        <fieldset>
          <legend>Delivery address</legend>
          ${field('name', 'Full name', 'text', 'name')}
          ${field('address', 'Street and house number', 'text', 'street-address')}
          <div class="two">
            ${field('city', 'City', 'text', 'address-level2')}
            ${field('zip', 'ZIP code', 'text', 'postal-code')}
          </div>
        </fieldset>
        <fieldset class="shipping">
          <legend>Shipping</legend>
          ${Object.entries(SHIPPING).map(([k, s], i) => `
            <label>
              <input type="radio" name="shipping" value="${k}" ${i === 0 ? 'checked' : ''}>
              <span><strong>${s.label}</strong> ${s.days}</span>
              <span class="ship-price" data-method="${k}"></span>
            </label>`).join('')}
        </fieldset>
        <p class="demo-note">This is a demo store. No payment is taken and nothing will ship.</p>
        <button class="primary wide" type="submit">Place order</button>
      </form>

      <aside class="summary" aria-label="Order summary">
        <ul>
          ${lines.map((l) => `
            <li>
              <div class="sum-tin">${tin(l.tea, { size: 'xs' })}<span class="badge">${l.qty}</span></div>
              <div><strong>${esc(l.tea.name)}</strong><br><span class="muted">${l.grams} g</span></div>
              <span>${money(l.line)}</span>
            </li>`).join('')}
        </ul>
        <dl>
          <div><dt>Subtotal</dt><dd>${money(subtotal)}</dd></div>
          <div><dt>Shipping</dt><dd id="shipCost"></dd></div>
          <div class="grand"><dt>Total</dt><dd id="grandTotal"></dd></div>
        </dl>
      </aside>
    </div>`;

  const form = root.querySelector('#checkoutForm');

  const refresh = () => {
    const method = form.shipping.value;
    const ship = shippingCost(method, subtotal);
    root.querySelectorAll('.ship-price').forEach((el) => {
      const p = shippingCost(el.dataset.method, subtotal);
      el.textContent = p === 0 ? 'Free' : money(p);
    });
    root.querySelector('#shipCost').textContent = ship === 0 ? 'Free' : money(ship);
    root.querySelector('#grandTotal').textContent = money(subtotal + ship);
  };
  form.addEventListener('change', refresh);
  refresh();

  const rules = {
    email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Enter an email like name@example.com.'),
    name: (v) => (v.length >= 2 ? '' : 'Enter the name for the delivery.'),
    address: (v) => (v.length >= 5 ? '' : 'Enter a street and house number.'),
    city: (v) => (v.length >= 2 ? '' : 'Enter a city.'),
    zip: (v) => (/^\d{5}(-\d{4})?$/.test(v) ? '' : 'Use a 5-digit ZIP code.'),
  };

  const check = (name) => {
    const input = form[name];
    const msg = rules[name](input.value.trim());
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    form.querySelector(`#${name}-error`).textContent = msg;
    return !msg;
  };

  Object.keys(rules).forEach((name) => {
    form[name].addEventListener('blur', () => form[name].value && check(name));
    form[name].addEventListener('input', () => form[name].getAttribute('aria-invalid') === 'true' && check(name));
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const bad = Object.keys(rules).filter((n) => !check(n));
    if (bad.length) { form[bad[0]].focus(); return; }

    const method = form.shipping.value;
    const order = {
      id: `TW-${Date.now().toString().slice(-6)}`,
      email: form.email.value.trim(),
      name: form.name.value.trim(),
      address: `${form.address.value.trim()}, ${form.city.value.trim()} ${form.zip.value.trim()}`,
      method,
      lines: lines.map((l) => ({ name: l.tea.name, grams: l.grams, qty: l.qty, line: l.line })),
      subtotal,
      shipping: shippingCost(method, subtotal),
    };
    localStorage.setItem('tidewater.lastOrder', JSON.stringify(order));
    cart.clear();
    location.hash = `#/order/${order.id}`;
  });

  return 'Checkout';
}

function field(name, label, type, autocomplete) {
  return `
    <label class="field">
      <span>${label}</span>
      <input name="${name}" type="${type}" autocomplete="${autocomplete}" aria-describedby="${name}-error">
      <small class="error" id="${name}-error"></small>
    </label>`;
}

// ---------------------------------------------------------------- confirmation

export function orderView(root, id) {
  let order = null;
  try { order = JSON.parse(localStorage.getItem('tidewater.lastOrder')); } catch { /* ignore */ }
  if (!order || order.id !== id) return notFound(root);

  const method = SHIPPING[order.method];
  root.innerHTML = `
    <div class="confirm">
      <h1>Thanks, ${esc(order.name.split(' ')[0])}. Your order is in.</h1>
      <p>Order <strong>${order.id}</strong>. A confirmation would go to ${esc(order.email)}.
         ${method.label} delivery to ${esc(order.address)}, ${method.days.toLowerCase()}.</p>
      <table>
        <tbody>
          ${order.lines.map((l) => `<tr><td>${l.qty} × ${esc(l.name)}, ${l.grams} g</td><td>${money(l.line)}</td></tr>`).join('')}
          <tr><td>Shipping</td><td>${order.shipping === 0 ? 'Free' : money(order.shipping)}</td></tr>
        </tbody>
        <tfoot><tr><td>Total</td><td>${money(order.subtotal + order.shipping)}</td></tr></tfoot>
      </table>
      <a class="primary" href="#/">Keep shopping</a>
    </div>`;
  return 'Order confirmed';
}

export function notFound(root) {
  root.innerHTML = `
    <div class="empty-page">
      <h1>We couldn't find that page</h1>
      <p>The link may be old, or the tea is no longer in our range.</p>
      <a class="primary" href="#/">See all teas</a>
    </div>`;
  return 'Not found';
}
