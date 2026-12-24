# Baked.Ke shop

One-page shop: products with sizes, cart, pickup or delivery, date needed, words on a cake, M-Pesa payment.
Open `index.html` through any web host (GitHub Pages works). No build step.

## Put in the bakery's details
- `js/config.js`: town, WhatsApp, pickup text, days of notice.
- `js/products.js`: names, descriptions, photos, sizes, prices. Photos go in `images/` (720 x 600 or similar).
- The payments Worker (`worker-index.js`, kept outside this public repository): the same ids and prices in `CATALOGUE`, and real areas and fees in `DELIVERY_AREAS`.
  The Worker's price is the one charged.
- `index.html`: the opening heading. `privacy.html`: have the bakery check it.

The photos now are free Pexels stock samples. Replace them with the bakery's own before launch.

## Turn on M-Pesa
The site is a preview until `api` in `js/config.js` is filled in.
1. In Cloudflare create a new Worker for this bakery and paste in `worker-index.js`. Don't reuse another client's.
2. Create a KV namespace for it and bind it as `ORDERS_KV`.
3. Settings: `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_PASSKEY`, `MPESA_SHORTCODE`,
   `SHOP_NAME`, `ADMIN_TOKEN` (long and random), `CALLBACK_SECRET` (long and random),
   `ALLOWED_ORIGIN` (the site's address), `RESEND_API_KEY` and `OWNER_EMAIL`.
   - Paybill: `MPESA_SHORTCODE` is the Paybill number. Leave `MPESA_TILL` out.
   - Till: `MPESA_TILL` is the Till number, and `MPESA_SHORTCODE` is the store / head office number the passkey belongs to.
4. Put the Worker's address in `api` and test in the M-Pesa sandbox.
5. Go live with the bakery's own production keys and `MPESA_BASE_URL` = `https://api.safaricom.co.ke`.
   Till payments are tested here only against a stand-in for Safaricom, so make one small real payment first.

The orders dashboard is the existing one (`packages/admin/index.html`): make a copy with `API_URL` set to this Worker.
