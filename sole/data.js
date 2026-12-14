// Sole catalogue. Products, prices, ratings and reviews are sample content for a concept store.

export const VIEWS = [
  { id: 'side', label: 'Side' },
  { id: 'front', label: 'Front' },
  { id: 'back', label: 'Back' },
  { id: 'top', label: 'Top' },
];

export const CATEGORIES = ['All', 'Running', 'Lifestyle', 'Court', 'Trail'];

export const FAMILIES = [
  { id: 'neutral', label: 'Neutral', swatch: '#BDBEBA' },
  { id: 'green', label: 'Green', swatch: '#5E6B4E' },
  { id: 'blue', label: 'Blue', swatch: '#2C3C64' },
  { id: 'warm', label: 'Warm', swatch: '#9A4A34' },
];

export const SIZES = [7, 7.5, 8, 8.5, 9, 9.5, 10, 10.5, 11, 11.5, 12, 13];

// Natural pixel size of each trimmed view, shared by every colourway of a model.
const DIMS = {
  aero: { side: [1394, 653], front: [1161, 740], back: [621, 833], top: [1278, 510] },
  court: { side: [1421, 584], front: [1081, 629], back: [595, 848], top: [1291, 499] },
  terra: { side: [1375, 646], front: [1247, 763], back: [641, 971], top: [1413, 581] },
  form: { side: [1369, 685], front: [1185, 760], back: [638, 883], top: [1311, 567] },
  glide: { side: [1315, 594], front: [1173, 762], back: [608, 830], top: [1275, 509] },
  retro: { side: [1318, 582], front: [1198, 697], back: [603, 881], top: [1273, 508] },
};

