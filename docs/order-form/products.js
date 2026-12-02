/* =====================================================================
   ORDER FORM SETTINGS — this is the only file you need to edit.

   - Change a price:            edit `price` on the product.
   - Rename a product:          edit `name`.
   - Hide a product:            put  //  in front of its whole { ... } block.
   - Add / change a field:      edit the product's `fields` list.

   FIELD TYPES you can use in `fields`:
     text      one-line answer            textarea  multi-line answer
     date      date picker                time      time picker
     number    number                     heading   section title (label + optional hint), not a question
     select    dropdown   (needs options: ['A', 'B'])
     radio     big tap buttons (needs options: ['A', 'B'])
     design    tappable design picker (needs options: a DESIGNS list below)
     repeat    list of rows, e.g. guests (needs columns, see Place card)
     file      photo / file upload (multiple: true allows several)
     textfile  text answer OR an uploaded file (e.g. monogram)

   Every field has:  id (unique within the product, no spaces),
   label (what the customer sees), required: true/false,
   and optional hint (small grey help text) and placeholder.
   ===================================================================== */

/* Design choices shown under "Choose design".
   Add a preview photo with  image: '/order-form/assets/designs/envelope-floral.jpg'
   or leave it out to show a plain colour swatch. */
const DESIGNS = {
  // TODO: replace with your real design names and preview images
  general: [
    { label: 'Classic', color: '#FDE3EC' },
    { label: 'Floral', color: '#E7EED9' },
    { label: 'Minimal', color: '#DDF1F0' },
  ],
};

/* Fields that several products share.
   Groom, bride and wedding date are typed once: when the customer moves to
   another item, these fill in automatically (they can still change them). */
const COUPLE = [
  { id: 'groom', label: "Groom's name", type: 'text', required: true, error: "Please enter the groom's name." },
  { id: 'bride', label: "Bride's name", type: 'text', required: true, error: "Please enter the bride's name." },
  { id: 'date', label: 'Wedding date', type: 'date', required: true, error: 'Please choose the wedding date.' },
];

/* Optional inspiration upload used on the card items instead of a design picker. */
const INSPIRATION = {
  id: 'inspiration', label: 'Inspiration photos', type: 'file', multiple: true, accept: 'image/*', required: false,
  hint: 'Upload any designs, colors or styles you like. We\'ll use them as a guide.',
};

