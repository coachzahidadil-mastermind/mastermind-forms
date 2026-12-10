/* MASTERMIND ACADEMY — store flow for «مفكرة النجاح اليومي لسنة 2027» / «Agenda du succès quotidien 2027»
 *
 * ONE PLACE for every number, colour and product string.
 * Prices below are PROPOSALS from the brief of 10 Dec 2026. They are NOT approved by
 * the owner and NOT final. Nothing here may be presented to a buyer as a final price
 * until he approves the prices and the checkout. Change them here, nowhere else.
 */

const CONFIG = {
  // ---- commerce state -------------------------------------------------------
  // paymentLive: false keeps every real charge and every real order switched off.
  // demoMode: true shows a clearly marked test control so the flow can be walked
  // end to end. Both flip together only after the owner approves prices + checkout.
  paymentLive: false,
  demoMode: true,

  currency: { ar: 'درهم', fr: 'MAD' },

  // PROPOSED, NOT CONFIRMED. Print 79 / tablet 119 / both 149 per book.
  prices: { print: 79, tablet: 119, both: 149 },

  // PROPOSED, NOT CONFIRMED. The one place the family rule lives: from minBooks
  // books in a single order, percent off EVERY book. Rounded per book to whole
  // dirhams, so 79 / 119 / 149 become 63 / 95 / 119, the figures he quoted.
  // Set percent: 0 to switch the rule off without touching anything else.
  discount: { minBooks: 3, percent: 20 },

  editions: [
    { id: 'print',  priceKey: 'print' },
    { id: 'tablet', priceKey: 'tablet' },
    { id: 'both',   priceKey: 'both' }
  ],

  // ---- the nine paths + the three master numbers ---------------------------
  // Names: Arabic from the product's own path table; French from its French layer.
  // Colours: the build's path-colour table. Path 9 (#4A3A2C) is confirmed against the
  // delivered PDF itself (the big number on the «مساري» page is set in it).
  // Master numbers (11, 22, 33) are never written as digits anywhere a buyer sees them:
  // they carry the eight-pointed symbol in two inks, on their night-green ground.
  paths: {
    1:  { ar: 'زاوية البداية',    fr: "L'angle du commencement",  hex: '#0A2A20' },
    2:  { ar: 'زاوية العلاقة',    fr: "L'angle de la relation",   hex: '#1C5B45' },
    3:  { ar: 'زاوية التعبير',    fr: "L'angle de l'expression",  hex: '#3A7A5C' },
    4:  { ar: 'زاوية البناء',     fr: "L'angle de la construction", hex: '#6E8F6B' },
    5:  { ar: 'زاوية الحرية',     fr: "L'angle de la liberté",    hex: '#C9A24B' },
    6:  { ar: 'زاوية الرعاية',    fr: "L'angle du soin",          hex: '#E0C07A' },
    7:  { ar: 'زاوية العمق',      fr: "L'angle de la profondeur", hex: '#8A5A3B' },
    8:  { ar: 'زاوية التدبير',    fr: "L'angle de la gestion",    hex: '#B39A6E' },
    9:  { ar: 'زاوية الإتمام',    fr: "L'angle de l'achèvement",  hex: '#4A3A2C' },
    11: { ar: 'زاوية الرؤية',     fr: "L'angle de la vision",     hex: '#0A2A20', master: true },
    22: { ar: 'زاوية البناء الكبير', fr: "L'angle de la grande construction", hex: '#0A2A20', master: true },
    33: { ar: 'زاوية العطاء',     fr: "L'angle du don",           hex: '#0A2A20', master: true }
  },

  // ---- contrast table: one row per cover ground ----------------------------
  // text  : everything set on the ground (logo, year, product name, buyer name, imprint)
  // soft  : the small secondary lines (the «365» line, the path line)
  // rule  : the frame, the hairlines and the diamonds
  // year  : the 2027, gold on dark grounds and dark ink on light ones
  // logo  : which logo file reads on that ground
  // Chosen on measured contrast: every light ground takes the dark ink, and the rules
  // darken with it. Do not eyeball a new colour; measure it and add a row.
  inkByGround: {
    '#0A2A20': { text: '#F6F1E4', soft: 'rgba(246,241,228,.82)', rule: '#E7D3A1', year: '#E7D3A1', logo: 'assets/logo-ivory.png' },
    '#1C5B45': { text: '#F6F1E4', soft: 'rgba(246,241,228,.82)', rule: '#E7D3A1', year: '#E7D3A1', logo: 'assets/logo-ivory.png' },
    '#3A7A5C': { text: '#F6F1E4', soft: 'rgba(246,241,228,.82)', rule: '#E7D3A1', year: '#E7D3A1', logo: 'assets/logo-ivory.png' },
    '#6E8F6B': { text: '#0A2A20', soft: 'rgba(10,42,32,.78)',    rule: '#3F3110', year: '#0A2A20', logo: 'assets/logo-deep.png' },
    '#C9A24B': { text: '#0A2A20', soft: 'rgba(10,42,32,.78)',    rule: '#3F3110', year: '#0A2A20', logo: 'assets/logo-deep.png' },
    '#E0C07A': { text: '#0A2A20', soft: 'rgba(10,42,32,.78)',    rule: '#3F3110', year: '#0A2A20', logo: 'assets/logo-deep.png' },
    '#8A5A3B': { text: '#F6F1E4', soft: 'rgba(246,241,228,.82)', rule: '#E7D3A1', year: '#E7D3A1', logo: 'assets/logo-ivory.png' },
    '#B39A6E': { text: '#0A2A20', soft: 'rgba(10,42,32,.78)',    rule: '#3F3110', year: '#0A2A20', logo: 'assets/logo-deep.png' },
    '#4A3A2C': { text: '#F6F1E4', soft: 'rgba(246,241,228,.82)', rule: '#E7D3A1', year: '#E7D3A1', logo: 'assets/logo-ivory.png' }
  },

  // the two inks of the master-number symbol, on a dark ground and on a light one
  masterInk: {
    dark:  { a: '#F6F1E4', b: '#C9A24B' },
    light: { a: '#0F3D2E', b: '#8A6A22' }
  },

  // ---- cover furniture -----------------------------------------------------
  product: {
    ar: { title: 'مفكرة النجاح اليومي', year: '2027', line: 'حكمة لكل يوم · 365' },
    fr: { title: 'Agenda du succès quotidien', year: '2027', line: 'une parole par jour · 365' }
  },
  author:  { ar: 'زهيد عادل', fr: 'Zahid Adil' },
  academy: { ar: 'أكاديمية ماستر مايند · المغرب', fr: 'MASTERMIND ACADEMY · Maroc' },

  // The protective line, exactly as the book carries it. Do not edit, do not extend.
  protective: {
    ar: 'هذا الرقم زاوية نظر، لا حكم على حياتك',
    fr: 'Ce nombre est un angle de vue, pas un verdict'
  },

  // what stands in for the digits on a master number
  masterLabel: {
    ar: 'رقم رئيسي · لونان ورمز',
    fr: 'nombre maître · deux encres et un symbole'
  },

  // Demo only: the file handed out in a test run. Empty string = no file offered.
  // demoFiles is keyed by path number; anything missing falls back to demoFile,
  // and the delivery screen says plainly that the file is a reference copy.
  demoFile: 'sample/mufakkira-2027-ar-print-nourdin-path9.pdf',
  demoFiles: {
    9: 'sample/mufakkira-2027-ar-print-nourdin-path9.pdf',
    11: 'sample/cover-proof-path11-master.pdf'
  }
};

