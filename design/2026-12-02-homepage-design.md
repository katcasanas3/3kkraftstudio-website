# Homepage design: 3kkraftstudio.com

## Why
The domain currently forwards straight to the order form. The owner wants a real homepage that shows **what 3K Kraft Studio makes (products) and how it works with couples (services)**, so visitors understand the offer before ordering. The order form stays at `/order-form/`.

## Goals
- Show all products with prices, in the same names and order as the order form.
- Explain the services using facts the owner has already given (no invented offers).
- Make the two next steps obvious: **Start your order** and **Message us**.
- Look like the same brand as the order form.

## Non-goals
- No online shop or cart, and no blog. Ordering stays in the existing form.
- No new hosting or tools. It stays on GitHub Pages in `docs/`.

## Anti-goals (failure even if it works)
- Prices on the homepage drifting from the order form.
- Stock photos or made-up claims (testimonials, "free" offers) the owner didn't give.
- A heavy, slow page on mobile data.

## Approaches considered
1. **Static page in the same site, reading `products.js`** *(chosen: one sensible way)*. It has the same hosting, brand and icons, and one source of truth for products and prices.
2. WordPress / Canva / site builder. This was rejected because it adds a second login, a second place to update prices, and costs or badges.
3. Hand-written product list on the homepage. This was rejected because prices would drift from the form.

## Decided
- **Page:** `docs/index.html` replaces the current redirect. It's mobile-first and uses the brand tokens from the order form: cream page `#FFFBEF`, white cards, pink buttons `#D42A63`, Nunito body, Naughty Monster headings falling back to Fredoka.
- **Shared data:** loads `/order-form/products.js` and `/order-form/icons.js`. The product grid is built from `ORDER_CONFIG.products` (name, icon, `price` or `fromPrice` / quote label).
- **Sections, in order:**
  1. **Hero:** logo, headline "Custom wedding stationery, handmade in Taytay, Rizal", short line, buttons **Start your order** → `/order-form/` and **Message us** → `https://m.me/3kkraftstudio`.
  2. **Our products:** a tile grid (icon, name, price label). Each tile links to `/order-form/?item=<id>`.
  3. **Services:** custom designs from your inspiration photos · wedding invitations by quote (from ₱120, min. 5) · rush orders subject to availability · shipping via J&T / Lalamove from Taytay, Rizal. Texts come from the existing config where possible (`productionNote`, `shippingNote`).
  4. **How it works:** choose items → add details → pay 50% downpayment → we confirm → production 3–7 days → shipped.
  5. **Our work:** photo gallery. It uses placeholders until the owner supplies photo files. Photos are resized to WebP in the browser and stored in `docs/assets/gallery/`.
  6. **Closing call to action + footer:** Start your order, Taytay Rizal, Facebook `https://www.facebook.com/3kkraftstudio/`, TikTok `https://www.tiktok.com/@3kkraftstudio`.
- **Order form change:** support `?item=<id>` to pre-select that product's tile on load.
- **Navigation:** none beyond the buttons; it's a single short page (matches the original "no nav" brief).

## Left to the builder
- Exact copy polish within the facts above, section spacing, and the tile layout on desktop (more columns).
- Lightweight SEO: title, description, Open Graph image (logo on cream).

## Open (owner)
- Gallery photo files: where they are saved.
