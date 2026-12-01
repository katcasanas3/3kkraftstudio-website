/* =====================================================================
   ORDER FORM SETTINGS — this is the only file you need to edit.

   - Change a price:            edit `price` on the product.
   - Rename a product:          edit `name`.
   - Hide a product:            put  //  in front of its whole { ... } block.
   - Add / change a field:      edit the product's `fields` list.

   FIELD TYPES you can use in `fields`:
     text      one-line answer            textarea  multi-line answer
     date      date picker                number    number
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
  envelope: [
    { label: 'Classic', color: '#FDE3EC' },
    { label: 'Floral', color: '#E7EED9' },
    { label: 'Minimal', color: '#DDF1F0' },
    { label: 'Rustic', color: '#FEF0C2' },
  ],
  vows: [
    { label: 'Classic', color: '#FDE3EC' },
    { label: 'Floral', color: '#E7EED9' },
    { label: 'Minimal', color: '#DDF1F0' },
  ],
  scratch: [
    { label: 'Heart', color: '#E7EED9' },
    { label: 'Classic', color: '#FDE3EC' },
    { label: 'Minimal', color: '#DDF1F0' },
  ],
  menu: [
    { label: 'Classic', color: '#FDE3EC' },
    { label: 'Floral', color: '#E7EED9' },
    { label: 'Minimal', color: '#DDF1F0' },
  ],
  general: [
    { label: 'Classic', color: '#FDE3EC' },
    { label: 'Floral', color: '#E7EED9' },
    { label: 'Minimal', color: '#DDF1F0' },
  ],
};

/* Fields that several products share. */
const COUPLE = [
  { id: 'groom', label: 'Name of groom', type: 'text', required: true },
  { id: 'bride', label: 'Name of bride', type: 'text', required: true },
  { id: 'date', label: 'Wedding date', type: 'date', required: true },
];