/* The path number, exactly as the product's own generator computes it:
   add the digits of the full birth date, keep adding until one digit is left,
   and stop early on 11, 22 or 33. The store never explains this on screen. */
function pathNumber(dob) {
  const digits = String(dob).replace(/[^0-9]/g, '').split('').map(Number);
  if (!digits.length) return null;
  let total = digits.reduce((a, b) => a + b, 0);
  while (total > 9 && total !== 11 && total !== 22 && total !== 33) {
    total = String(total).split('').reduce((a, b) => a + Number(b), 0);
  }
  return total;
}

/* the eight-pointed star (khatam, the two-squares octagram), filled, split at the
   seam so one half carries one ink and the other half the other ink */
function starSVG(inkA, inkB, uid) {
  const shape = '50.0,3.0 60.8,23.9 83.2,16.8 76.1,39.2 97.0,50.0 76.1,60.8 83.2,83.2 60.8,76.1 50.0,97.0 39.2,76.1 16.8,83.2 23.9,60.8 3.0,50.0 23.9,39.2 16.8,16.8 39.2,23.9';
  return '<svg viewBox="0 0 100 100" class="ps-star" aria-hidden="true" focusable="false">' +
    `<defs><clipPath id="starL-${uid}"><rect x="0" y="0" width="50" height="100"/></clipPath>` +
    `<clipPath id="starR-${uid}"><rect x="50" y="0" width="50" height="100"/></clipPath></defs>` +
    `<polygon clip-path="url(#starL-${uid})" fill="${inkA}" points="${shape}"/>` +
    `<polygon clip-path="url(#starR-${uid})" fill="${inkB}" points="${shape}"/>` +
    '</svg>';
}