window.ORDER_CONFIG = {
  businessName: '3K Kraft Studio',
  logo: { src: '/order-form/assets/logo.png', alt: '3K Kraft Studio' },

  /* Paste your Google Apps Script web app URL here (see README.md).
     While it is empty the form runs in PREVIEW MODE and sends nothing. */
  scriptUrl: 'https://script.google.com/macros/s/AKfycbzjhQhGihHocgAoPnnpqIZiEMP7STbIQ0WUsRyv3RWWWZaL3gUtOxCEoylVYFZOgdul/exec',

  downpaymentRate: 0.5,
  totalNote: 'Final total will be confirmed after the invitation quote. 50% downpayment required.',

  payment: {
    qrImage: '/order-form/assets/qr-placeholder.svg', // replace with your real QR image
    qrAlt: 'QR code for the 50% downpayment',
    proofRequired: false, // true = customers must upload proof of payment before submitting
    instructions: [
      'Scan the QR code with GCash, Maya or your banking app.',
      'Pay 50% of the estimated subtotal shown above.',
      'Upload a screenshot of your payment below, or send it to us on Messenger.',
    ],
  },

  shippingOptions: ['J&T', 'Lalamove'],
  shippingNote: "We're located in Taytay, Rizal. The shipping fee varies depending on your location and is shouldered by you. We'll tell you the exact amount once your order is ready for delivery.",
  productionNote: "Production takes 3–7 days depending on quantity, so please plan ahead. Need it sooner? We accept rush orders, subject to availability.",

  /* An optional notes box is added to the end of every item. Set to null to remove it. */
  itemNote: { label: 'Notes for this item', hint: 'Anything else we should know about this item?' },

  upload: {
    maxFileMB: 10,      // largest single file allowed (after photo compression)
    maxImagePx: 1600,   // photos are resized to this many pixels on the long side
    jpegQuality: 0.82,
  },

  confirmation: {
    title: 'Thank you!',
    message: 'We received your order and will contact you shortly to confirm the details and send your invitation quote.',
  },

  /* ------------------------------------------------------------------
     PRODUCTS — prices in PHP. `min` = minimum quantity (default 1).
     quoteOnly: true  → shows "To be quoted" and is not added to the total.
     fromPrice / priceNote (optional, quote items) → starting price and a short note on the item page.
     ------------------------------------------------------------------ */
  products: [
    // Shown in this order: alphabetical, with "Others" always last.
    {
      id: 'vow-booklet', name: 'Customized vows booklet', price: 150,
      fields: [
        ...COUPLE,
        { id: 'design', label: 'Design you chose', type: 'text', required: true, placeholder: 'Design name or number',
          link: { url: 'https://canva.link/o0la7pf0zuvv00w', text: 'See vows booklet designs' },
          hint: 'Open our designs, pick one, then type its name or number here.' },
        { id: 'monogram', label: 'Monogram', type: 'textfile', required: false, hint: 'Type your initials (e.g. J & M) or upload your own monogram.' },
      ],
    },
    {
      id: 'menu-card', name: 'Menu card', price: 15,
      fields: [
        { id: 'menu', label: 'Menu items', type: 'textarea', required: true, hint: 'One dish per line.' },
        INSPIRATION,
      ],
    },
    {
      id: 'money-envelope', name: 'Money envelope', price: 15,
      fields: [
        ...COUPLE,
        { id: 'theme', label: 'Theme (preferred color)', type: 'text', required: true, placeholder: 'e.g. sage green and ivory' },
        { id: 'design', label: 'Design you chose', type: 'text', required: true, placeholder: 'Design name or number',
          link: { url: 'https://canva.link/fth7h4q7v83c42s', text: 'See money envelope designs' },
          hint: 'Open our designs, pick one, then type its name or number here.' },
        { id: 'qr', label: 'QR codes', type: 'file', multiple: true, accept: 'image/*', required: false, hint: 'Upload the QR codes to print, e.g. GCash or Maya.' },
      ],
    },
    {
      id: 'note-card', name: 'Note card', price: 10,
      fields: [ // TODO confirm fields
        { id: 'message', label: 'Message on the card', type: 'textarea', required: true },
        INSPIRATION,
      ],
    },
    {
      id: 'place-card', name: 'Place card', price: 10,
      fields: [ // TODO confirm fields
        { id: 'names', label: 'List of names', type: 'textarea', required: true, hint: 'One name per line.' },
        INSPIRATION,
      ],
    },
    {
      id: 'place-card-photo', name: 'Place card (with picture)', price: 15,
      qtyFrom: 'attendees', // quantity follows the number of attendees listed
      fields: [
        {
          id: 'attendees', label: 'List of attendees', type: 'repeat', required: true,
          addLabel: 'Add attendee', itemName: 'attendee',
          columns: [
            { id: 'title', label: 'Title', type: 'select', options: ['Mr.', 'Ms.', 'Mrs.', 'Dr.', 'Engr.', 'Atty.', 'None'] },
            { id: 'first', label: 'First name', required: true },
            { id: 'surname', label: 'Surname' },
          ],
        },
        { id: 'photos', label: 'Pictures', type: 'file', multiple: true, accept: 'image/*', required: false, hint: 'You can select several photos at once.' },
        INSPIRATION,
      ],
    },
    {
      id: 'postcard', name: 'Postcard', price: 20,
      fields: [ // TODO confirm message field
        { id: 'photos', label: 'Pictures', type: 'file', multiple: true, accept: 'image/*', required: false,
          hint: 'Upload your photos here, or paste a link to them below.' },
        { id: 'photoLink', label: 'Or paste a link to your photos', reportLabel: 'Photo link', type: 'url', required: false, placeholder: 'https://drive.google.com/…',
          hint: 'Google Drive, Google Photos or Dropbox. Please set sharing to "Anyone with the link".' },
        INSPIRATION,
        { id: 'message', label: 'Message', type: 'textarea', required: false },
      ],
    },
    {
      id: 'scratch-card', name: 'Scratch card', price: 10,
      fields: [
        ...COUPLE,
        INSPIRATION,
      ],
    },
    {
      id: 'thank-you-tag', name: 'Thank you tag', price: 10,
      qtyFrom: 'names', // quantity follows the number of names listed
      fields: [
        {
          id: 'names', label: 'Names on the tags', type: 'repeat', required: true,
          addLabel: 'Add name', itemName: 'name', hint: 'One tag per name.',
          columns: [
            { id: 'title', label: 'Title', type: 'select', options: ['Mr.', 'Ms.', 'Mrs.', 'Dr.', 'Engr.', 'Atty.', 'None'] },
            { id: 'first', label: 'First name', required: true },
            { id: 'surname', label: 'Surname' },
          ],
        },
        { id: 'date', label: 'Wedding date', type: 'date', required: true, error: 'Please choose the wedding date.' },
        INSPIRATION,
        { id: 'message', label: 'Message', type: 'textarea', required: false, hint: 'Leave blank to use our standard thank-you message.' },
      ],
    },
    {
      id: 'wedding-fan', name: 'Wedding fan', price: 35,
      fields: [ // TODO confirm fields
        ...COUPLE,
        { id: 'design', label: 'Choose design', type: 'design', options: DESIGNS.general, required: true },
      ],
    },
    {
      id: 'invitation', name: 'Wedding invitation', price: null, quoteOnly: true, min: 5,
      fromPrice: 120, // starting price per invitation, shown as "From ₱120 each" (not added to the subtotal)
      priceNote: 'Starts at ₱120 per invitation (3 pages). The final price depends on the number of pages, paper and finish, and we\'ll confirm it in your quote.',
      itemNote: false, // "Additional details" below covers this, so no extra notes box
      fields: [
        ...COUPLE,
        { id: 'time', label: 'Wedding time', type: 'time', required: true, error: 'Please choose the wedding time.' },
        { id: 'ceremony', label: 'Ceremony venue', type: 'text', required: true, placeholder: 'Church or venue name and city', error: 'Please enter the ceremony venue.' },
        { id: 'reception', label: 'Reception venue', type: 'text', required: true, placeholder: 'Venue name and city', error: 'Please enter the reception venue.' },
        { id: 'website', label: 'Wedding website', type: 'text', required: false, placeholder: 'e.g. www.withjoy.com/juan-and-maria', autocapitalize: 'none' },
        { id: 'motif', label: 'Motif or color palette', type: 'textarea', rows: 2, required: false, placeholder: 'e.g. sage green, ivory and gold' },
        INSPIRATION,
        { id: 'monogram', label: 'Monogram', type: 'textfile', required: false, hint: 'Type your initials (e.g. J & M) or upload your own monogram.' },

        { type: 'heading', label: 'The finer details', hint: 'Fill in what you want printed on your invitation.' },
        { id: 'dresscode', label: 'Dress code', type: 'textarea', rows: 2, required: false, placeholder: 'e.g. Formal. Gentlemen in barong, ladies in pastel long dresses.' },
        { id: 'gifts', label: 'Note on gifts', type: 'textarea', rows: 2, required: false, placeholder: 'e.g. Your presence is our gift. If you wish, a monetary gift is appreciated.' },
        { id: 'additional', label: 'Additional details or other notes', type: 'textarea', rows: 3, required: false },

        { type: 'heading', label: 'The entourage', hint: "Skip anything that doesn't apply. For lists, put one name per line." },
        { id: 'groomparents', label: "Groom's parents", type: 'textarea', rows: 2, required: false, placeholder: 'Mr. Jose Santos\nMrs. Ana Santos' },
        { id: 'brideparents', label: "Bride's parents", type: 'textarea', rows: 2, required: false, placeholder: 'Mr. Pedro Reyes\nMrs. Luz Reyes' },
        { id: 'principal', label: 'Principal sponsors', type: 'textarea', rows: 4, required: false },
        { id: 'bestman', label: 'Best man', type: 'text', required: false },
        { id: 'maidofhonor', label: 'Maid of honor', type: 'text', required: false },
        { id: 'secondary', label: 'Secondary sponsors (veil, cord, candle)', type: 'textarea', rows: 3, required: false, placeholder: 'Veil: …\nCord: …\nCandle: …' },
        { id: 'groomsmen', label: 'Groomsmen', type: 'textarea', rows: 3, required: false },
        { id: 'bridesmaids', label: 'Bridesmaids', type: 'textarea', rows: 3, required: false },
        { id: 'ringbearer', label: 'Ring bearer', type: 'text', required: false },
        { id: 'biblebearer', label: 'Bible bearer', type: 'text', required: false },
        { id: 'coinbearer', label: 'Coin bearer', type: 'text', required: false },
        { id: 'flowergirls', label: 'Flower girls', type: 'textarea', rows: 2, required: false },
        { id: 'littlegroom', label: 'Little groom', type: 'text', required: false },
        { id: 'littlebride', label: 'Little bride', type: 'text', required: false },
      ],
    },
    {
      // Catch-all for anything not listed above. Priced by quote, like the invitation.
      id: 'others', name: 'Others', price: null, quoteOnly: true,
      fields: [
        { id: 'item', label: 'What item do you need?', type: 'text', required: true, placeholder: 'e.g. welcome sign, seating chart, stickers',
          error: 'Please tell us what item you need.' },
        ...COUPLE,
        { id: 'details', label: 'Details', type: 'textarea', required: false, hint: 'Size, colors, wording, or anything else we should know.' },
        INSPIRATION,
      ],
    },
  ],
};