export const PRODUCTS = [
  {
    id: 'aero',
    name: 'Aero',
    sub: 'Knit runner',
    category: 'Running',
    tag: 'New',
    price: 160,
    rating: 4.8,
    count: 214,
    fit: 0.5,
    desc: 'A featherlight engineered-knit runner on a rocker foam platform, tuned for easy daily miles.',
    colors: [
      { id: 'sage', name: 'Sage', swatch: '#7E8C79', family: 'green' },
      { id: 'fog', name: 'Fog', swatch: '#BDBEBA', family: 'neutral' },
      { id: 'midnight', name: 'Midnight', swatch: '#283454', family: 'blue' },
    ],
    soldOut: { sage: [13], fog: [7, 12], midnight: [7.5, 13] },
    specs: [
      ['Weight', '248 g, US 9'],
      ['Drop', '8 mm'],
      ['Stack height', '36 / 28 mm'],
      ['Upper', 'Engineered knit, 70% recycled polyester'],
      ['Midsole', 'Supercritical EVA, rocker geometry'],
      ['Outsole', 'Translucent rubber'],
    ],
    hotspots: [
      { x: 52, y: 40, title: 'Engineered knit', text: 'Zoned open-hole knit vents heat across the forefoot.' },
      { x: 90, y: 50, title: 'Suede heel wrap', text: 'A soft suede counter locks the heel without stiffness.' },
      { x: 56, y: 79, title: 'Rocker foam', text: 'Supercritical foam with a gentle rocker rolls you forward.' },
    ],
  },
  {
    id: 'form',
    name: 'Form',
    sub: 'Sculpted lifestyle',
    category: 'Lifestyle',
    tag: 'Limited',
    price: 190,
    rating: 4.5,
    count: 96,
    fit: 0.58,
    desc: 'Layered suede over open mesh on a sculpted, stacked midsole. Built for all-day city wear.',
    colors: [
      { id: 'rust', name: 'Rust', swatch: '#A25238', family: 'warm' },
      { id: 'moss', name: 'Moss', swatch: '#5D684D', family: 'green' },
      { id: 'ink', name: 'Ink', swatch: '#2A3353', family: 'blue' },
    ],
    soldOut: { rust: [7, 13], moss: [12], ink: [7, 7.5] },
    specs: [
      ['Weight', '395 g, US 9'],
      ['Stack height', '48 mm heel'],
      ['Upper', 'Split suede and recycled mesh'],
      ['Midsole', 'Layered EVA with sculpted ridges'],
      ['Outsole', 'Rubber, multi-zone tread'],
      ['Lining', 'Moisture-wicking textile'],
    ],
    hotspots: [
      { x: 30, y: 63, title: 'Layered suede', text: 'Three tones of split suede are stitched in overlapping panels.' },
      { x: 60, y: 37, title: 'Open mesh', text: 'A breathable recycled mesh base under the overlays.' },
      { x: 55, y: 81, title: 'Sculpted midsole', text: 'Ridged EVA layers add stack without adding weight.' },
    ],
  },
  {
    id: 'court',
    name: 'Court 01',
    sub: 'Leather court',
    category: 'Court',
    tag: 'Classic',
    price: 140,
    rating: 4.7,
    count: 389,
    fit: 0.45,
    desc: 'Clean full-grain leather on a stitched cupsole, finished with a suede heel and natural gum rubber.',
    colors: [
      { id: 'forest', name: 'White / Forest', swatch: '#1E4D33', family: 'green' },
      { id: 'navy', name: 'White / Navy', swatch: '#22345A', family: 'blue' },
      { id: 'burgundy', name: 'White / Burgundy', swatch: '#5E1F27', family: 'warm' },
    ],
    soldOut: { forest: [13], navy: [8, 13], burgundy: [7] },
    specs: [
      ['Weight', '410 g, US 9'],
      ['Upper', 'Full-grain leather'],
      ['Heel', 'Suede tab and collar lining'],
      ['Sole', 'Stitched cupsole, natural gum rubber'],
      ['Insole', 'Removable cork and latex footbed'],
      ['Made in', 'Portugal'],
    ],
    hotspots: [
      { x: 36, y: 56, title: 'Full-grain leather', text: 'Smooth, matte leather that softens and creases with wear.' },
      { x: 94, y: 30, title: 'Suede heel tab', text: 'A contrast suede tab wraps into the collar lining.' },
      { x: 55, y: 86, title: 'Stitched cupsole', text: 'A welted cupsole over natural gum rubber can be resoled.' },
    ],
  },
  {
    id: 'retro',
    name: 'Retro 77',
    sub: 'Heritage runner',
    category: 'Running',
    tag: 'Archive',
    price: 150,
    rating: 4.7,
    count: 176,
    fit: 0.5,
    desc: 'A 1970s racing silhouette in suede and nylon mesh, riding on a low wedge and a gum waffle sole.',
    colors: [
      { id: 'navy', name: 'Navy', swatch: '#25344A', family: 'blue' },
      { id: 'burgundy', name: 'Burgundy', swatch: '#60272A', family: 'warm' },
      { id: 'forest', name: 'Forest', swatch: '#1C462F', family: 'green' },
    ],
    soldOut: { navy: [12, 13], burgundy: [7], forest: [9.5] },
    specs: [
      ['Weight', '290 g, US 9'],
      ['Drop', '10 mm'],
      ['Upper', 'Suede overlays on nylon mesh'],
      ['Midsole', 'EVA wedge'],
      ['Outsole', 'Natural gum rubber waffle'],
      ['Lining', 'Cotton terry'],
    ],
    hotspots: [
      { x: 12, y: 70, title: 'Suede toe cap', text: 'Soft brushed suede reinforces the toe and eyestay.' },
      { x: 55, y: 44, title: 'Nylon mesh', text: 'Lightweight archive-weave mesh keeps it airy.' },
      { x: 45, y: 95, title: 'Gum waffle', text: 'A natural gum waffle sole for grip on any pavement.' },
    ],
  },
  {
    id: 'terra',
    name: 'Terra',
    sub: 'Trail runner',
    category: 'Trail',
    tag: 'Outdoor',
    price: 175,
    rating: 4.6,
    count: 128,
    fit: 0.62,
    desc: 'Ripstop and suede over a dual-density midsole, with a rubber toe guard and deep 5 mm lugs.',
    colors: [
      { id: 'olive', name: 'Olive', swatch: '#5A5A42', family: 'green' },
      { id: 'clay', name: 'Clay', swatch: '#835A43', family: 'warm' },
      { id: 'slate', name: 'Slate', swatch: '#4A535C', family: 'neutral' },
    ],
    soldOut: { olive: [7], clay: [12, 13], slate: [7, 8.5] },
    specs: [
      ['Weight', '330 g, US 9'],
      ['Drop', '6 mm'],
      ['Lugs', '5 mm, multidirectional'],
      ['Upper', 'Water-repellent ripstop, suede overlays'],
      ['Midsole', 'Dual-density EVA'],
      ['Outsole', 'Sticky rubber compound'],
    ],
    hotspots: [
      { x: 8, y: 62, title: 'Rubber toe guard', text: 'Wraps the toe against roots and rock strikes.' },
      { x: 50, y: 45, title: 'Ripstop upper', text: 'Water-repellent ripstop resists tears on rough trail.' },
      { x: 35, y: 92, title: '5 mm lugs', text: 'Multidirectional lugs bite into mud and loose ground.' },
    ],
  },
  {
    id: 'glide',
    name: 'Glide',
    sub: 'Knit slip-on',
    category: 'Lifestyle',
    tag: 'Easy fit',
    price: 120,
    rating: 4.4,
    count: 301,
    fit: 0.38,
    desc: 'A laceless, sock-like knit that slips on in a second and packs flat. Machine washable.',
    colors: [
      { id: 'cornflower', name: 'Cornflower', swatch: '#567199', family: 'blue' },
      { id: 'blush', name: 'Blush', swatch: '#A9797A', family: 'warm' },
      { id: 'onyx', name: 'Onyx', swatch: '#27292B', family: 'neutral' },
    ],
    soldOut: { cornflower: [13], blush: [11.5, 12, 13], onyx: [] },
    specs: [
      ['Weight', '198 g, US 9'],
      ['Upper', 'Seamless stretch knit, 90% recycled'],
      ['Entry', 'Laceless with heel pull loop'],
      ['Midsole', 'Lightweight EVA'],
      ['Outsole', 'Rubber, full contact'],
      ['Care', 'Machine washable, 30 °C'],
    ],
    hotspots: [
      { x: 45, y: 50, title: 'Seamless knit', text: 'One-piece ribbed knit with no seams to rub.' },
      { x: 93, y: 12, title: 'Pull loop', text: 'A tonal loop makes hands-free entry easy.' },
      { x: 50, y: 84, title: 'Cloud foam', text: 'Soft, light EVA cushioning for all-day wear.' },
    ],
  },
];

