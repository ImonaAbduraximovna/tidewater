# Tidewater Tea Co.

A storefront for a (fictional) small tea shop, built as a single-page app with plain JavaScript.

The product images are SVG tins generated from each tea's colour, so the whole catalog weighs a few kilobytes and new teas only need a line of JSON.

![Shop screenshot](screenshot.png)

## What it does

- Catalog loaded from `data/teas.json`
- Filter by type and caffeine, search by name, origin or flavour, sort by price / popularity / name
- Product pages with size options (50 / 100 / 250 g), quantity, stock warnings and brewing guide
- Slide-in cart with quantity controls, free-shipping threshold, focus trap and Esc to close
- Checkout with field-level validation, shipping options and live totals
- Order confirmation page
- Cart persists in `localStorage`
- Hash router (`#/`, `#/tea/:slug`, `#/checkout`, `#/order/:id`) with page titles and focus management
- Responsive, keyboard friendly, respects reduced motion

## Structure

```
index.html
css/style.css
data/teas.json      catalog
js/main.js          router, cart drawer, startup
js/views.js         shop, product, checkout and confirmation pages
js/cart.js          cart state and pricing
js/tin.js           SVG tin generator
js/util.js          helpers and catalog loading
```

## Run it

The catalog is fetched with `fetch()`, so open it through a local server rather than double-clicking the file:

```bash
python3 -m http.server
# http://localhost:8000
```

On GitHub Pages it works as is.

## Notes

This is a demo: no payment is taken and no data leaves the browser. Connecting it to Stripe Checkout or a headless commerce API would be the next step.