window.ORDER_CONFIG = {
  businessName: '3K Kraft Studio',
  logo: { src: '/order-form/assets/logo.png', alt: '3K Kraft Studio' },

  /* Paste your Google Apps Script web app URL here (see README.md).
     While it is empty the form runs in PREVIEW MODE and sends nothing. */
  scriptUrl: 'https://script.google.com/macros/s/AKfycbzjhQhGihHocgAoPnnpqIZiEMP7STbIQ0WUsRyv3RWWWZaL3gUtOxCEoylVYFZOgdul/exec',

  downpaymentRate: 0.5,
  totalNote: 'Final total will be confirmed after invitation quote. 50% downpayment required.',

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

  /* An optional notes box is added to the end of every item. Set to null to remove it. */
  itemNote: { label: 'Notes for this item', hint: 'Anything else we should know about this item?' },

  upload: {
    maxFileMB: 10,      // largest single file allowed (after photo compression)
    maxImagePx: 1600,   // photos are resized to this many pixels on the long side
    jpegQuality: 0.82,
  },

  confirmation: {
    title: 'Thank you!',
    message: 'We received your order and will contact you shortly to confirm details and send your invitation quote.',
  },

  /* ------------------------------------------------------------------
     PRODUCTS — prices in PHP. `min` = minimum quantity (default 1).
     quoteOnly: true  → shows "To be quoted" and is not added to the total.
     ------------------------------------------------------------------ */
  products: [
    {
      id: 'name-card', name: 'Name card', price: 10,
      fields: [ // TODO confirm fields
        { id: 'names', label: 'List of names', type: 'textarea', required: true, hint: 'One name per line.' },
        { id: 'design', label: 'Choose design', type: 'design', options: DESIGNS.general, required: true },
      ],
    },
    {
      id: 'thank-you-card', name: 'Thank you card', price: 10,
      fields: [ // TODO confirm fields
        { id: 'names', label: 'Names on the card', type: 'text', required: true, placeholder: 'e.g. Juan & Maria' },
        { id: 'date', label: 'Wedding date', type: 'date', required: true },
        { id: 'design', label: 'Choose design', type: 'design', options: DESIGNS.general, required: true },
        { id: 'message', label: 'Message', type: 'textarea', required: false, hint: 'Leave blank to use our standard thank-you message.' },
      ],
    },
    {
      id: 'note-card', name: 'Note card', price: 10,
      fields: [ // TODO confirm fields
        { id: 'message', label: 'Message on the card', type: 'textarea', required: true },
        { id: 'design', label: 'Choose design', type: 'design', options: DESIGNS.general, required: true },
      ],
    },
    {
      id: 'scratch-card', name: 'Scratch card', price: 10,
      fields: [
        { id: 'design', label: 'Choose design', type: 'design', options: DESIGNS.scratch, required: true },
        ...COUPLE,
      ],
    },
    {
      id: 'money-envelope', name: 'Money envelope', price: 15,
      fields: [
        ...COUPLE,
        { id: 'theme', label: 'Theme (preferred colour)', type: 'text', required: true, placeholder: 'e.g. sage green and ivory' },
        { id: 'design', label: 'Design you chose', type: 'text', required: true, placeholder: 'Design name or number',
          link: { url: 'https://canva.link/fth7h4q7v83c42s', text: 'See money envelope designs' },
          hint: 'Open our designs, pick one, then type its name or number here.' },
        { id: 'qr', label: 'QR codes', type: 'file', multiple: true, accept: 'image/*', required: false, hint: 'Upload the QR codes to print, e.g. GCash or Maya.' },
      ],
    },
    {
      id: 'menu-card', name: 'Menu card', price: 15,
      fields: [
        { id: 'menu', label: 'List of menu', type: 'textarea', required: true, hint: 'One dish per line.' },
        { id: 'design', label: 'Choose design', type: 'design', options: DESIGNS.menu, required: true },
      ],
    },
    {
      id: 'place-card', name: 'Place card (with picture)', price: 15,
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
        // TODO confirm: does the place card still need a photo upload?
        { id: 'photos', label: 'Pictures', type: 'file', multiple: true, accept: 'image/*', required: false, hint: 'You can select several photos at once.' },
      ],
    },
    {
      id: 'postcard', name: 'Postcard (with picture)', price: 20,
      fields: [ // TODO confirm design + message fields
        // Uploads are optional; customers can also send a link or send photos later.
        { id: 'photos', label: 'Pictures', type: 'file', multiple: true, accept: 'image/*', required: false,
          hint: 'Upload your photos here, or paste a link to them below.' },
        { id: 'photoLink', label: 'Or paste a link to your photos', reportLabel: 'Photo link', type: 'url', required: false, placeholder: 'https://drive.google.com/…',
          hint: 'Google Drive, Google Photos or Dropbox. Please set sharing to "Anyone with the link".' },
        { id: 'design', label: 'Choose design', type: 'design', options: DESIGNS.general, required: true },
        { id: 'message', label: 'Message', type: 'textarea', required: false },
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
      id: 'vow-booklet', name: 'Customized vow booklet', price: 150,
      fields: [
        ...COUPLE,
        { id: 'design', label: 'Design you chose', type: 'text', required: true, placeholder: 'Design name or number',
          link: { url: 'https://canva.link/o0la7pf0zuvv00w', text: 'See vow booklet designs' },
          hint: 'Open our designs, pick one, then type its name or number here.' },
        { id: 'monogram', label: 'Monogram', type: 'textfile', required: true, hint: 'Type your initials (e.g. J & M) or upload your own monogram.' },
      ],
    },
    {
      id: 'invitation', name: 'Wedding invitation', price: null, quoteOnly: true, min: 5,
      fields: [ // TODO confirm fields
        ...COUPLE,
        { id: 'venue', label: 'Ceremony and reception venue', type: 'text', required: true },
        { id: 'motif', label: 'Motif, colours and design ideas', type: 'textarea', required: false },
        { id: 'inspiration', label: 'Inspiration photos', type: 'file', multiple: true, accept: 'image/*', required: false },
      ],
    },
  ],
};