for (const p of PRODUCTS) p.dims = DIMS[p.id];

// Short sample reviews, three or four per model.
export const REVIEWS = {
  aero: [
    { name: 'Maya R.', rating: 5, date: '2026-11-28', size: 8, title: 'Lightest shoe I own', text: 'Wore them for a half marathon build. The rocker makes easy runs feel effortless and the knit never got hot.' },
    { name: 'Daniel K.', rating: 5, date: '2026-11-15', size: 10.5, title: 'Comfort from day one', text: 'No break-in at all. True to size, roomy enough in the toe.' },
    { name: 'Priya S.', rating: 4, date: '2026-10-30', size: 7.5, title: 'Great, slightly soft', text: 'Love the colour. A bit too soft for fast intervals, perfect for everything else.' },
    { name: 'Tom W.', rating: 5, date: '2026-10-02', size: 11, title: 'Daily driver', text: 'Running and walking the dog in these. The suede heel still looks new.' },
  ],
  form: [
    { name: 'Lena M.', rating: 5, date: '2026-12-01', size: 7, title: 'Statement without shouting', text: 'The suede is rich and the stack is comfortable for long days on my feet.' },
    { name: 'Chris O.', rating: 4, date: '2026-11-19', size: 9.5, title: 'Runs a touch large', text: 'Went half a size down and they fit perfectly. Heavier than they look.' },
    { name: 'Sam T.', rating: 4, date: '2026-10-21', size: 10, title: 'Good everyday chunky shoe', text: 'Pairs with everything. Mesh is breathable in warm weather.' },
  ],
  court: [
    { name: 'Hannah L.', rating: 5, date: '2026-11-30', size: 8.5, title: 'The perfect white sneaker', text: 'Leather is soft and the gum sole gives it warmth. Cork footbed has moulded nicely.' },
    { name: 'Marco P.', rating: 5, date: '2026-11-08', size: 10, title: 'Worth it', text: 'Stitched sole and quality leather. Feels like it will last for years.' },
    { name: 'Aisha B.', rating: 4, date: '2026-10-17', size: 7.5, title: 'Snug at first', text: 'A little tight across the top for the first week, then perfect.' },
    { name: 'Ben J.', rating: 5, date: '2026-09-29', size: 12, title: 'Clean and simple', text: 'Exactly what I wanted, no logos anywhere.' },
  ],
  retro: [
    { name: 'Olivia G.', rating: 5, date: '2026-11-25', size: 8, title: 'Proper retro feel', text: 'Slim, low and light. The gum waffle sole is great on city streets.' },
    { name: 'Noah F.', rating: 4, date: '2026-11-03', size: 11, title: 'Narrow fit', text: 'Lovely suede. If you have wide feet, try them on first.' },
    { name: 'Iris V.', rating: 5, date: '2026-10-12', size: 9, title: 'Compliments every time', text: 'The burgundy is beautiful in person.' },
  ],
  terra: [
    { name: 'Jonas E.', rating: 5, date: '2026-11-22', size: 10, title: 'Grippy and protective', text: 'Took them on wet, rocky trails. The lugs hold and the toe guard saved me twice.' },
    { name: 'Rita N.', rating: 4, date: '2026-11-06', size: 8, title: 'Roomy toe box', text: 'Plenty of space for long descents. Size down if you like a close fit.' },
    { name: 'Felix H.', rating: 4, date: '2026-10-09', size: 11.5, title: 'Solid, a little stiff', text: 'Needed a few runs to soften, now they are my go-to for hikes.' },
  ],
  glide: [
    { name: 'Emma C.', rating: 5, date: '2026-11-27', size: 7, title: 'Slip on and go', text: 'Easiest shoes for travel. They pack flat and wash well.' },
    { name: 'Leo D.', rating: 4, date: '2026-11-11', size: 9, title: 'Snug knit', text: 'Comfortable, but I would size up half for thick socks.' },
    { name: 'Nora A.', rating: 4, date: '2026-10-25', size: 8, title: 'Soft and light', text: 'Great for errands. Not much support for long walks.' },
  ],
};

export const SIZE_GUIDE = [
  [7, 40, 6, 25],
  [8, 41, 7, 26],
  [9, 42.5, 8, 27],
  [10, 44, 9, 28],
  [11, 45, 10, 29],
  [12, 46, 11, 30],
  [13, 47.5, 12, 31],
];
