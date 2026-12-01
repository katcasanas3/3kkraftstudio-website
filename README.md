# Wedding stationery order form

This is a single-page order form. Each order lands in **your email** and as a **new row in a Google Sheet**. Every uploaded photo and proof of payment is saved in **Google Drive**, one folder per order. It costs nothing to run.

```
index.html     the page
products.js    ← EDIT THIS: products, prices, fields, payment text, QR image, script URL
styles.css     colours and fonts (brand tokens at the top)
app.js         form logic (no need to touch)
assets/        logo, QR code, design preview images
apps-script/Code.gs   the code that receives orders (pasted into Google)
```

## Everyday edits (all in `products.js`)
| To… | Do this |
|---|---|
| Change a price | Edit `price:` on the product |
| Hide a product | Put `//` in front of each line of its `{ ... }` block |
| Add or change a field | Edit that product's `fields:` list (field types are listed at the top of the file) |
| Link to a Canva design catalogue | Add `link: { url: '…', text: 'See designs' }` to a field (as on money envelope and vow booklet) |
| Add tappable design choices | Edit `DESIGNS` at the top. Put preview photos in `assets/designs/` and set `image: 'assets/designs/name.jpg'` |
| Per-item notes box | `itemNote` changes its wording. Set it to `null` to remove it from every item |
| Change payment wording | Edit `payment.instructions` |
| Swap the QR code | Save it as `assets/qr.png` and set `payment.qrImage: 'assets/qr.png'` |
| Swap the logo | Save it in `assets/` and set `logo.src` |
| Brand colours | Edit the variables at the top of `styles.css` |
| Heading font | Put `NaughtyMonster-Regular.woff2` (or `.otf` / `.ttf`) in `assets/fonts/`. Until then, headings use Fredoka. Check that your font licence covers website use. |

## How customers move through the form
1. **Items:** tap tiles to pick products.
2. **Details:** one item at a time ("Item 1 of 3"), with chips to jump between items.
3. **Your info:** name, contact number, address, shipping.
4. **Review & pay:** summary with Edit links, QR code, proof of payment, notes, Submit.

The bottom bar always shows the subtotal plus Back and Next buttons. The phone's back button also steps backwards.

Fields still marked `// TODO confirm` are placeholders. Check them before going live.

## One-time setup (about 15 minutes)

### 1. Create the Google Sheet and script
1. In Google Drive, create a new Google Sheet, e.g. **Stationery Orders**.
2. In the Sheet, open **Extensions → Apps Script**.
3. Delete the sample code, paste in all of `apps-script/Code.gs`, and set `OWNER_EMAIL` and `BUSINESS_NAME` at the top. Click **Save**.
4. Choose the `setup` function in the toolbar and click **Run**. Approve the permissions; Google will warn that the app is unverified, so click **Advanced → Go to project**. This creates the header row and an **Orders** folder in your Drive.

### 2. Publish the script as a web app
1. Click **Deploy → New deployment → ⚙ → Web app**.
2. Set **Execute as** to **Me** and **Who has access** to **Anyone**.
3. Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).
4. Paste it into `products.js` → `scriptUrl: 'https://script.google.com/macros/s/…/exec'`.

> After editing `Code.gs` later, go to **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**. That keeps the same URL.

### 3. Put the page on your domain
**Netlify (simplest):**
1. Sign up at netlify.com, then go to **Add new site → Deploy manually** and drag this whole folder in (you can leave out `apps-script/` and `README.md`).
2. **Domain management → Add a domain**: enter your domain or a subdomain like `order.yourdomain.com`, then add the DNS record Netlify shows you at your domain registrar. HTTPS turns on automatically.

Cloudflare Pages works the same way and is just as good.

### 4. Test before sharing the link
- Place a test order with a few photos. Check that the email arrives, the Sheet has a new row, and the Drive folder has the files.
- Delete the test row and folder afterwards.

## How it behaves
- **Preview mode:** while `scriptUrl` is empty, a yellow banner shows and submissions go nowhere. This is safe for trying the form out.
- **Totals:** the subtotal is an estimate made in the browser. The invitation shows "To be quoted" and is left out. You confirm the final amount with the customer.
- **Invitation-only orders** don't need a downpayment yet, so the proof-of-payment upload is hidden for them.
- **Photos** are shrunk on the phone (1600 px, JPEG) before upload, which makes sending fast even on mobile data.
- **Double-tapping submit** cannot create two orders. Each order has a unique reference (e.g. `ORD-261201-K7Q2M`), and the script ignores repeats.
- **Order status:** the last Sheet column starts as `New`. Change it yourself (Confirmed, Paid, Shipped…). If an upload fails mid-way it shows `ERROR: …`.
- **Limits:** a free Gmail account can send about 100 order emails a day. A single order can carry roughly 40 MB of files after compression.
