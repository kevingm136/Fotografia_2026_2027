/* MAISON — sample catalogue. Products, prices, stock and reviews are demo content. */
(() => {
  'use strict';
  const M = (window.Maison = window.Maison || {});

  M.CATEGORIES = [
    { k: 'all', n: 'All' }, { k: 'new', n: 'New in' }, { k: 'dresses', n: 'Dresses' }, { k: 'knitwear', n: 'Knitwear' },
    { k: 'tops', n: 'Shirts & tops' }, { k: 'tailoring', n: 'Tailoring' }, { k: 'trousers', n: 'Trousers' },
    { k: 'skirts', n: 'Skirts' }, { k: 'outerwear', n: 'Outerwear' }
  ];

  M.COLOR_FAMILIES = [
    { k: 'black', n: 'Black', h: '#1F1E20' }, { k: 'white', n: 'White & ecru', h: '#F1EEE7' },
    { k: 'neutral', n: 'Beige & camel', h: '#C9AE88' }, { k: 'grey', n: 'Grey', h: '#9A9895' },
    { k: 'blue', n: 'Blue', h: '#2F3B5A' }, { k: 'green', n: 'Green', h: '#757A5E' },
    { k: 'red', n: 'Red', h: '#6A2635' }, { k: 'brown', n: 'Brown', h: '#4A3427' }
  ];

  M.SIZES = ['XS', 'S', 'M', 'L', 'XL'];
  M.SIZE_CHART = {
    XS: { eu: 34, uk: 6, us: 2, bust: [80, 84], waist: [62, 66], hip: [88, 92] },
    S: { eu: 36, uk: 8, us: 4, bust: [84, 88], waist: [66, 70], hip: [92, 96] },
    M: { eu: 38, uk: 10, us: 6, bust: [88, 92], waist: [70, 74], hip: [96, 100] },
    L: { eu: 40, uk: 12, us: 8, bust: [92, 98], waist: [74, 80], hip: [100, 106] },
    XL: { eu: 42, uk: 14, us: 10, bust: [98, 104], waist: [80, 86], hip: [106, 112] }
  };

  M.PRICE_BANDS = [
    { k: 'u150', n: 'Under €150', min: 0, max: 149 }, { k: '150-300', n: '€150 to €300', min: 150, max: 300 },
    { k: '300-500', n: '€300 to €500', min: 301, max: 500 }, { k: 'o500', n: 'Over €500', min: 501, max: Infinity }
  ];

  const C = (k, n, h, fam, extra) => Object.assign({ k, n, h, fam }, extra || {});
  const BLACK = C('black', 'Black', '#1F1E20', 'black');
  const R = (name, date, rating, fit, size, height, title, text) => ({ name, date, rating, fit, size, height, title, text });

  const P = [
    {
      id: 'silk-slip-dress', name: 'Silk slip dress', cat: 'dresses', price: 290, isNew: true,
      fabric: 'Silk', composition: '100% mulberry silk satin, 19 momme', origin: 'Made in Italy',
      desc: 'Cut on the bias so it skims rather than clings. A softly draped V front, adjustable straps and a midi hem that works with flats or heels.',
      details: ['Bias cut, midi length', 'Adjustable straps', 'Unlined', 'Length 118 cm in size S'],
      care: ['Dry clean or hand wash cold', 'Do not wring', 'Cool iron on the reverse'],
      colors: [C('champagne', 'Champagne', '#D9C4A6', 'neutral'), BLACK, C('ink', 'Ink', '#2C3550', 'blue'), C('moss', 'Moss', '#7B8166', 'green')],
      spec: { kind: 'dress', neck: 'strap', len: 800, fit: { bust: 4, waist: 14, hip: 10 }, flare: .1, texture: 'silk', sheen: 1, folds: 5, detail: 'neck' },
      look: { skin: 0, hair: 3, style: 'long' }, model: { h: 177, size: 'S' },
      pair: ['wool-wrap-coat', 'rib-cardigan', 'single-breasted-blazer'],
      reviews: [
        R('Camille R.', '2026-11-28', 5, 't', 'S', 170, 'Heavier silk than expected', 'The colour is exactly as pictured, a soft champagne that isn’t yellow. The silk is weighty, so it doesn’t show every line.'),
        R('Nadia K.', '2026-10-14', 4, 's', 'M', 165, 'Size up through the hips', 'Beautiful drape. It’s narrow through the hips, so I went up a size and shortened the straps.'),
        R('Hana T.', '2026-09-02', 5, 't', 'S', 162, 'Wedding guest win', 'Wore it to a wedding with a blazer over it. It packed well and the creases dropped out within an hour.'),
        R('Lucía M.', '2026-07-21', 4, 't', 'XS', 158, 'Ankle length on me', 'Lovely quality. The midi length hits me at the ankle, which I actually like.')
      ]
    },
    {
      id: 'poplin-shirt-dress', name: 'Poplin shirt dress', cat: 'dresses', price: 240,
      fabric: 'Cotton', composition: '100% organic cotton poplin', origin: 'Made in Portugal',
      desc: 'A crisp shirt dress with a pointed collar, full button front and a self-tie belt that can be worn loose or knotted.',
      details: ['Pointed collar, full button placket', 'Self-tie belt', 'Button cuffs', 'Back yoke with box pleat'],
      care: ['Machine wash at 30°C', 'Iron while slightly damp', 'Do not tumble dry'],
      colors: [C('white', 'White', '#F2F0EB', 'white'), C('pale-blue', 'Pale blue', '#C5D3E2', 'blue'), C('stone', 'Stone', '#CBBFAE', 'neutral')],
      spec: { kind: 'dress', neck: 'collar', sleeve: 'long', cuff: 'shirt', len: 770, fit: { sh: 6, bust: 12, waist: 14, hip: 18 }, flare: .12, closure: 'buttons', waist: 'belt', back: 'yoke', texture: 'poplin', btn: 'pearl', detail: 'neck' },
      look: { skin: 2, hair: 1, style: 'bun' }, model: { h: 175, size: 'S' },
      pair: ['trench-coat', 'rib-cardigan', 'quilted-liner-jacket'],
      reviews: [
        R('Joanna W.', '2026-11-03', 5, 't', 'M', 172, 'Holds its shape', 'Proper poplin that holds its shape. I wear it open over trousers as well as on its own.'),
        R('Amara O.', '2026-09-19', 4, 'l', 'S', 168, 'Generous in the body', 'Roomy through the body, which works once it’s belted. Size down if you want it neater.'),
        R('Sofia B.', '2026-08-08', 5, 't', 'S', 164, 'Easy to care for', 'Washes and irons easily. The belt loops sit at a flattering height.')
      ]
    },
    {
      id: 'knit-midi-dress', name: 'Rib knit midi dress', cat: 'dresses', price: 260, was: 320,
      fabric: 'Wool', composition: '70% merino wool, 30% recycled polyamide', origin: 'Made in Italy',
      desc: 'A fine ribbed knit that follows the body from mock neck to mid-calf, with enough stretch to sit and walk comfortably.',
      details: ['Mock neck', 'Fine rib knit', 'Long sleeves with ribbed cuffs', 'Length 121 cm in size S'],
      care: ['Hand wash or wool cycle at 30°C', 'Dry flat', 'Do not hang to dry'],
      colors: [C('oat', 'Oat', '#D7CAB3', 'neutral'), C('charcoal', 'Charcoal', '#3B3A3B', 'grey'), C('camel', 'Camel', '#B38A60', 'neutral')],
      spec: { kind: 'dress', neck: 'mock', sleeve: 'long', sleeveW: 3, cuff: 'rib', len: 815, fit: { sh: 2, bust: 2, waist: 4, hip: 4 }, flare: .03, texture: 'rib', back: 'none', folds: 3, detail: 'cuff' },
      look: { skin: 3, hair: 1, style: 'bun' }, model: { h: 178, size: 'S' },
      pair: ['wool-wrap-coat', 'trench-coat', 'quilted-liner-jacket'],
      reviews: [
        R('Mei L.', '2026-12-01', 5, 't', 'S', 166, 'Close but not clingy', 'Follows the body in the best way, and the rib is thick enough that it isn’t see-through.'),
        R('Grace A.', '2026-10-25', 4, 's', 'M', 174, 'Sleeves a touch short', 'Sleeves run a little short on me. Otherwise lovely and warm without being bulky.'),
        R('Elena V.', '2026-10-02', 5, 't', 'XS', 160, 'No pilling', 'No pilling after a month of regular wear. I wash it on the wool cycle.')
      ]
    },
    {
      id: 'wrap-dress', name: 'Crepe wrap dress', cat: 'dresses', price: 220,
      fabric: 'Viscose', composition: '100% viscose crepe', origin: 'Made in Portugal',
      desc: 'A true wrap with a deep V, elbow sleeves and a long tie that adjusts at the waist. Fluid crepe that moves when you walk.',
      details: ['True wrap, ties at the side', 'Elbow-length sleeves', 'Knee length', 'Inner button keeps the wrap closed'],
      care: ['Hand wash cold', 'Do not tumble dry', 'Cool iron'],
      colors: [C('bordeaux', 'Bordeaux', '#6A2635', 'red'), C('navy', 'Navy', '#252E47', 'blue'), BLACK],
      spec: { kind: 'dress', neck: 'wrap', vDepth: 262, sleeve: 'elbow', sleeveW: 8, len: 700, fit: { sh: 3, bust: 6, waist: 6, hip: 16 }, flare: .22, waist: 'wrap', texture: 'crepe', back: 'none', detail: 'waist' },
      look: { skin: 4, hair: 1, style: 'bob' }, model: { h: 174, size: 'M' },
      pair: ['single-breasted-blazer', 'trench-coat', 'rib-cardigan'],
      reviews: [
        R('Priya S.', '2026-11-17', 5, 't', 'M', 163, 'Doesn’t gape', 'The inner button stops it gaping, which is why I bought it. The crepe doesn’t crease in the car.'),
        R('Rosa D.', '2026-09-30', 4, 't', 'L', 170, 'Long ties', 'Flattering cut and a great colour. The ties are long enough to wrap twice.'),
        R('Ingrid H.', '2026-08-12', 3, 'l', 'M', 176, 'Deep V', 'Gorgeous fabric, but the V is deep on me. I wear a cami underneath.')
      ]
    },
    {
      id: 'cashmere-crew', name: 'Cashmere crew neck', cat: 'knitwear', price: 320,
      fabric: 'Cashmere', composition: '100% grade A cashmere, two-ply', origin: 'Made in Scotland',
      desc: 'A relaxed crew neck in two-ply cashmere with dropped shoulders and deep ribbing at the cuffs and hem.',
      details: ['Relaxed fit, dropped shoulders', 'Two-ply cashmere', 'Deep ribbed cuffs and hem', 'Hip length'],
      care: ['Hand wash cold with wool detergent', 'Dry flat in shape', 'Store folded'],
      colors: [C('oat', 'Oat', '#D8CBB4', 'neutral'), C('grey-melange', 'Grey melange', '#A9A7A3', 'grey'), C('black', 'Black', '#222123', 'black'), C('ivory', 'Ivory', '#EEE9DF', 'white')],
      spec: { kind: 'top', neck: 'crew', sleeve: 'long', sleeveW: 9, cuff: 'rib', len: 472, drop: 12, fit: { sh: 8, bust: 16, waist: 28, hip: 14 }, hemStyle: 'rib', texture: 'cashmere', detail: 'cuff' },
      look: { skin: 1, hair: 2, style: 'long' }, model: { h: 176, size: 'S' },
      pair: ['wide-leg-trousers', 'satin-slip-skirt', 'straight-jeans'],
      reviews: [
        R('Claire F.', '2026-11-22', 5, 't', 'S', 168, 'Goes with everything', 'Soft from the first wear and it hasn’t bobbled. The oat goes with everything I own.'),
        R('Yuki T.', '2026-11-05', 5, 'l', 'XS', 157, 'Roomy, as intended', 'Relaxed, as described. I sized down and it’s still loose.'),
        R('Beatriz C.', '2026-10-11', 4, 't', 'M', 171, 'Light and warm', 'Warm and light. I wish the body were an inch longer for tucking.'),
        R('Olivia P.', '2026-09-01', 5, 't', 'M', 165, 'Worth it', 'Hand washed it twice and it came out just as soft.')
      ]
    },
    {
      id: 'rib-cardigan', name: 'Cropped rib cardigan', cat: 'knitwear', price: 210, isNew: true,
      fabric: 'Wool', composition: '60% merino wool, 40% cotton', origin: 'Made in Portugal',
      desc: 'A cropped cardigan in a firm rib, with a V neck and horn buttons. Wear it buttoned on its own or open over a slip.',
      details: ['Cropped, sits at the waist', 'V neck, five buttons', 'Firm rib knit', 'Horn buttons'],
      care: ['Wool cycle at 30°C', 'Dry flat', 'Do not tumble dry'],
      colors: [C('ecru', 'Ecru', '#E9E2D1', 'white'), C('chocolate', 'Chocolate', '#4A3427', 'brown'), C('light-grey', 'Light grey', '#BDBBB7', 'grey')],
      spec: { kind: 'top', neck: 'v', vDepth: 300, sleeve: 'long', sleeveW: 4, cuff: 'rib', len: 420, fit: { sh: 3, bust: 6, waist: 10, hip: 8 }, closure: 'cardigan', hemStyle: 'rib', texture: 'rib', btn: 'horn', detail: 'buttons' },
      look: { skin: 2, hair: 0, style: 'bun' }, model: { h: 173, size: 'S' },
      pair: ['satin-slip-skirt', 'fitted-tank', 'straight-jeans'],
      reviews: [
        R('Leah N.', '2026-12-04', 5, 't', 'S', 169, 'Perfect with high-rise', 'Hits right at the waistband of high-rise trousers. The buttons feel substantial.'),
        R('Fatima Z.', '2026-11-12', 4, 's', 'M', 167, 'Fitted arms', 'Fitted through the arms. Size up if you want to layer a shirt underneath.'),
        R('Anouk V.', '2026-10-20', 5, 't', 'S', 172, 'Rich colour', 'The chocolate is rich, not flat. It holds its shape after washing.')
      ]
    },
    {
      id: 'merino-turtleneck', name: 'Merino turtleneck', cat: 'knitwear', price: 150,
      fabric: 'Wool', composition: '100% extra-fine merino wool', origin: 'Made in Italy',
      desc: 'A slim turtleneck in extra-fine merino, fine enough to layer under tailoring and warm enough to wear alone.',
      details: ['Slim fit', 'Fold-over turtleneck', 'Ribbed cuffs and hem', 'Machine washable on the wool cycle'],
      care: ['Wool cycle at 30°C', 'Dry flat', 'Cool iron if needed'],
      colors: [BLACK, C('camel', 'Camel', '#B48B5F', 'neutral'), C('ivory', 'Ivory', '#EEE9DF', 'white'), C('navy', 'Navy', '#262F48', 'blue')],
      spec: { kind: 'top', neck: 'turtle', sleeve: 'long', sleeveW: 3, cuff: 'rib', len: 452, fit: { sh: 1, bust: 3, waist: 7, hip: 5 }, hemStyle: 'rib', texture: 'knit', detail: 'neck' },
      look: { skin: 3, hair: 0, style: 'bun' }, model: { h: 179, size: 'M' },
      pair: ['double-breasted-blazer', 'pleated-midi-skirt', 'cigarette-trousers'],
      reviews: [
        R('Sarah J.', '2026-11-30', 5, 't', 'M', 170, 'Layers under a blazer', 'Thin enough to wear under a blazer without bulk. I bought it in three colours.'),
        R('Ayumi K.', '2026-10-08', 4, 's', 'S', 160, 'Snug neck', 'Snug fit, especially at the neck. I’d size up for a looser look.'),
        R('Chiara G.', '2026-09-14', 5, 't', 'S', 166, 'No itch', 'No itch at all, which is rare for me with wool.')
      ]
    },
    {
      id: 'silk-blouse', name: 'Silk band-collar blouse', cat: 'tops', price: 190,
      fabric: 'Silk', composition: '100% silk crepe de chine', origin: 'Made in Italy',
      desc: 'A fluid blouse in silk crepe de chine with a soft band collar, mother-of-pearl buttons and full sleeves gathered into the cuff.',
      details: ['Band collar', 'Full sleeves with button cuffs', 'Curved hem', 'Back yoke'],
      care: ['Hand wash cold or dry clean', 'Steam or cool iron on the reverse', 'Dry in the shade'],
      colors: [C('ivory', 'Ivory', '#EEE8DD', 'white'), BLACK, C('taupe', 'Taupe', '#A69684', 'neutral')],
      spec: { kind: 'top', neck: 'band', sleeve: 'long', sleeveW: 13, cuff: 'shirt', len: 470, fit: { sh: 6, bust: 14, waist: 22, hip: 16 }, closure: 'buttons', back: 'yoke', hemStyle: 'shirttail', texture: 'silk', sheen: 1, btn: 'pearl', detail: 'cuff' },
      look: { skin: 0, hair: 4, style: 'bob' }, model: { h: 172, size: 'S' },
      pair: ['wide-leg-trousers', 'single-breasted-blazer', 'pleated-midi-skirt'],
      reviews: [
        R('Isabel R.', '2026-11-09', 5, 't', 'S', 164, 'Opaque ivory', 'Opaque in the ivory, which surprised me. It tucks in neatly.'),
        R('Noor A.', '2026-10-01', 4, 'l', 'M', 168, 'Very full sleeves', 'The sleeves are very full. I love it, but size down if you prefer it closer.'),
        R('Kate M.', '2026-08-25', 5, 't', 'M', 173, 'Easy care for silk', 'Survives a gentle machine wash in a bag. Steam it and it’s ready.')
      ]
    },
    {
      id: 'oxford-shirt', name: 'Oversized Oxford shirt', cat: 'tops', price: 130,
      fabric: 'Cotton', composition: '100% cotton Oxford weave', origin: 'Made in Portugal',
      desc: 'An oversized Oxford shirt with a chest pocket and a long curved hem. Cut generously to wear open, tucked or knotted.',
      details: ['Oversized fit, dropped shoulders', 'Chest patch pocket', 'Curved hem, longer at the back', 'Button cuffs'],
      care: ['Machine wash at 40°C', 'Iron while damp', 'Tumble dry low'],
      colors: [C('white', 'White', '#F3F1EC', 'white'), C('blue-stripe', 'Blue stripe', '#F1F2F3', 'blue', { stripe: '#7F98C1' }), C('ecru', 'Ecru', '#E8E1D0', 'white')],
      spec: { kind: 'top', neck: 'collar', sleeve: 'long', sleeveW: 9, cuff: 'shirt', len: 515, drop: 10, fit: { sh: 8, bust: 18, waist: 26, hip: 20 }, closure: 'buttons', pockets: 'chest', hemStyle: 'shirttail', back: 'yoke', texture: 'poplin', btn: 'pearl', detail: 'pocket' },
      look: { skin: 4, hair: 1, style: 'bun' }, model: { h: 176, size: 'S' },
      pair: ['straight-jeans', 'cigarette-trousers', 'quilted-liner-jacket'],
      reviews: [
        R('Emma S.', '2026-11-25', 5, 'l', 'XS', 163, 'Properly oversized', 'Big, as described. I took an XS and it still reads oversized.'),
        R('Zara H.', '2026-10-17', 5, 't', 'S', 171, 'Good weight', 'A good weight of Oxford that softens nicely in the wash.'),
        R('Marta P.', '2026-09-08', 4, 'l', 'M', 166, 'Long sleeves', 'The sleeves are long on me so I roll them, which looks fine.')
      ]
    },
    {
      id: 'fitted-tank', name: 'Rib scoop tank', cat: 'tops', price: 65,
      fabric: 'Cotton', composition: '95% organic cotton, 5% elastane', origin: 'Made in Portugal',
      desc: 'A close-fitting rib tank with a scooped neck. Dense enough to wear on its own and smooth enough to layer.',
      details: ['Close fit', 'Scoop neck', 'Dense rib jersey', 'Hip length'],
      care: ['Machine wash at 30°C', 'Dry flat', 'Cool iron if needed'],
      colors: [C('white', 'White', '#F2F0EC', 'white'), C('black', 'Black', '#212022', 'black'), C('grey-melange', 'Grey melange', '#ACAAA6', 'grey')],
      spec: { kind: 'top', neck: 'scoop', strapW: 22, len: 452, fit: { sh: 0, bust: 2, waist: 4, hip: 3 }, texture: 'rib', detail: 'neck' },
      look: { skin: 2, hair: 3, style: 'long' }, model: { h: 171, size: 'S' },
      pair: ['wide-leg-trousers', 'rib-cardigan', 'satin-slip-skirt'],
      reviews: [
        R('Lina B.', '2026-12-06', 5, 't', 'S', 167, 'Not see-through', 'Not see-through in white, and it holds its shape all day.'),
        R('Grace A.', '2026-10-29', 4, 's', 'M', 174, 'Short in the body', 'A little short in the body for me at 174 cm. Great with high-waisted trousers.'),
        R('Jade W.', '2026-09-12', 5, 't', 'XS', 158, 'Right neckline', 'The neckline sits exactly where I want it to.')
      ]
    },
    {
      id: 'single-breasted-blazer', name: 'Single-breasted blazer', cat: 'tailoring', price: 450, isNew: true,
      fabric: 'Wool', composition: '100% virgin wool twill, viscose lining', origin: 'Made in Italy',
      desc: 'A softly structured blazer with notch lapels, two buttons and flap pockets. Cut slightly long with a natural shoulder.',
      details: ['Notch lapels, two-button front', 'Flap pockets and chest welt', 'Fully lined', 'Single back vent'],
      care: ['Dry clean only', 'Steam to refresh', 'Hang on a shaped hanger'],
      colors: [C('black', 'Black', '#1E1D1F', 'black'), C('camel', 'Camel', '#B08758', 'neutral'), C('grey', 'Grey', '#78787B', 'grey'), C('navy', 'Navy', '#262E46', 'blue')],
      spec: { kind: 'jacket', neck: 'lapel', brk: 345, sleeve: 'long', sleeveW: 7, len: 535, fit: { sh: 10, bust: 12, waist: 18, hip: 16 }, closure: 'sb', pockets: 'flap', chestWelt: 1, hemStyle: 'cutaway', vent: 1, texture: 'wool', lining: '#6E6255', btn: 'horn', detail: 'pocket' },
      look: { skin: 1, hair: 0, style: 'bun' }, model: { h: 177, size: 'S' },
      pair: ['silk-blouse', 'wide-leg-trousers', 'merino-turtleneck'],
      reviews: [
        R('Victoria L.', '2026-11-20', 5, 't', 'M', 172, 'Structured, not boxy', 'The shoulders are structured without being boxy. The lining is smooth, so it slides over knitwear.'),
        R('Akosua M.', '2026-10-06', 4, 's', 'M', 169, 'Close through the back', 'Close through the back when buttoned. I’d go up a size to wear it over a thick jumper.'),
        R('Hélène D.', '2026-09-03', 5, 't', 'S', 165, 'Beautiful finishing', 'Beautiful finishing inside. The sleeves were the right length straight away.')
      ]
    },
    {
      id: 'double-breasted-blazer', name: 'Double-breasted blazer', cat: 'tailoring', price: 490,
      fabric: 'Wool', composition: '98% wool, 2% elastane, cupro lining', origin: 'Made in Italy',
      desc: 'A double-breasted blazer with peak lapels and a six-button front. Made to wear as a suit or on its own over denim.',
      details: ['Peak lapels, six-button front', 'Flap pockets and chest welt', 'Fully lined in cupro', 'Single back vent'],
      care: ['Dry clean only', 'Steam to refresh', 'Hang on a shaped hanger'],
      colors: [C('ecru', 'Ecru', '#E6DFCF', 'white'), C('navy', 'Navy', '#252D45', 'blue'), C('pinstripe', 'Charcoal pinstripe', '#3C3C40', 'grey', { pin: '#B5B3AE' })],
      spec: { kind: 'jacket', neck: 'lapel', peak: 1, brk: 330, sleeve: 'long', sleeveW: 7, len: 545, fit: { sh: 11, bust: 14, waist: 19, hip: 18 }, closure: 'db', pockets: 'flap', chestWelt: 1, vent: 1, texture: 'wool', lining: '#5E5A62', btn: 'horn', detail: 'buttons' },
      look: { skin: 3, hair: 1, style: 'bun' }, model: { h: 178, size: 'M' },
      pair: ['fitted-tank', 'straight-jeans', 'cigarette-trousers'],
      reviews: [
        R('Rachel G.', '2026-11-14', 5, 't', 'S', 168, 'Sharp lapels', 'Sharp peak lapels. I wear it as a suit and on its own with jeans.'),
        R('Daniela S.', '2026-10-23', 4, 't', 'M', 163, 'Easy alteration', 'The sleeves were long for me, but it was an easy alteration.'),
        R('Kemi O.', '2026-09-26', 5, 's', 'L', 175, 'Snug across the bust', 'Snug across the bust when buttoned, fine open. Lovely cloth.')
      ]
    },
    {
      id: 'wide-leg-trousers', name: 'Pleated wide-leg trousers', cat: 'trousers', price: 220,
      fabric: 'Wool', composition: '100% wool gabardine', origin: 'Made in Portugal',
      desc: 'High-rise trousers with double front pleats and a full, wide leg that falls straight from the hip. Long enough to wear with a heel.',
      details: ['High rise', 'Double front pleats', 'Slant side pockets, back welt pockets', 'Inside leg 84 cm'],
      care: ['Dry clean', 'Steam the crease', 'Hang by the hem'],
      colors: [BLACK, C('camel', 'Camel', '#B08A5E', 'neutral'), C('grey', 'Grey', '#8A898A', 'grey'), C('ecru', 'Ecru', '#E7E0CF', 'white')],
      spec: { kind: 'trousers', leg: 'wide', len: 965, fit: { waist: 2, hip: 10 }, pleats: 2, texture: 'wool', detail: 'waist' },
      look: { skin: 1, hair: 4, style: 'long' }, model: { h: 178, size: 'S' },
      pair: ['silk-blouse', 'cashmere-crew', 'single-breasted-blazer'],
      reviews: [
        R('Laura K.', '2026-12-02', 5, 't', 'S', 170, 'The drape', 'The drape is perfect and they don’t crease at the lap after a long day.'),
        R('Imani J.', '2026-11-01', 4, 't', 'M', 178, 'Long enough', 'Finally long enough for me with a small heel.'),
        R('Sun-hee P.', '2026-09-15', 4, 'l', 'S', 158, 'Roomy waist', 'Roomy at the waist, so I wear a belt. I had them taken up 6 cm.')
      ]
    },
    {
      id: 'straight-jeans', name: 'Rigid straight jeans', cat: 'trousers', price: 150,
      fabric: 'Denim', composition: '100% organic cotton denim, 13 oz', origin: 'Made in Portugal',
      desc: 'A rigid high-rise jean with a straight leg that sits at the ankle. Unwashed 13 oz denim that softens and moulds with wear.',
      details: ['High rise, straight leg', 'Five-pocket construction', 'Rigid 13 oz denim', 'Button fly'],
      care: ['Wash inside out at 30°C', 'Wash rarely', 'Line dry'],
      colors: [C('indigo', 'Indigo', '#2E3D5A', 'blue'), C('washed-black', 'Washed black', '#38383B', 'black'), C('ecru', 'Ecru', '#E6DFCE', 'white')],
      spec: { kind: 'trousers', leg: 'straight', len: 940, fit: { waist: 1, hip: 6 }, jeans: 1, texture: 'denim', detail: 'pocket' },
      look: { skin: 4, hair: 0, style: 'bun' }, model: { h: 175, size: 'S' },
      pair: ['oxford-shirt', 'cashmere-crew', 'trench-coat'],
      reviews: [
        R('Mia T.', '2026-11-27', 5, 't', 'S', 165, 'Worth breaking in', 'Stiff at first, as promised. After two weeks they fit like they were made for me.'),
        R('Ana P.', '2026-10-12', 4, 's', 'M', 168, 'No stretch', 'Rigid denim with no stretch, so I went up a size for the waist.'),
        R('Jo E.', '2026-08-30', 5, 't', 'S', 171, 'Ankle length', 'They land right at the ankle bone. Clean pocket shape.')
      ]
    },
    {
      id: 'cigarette-trousers', name: 'Slim cigarette trousers', cat: 'trousers', price: 180, was: 210,
      fabric: 'Wool', composition: '62% wool, 35% viscose, 3% elastane', origin: 'Made in Portugal',
      desc: 'Slim ankle-length trousers with a flat front, a pressed crease and small side slits at the hem.',
      details: ['Mid rise, slim tapered leg', 'Pressed front crease', 'Side slits at the hem', 'Inside leg 72 cm'],
      care: ['Dry clean or wool cycle', 'Steam the crease', 'Hang by the hem'],
      colors: [BLACK, C('navy', 'Navy', '#262E46', 'blue'), C('stone', 'Stone', '#CABFAE', 'neutral')],
      spec: { kind: 'trousers', leg: 'tapered', len: 900, fit: { waist: 1, hip: 4 }, pleats: 0, hemSlit: 1, texture: 'wool', detail: 'hem' },
      look: { skin: 0, hair: 2, style: 'bob' }, model: { h: 174, size: 'S' },
      pair: ['merino-turtleneck', 'double-breasted-blazer', 'oxford-shirt'],
      reviews: [
        R('Helena S.', '2026-11-18', 5, 't', 'S', 167, 'Slim, not clingy', 'Slim without clinging. The slits make them easy with loafers.'),
        R('Abena K.', '2026-10-04', 4, 's', 'M', 170, 'Tight at the thigh', 'A little tight through the thigh when sitting. Size up if you’re between sizes.'),
        R('Clara M.', '2026-08-19', 5, 't', 'XS', 156, 'No hemming', 'They’re ankle length on me, so no hemming needed.')
      ]
    },
    {
      id: 'pleated-midi-skirt', name: 'Sunray pleated skirt', cat: 'skirts', price: 210,
      fabric: 'Polyester', composition: '100% recycled polyester crepe, lined', origin: 'Made in Italy',
      desc: 'A sunray-pleated midi skirt on a narrow waistband. The pleats are heat-set, so they hold through washing and wear.',
      details: ['Heat-set sunray pleats', 'Narrow waistband, side zip', 'Midi length', 'Fully lined'],
      care: ['Machine wash at 30°C on delicate', 'Hang to dry', 'Do not iron the pleats'],
      colors: [C('champagne', 'Champagne', '#D6C2A2', 'neutral'), BLACK, C('moss', 'Moss', '#7A8065', 'green')],
      spec: { kind: 'skirt', style: 'pleated', len: 790, flare: .3, fit: { waist: 2, hip: 10 }, texture: 'crepe', sheen: 1, detail: 'hem' },
      look: { skin: 3, hair: 4, style: 'long' }, model: { h: 176, size: 'S' },
      pair: ['merino-turtleneck', 'cashmere-crew', 'wool-wrap-coat'],
      reviews: [
        R('Nina R.', '2026-11-11', 5, 't', 'S', 166, 'Moves beautifully', 'It moves beautifully when you walk, and the pleats are still crisp after washing.'),
        R('Ruth B.', '2026-09-28', 4, 't', 'M', 162, 'Mid-calf', 'Hits mid-calf on me. The lining stops it clinging to tights.'),
        R('Leila M.', '2026-08-15', 5, 't', 'S', 173, 'Subtle sheen', 'The champagne has a subtle sheen and looks far more expensive than it is.')
      ]
    },
    {
      id: 'satin-slip-skirt', name: 'Satin slip skirt', cat: 'skirts', price: 160, isNew: true,
      fabric: 'Viscose', composition: '100% viscose satin, bias cut', origin: 'Made in Portugal',
      desc: 'A bias-cut slip skirt in heavy viscose satin with a flat elastic waist. Pairs with knitwear as easily as with silk.',
      details: ['Bias cut', 'Concealed elastic waist', 'Midi length', 'Unlined'],
      care: ['Hand wash cold', 'Hang to dry', 'Cool iron on the reverse'],
      colors: [C('champagne', 'Champagne', '#D9C4A6', 'neutral'), BLACK, C('ink', 'Ink', '#2C3550', 'blue')],
      spec: { kind: 'skirt', style: 'slip', len: 800, flare: .12, fit: { waist: 2, hip: 8 }, texture: 'silk', sheen: 1, folds: 4, detail: 'waist' },
      look: { skin: 2, hair: 1, style: 'long' }, model: { h: 174, size: 'S' },
      pair: ['cashmere-crew', 'rib-cardigan', 'quilted-liner-jacket'],
      reviews: [
        R('Eva L.', '2026-12-03', 5, 't', 'S', 169, 'Heavy satin', 'Heavy enough that it doesn’t show the lines of what’s underneath.'),
        R('Tomoko I.', '2026-10-27', 4, 'l', 'S', 155, 'Long on petite', 'Long on me, past mid-calf, but I like it with boots.'),
        R('Dana F.', '2026-09-09', 5, 't', 'M', 166, 'Desk to dinner', 'Comfortable waist. I’ve worn it to work and to dinner on the same day.')
      ]
    },
    {
      id: 'wool-wrap-coat', name: 'Double-faced wrap coat', cat: 'outerwear', price: 690,
      fabric: 'Wool', composition: '90% wool, 10% cashmere, double-faced', origin: 'Made in Italy',
      desc: 'An unlined, double-faced wrap coat with a shawl collar and a tie belt. Roomy enough for knitwear and long enough to cover a midi.',
      details: ['Double-faced wool and cashmere', 'Shawl collar, tie belt', 'Dropped shoulders, turn-back cuffs', 'Patch pockets'],
      care: ['Dry clean only', 'Brush after wear', 'Store on a wide hanger'],
      colors: [C('camel', 'Camel', '#B78D5E', 'neutral'), BLACK, C('grey-melange', 'Grey melange', '#9C9A97', 'grey'), C('ecru', 'Ecru', '#E5DDCB', 'white')],
      spec: { kind: 'coat', neck: 'shawl', brk: 372, sleeve: 'long', sleeveW: 11, cuff: 'turn', len: 840, drop: 8, fit: { sh: 12, bust: 20, waist: 24, hip: 28 }, flare: .06, waist: 'belt', beltY: 344, pockets: 'patch', texture: 'wool', detail: 'waist' },
      look: { skin: 4, hair: 1, style: 'bob' }, model: { h: 177, size: 'S' },
      pair: ['merino-turtleneck', 'wide-leg-trousers', 'knit-midi-dress'],
      reviews: [
        R('Sophie A.', '2026-11-29', 5, 't', 'M', 170, 'A true camel', 'Heavy, warm and beautifully finished. The camel is a true camel, not mustard.'),
        R('Ngozi E.', '2026-11-08', 5, 'l', 'S', 166, 'Very generous', 'Very generous. I’m usually an M and the S still goes over a chunky knit.'),
        R('Margot L.', '2026-10-15', 4, 't', 'M', 175, 'Long belt', 'The belt is long enough to wrap and knot properly. I wish it had an inside pocket.')
      ]
    },
    {
      id: 'trench-coat', name: 'Gabardine trench coat', cat: 'outerwear', price: 590,
      fabric: 'Cotton', composition: '100% cotton gabardine, water-repellent finish', origin: 'Made in Portugal',
      desc: 'A double-breasted trench in water-repellent cotton gabardine, with epaulettes, a buckled belt and strapped cuffs.',
      details: ['Double-breasted, notch lapels', 'Epaulettes and strapped cuffs', 'Buckled belt', 'Water-repellent finish'],
      care: ['Dry clean only', 'Re-proof once a season', 'Hang to dry if caught in rain'],
      colors: [C('stone', 'Stone', '#C7B492', 'neutral'), BLACK, C('navy', 'Navy', '#262E46', 'blue')],
      spec: { kind: 'coat', neck: 'lapel', brk: 300, sleeve: 'long', sleeveW: 9, cuff: 'strap', len: 830, fit: { sh: 10, bust: 16, waist: 18, hip: 24 }, flare: .08, closure: 'db', waist: 'buckle', epaulettes: 1, pockets: 'welt', vent: 1, texture: 'twill', lining: '#8A7A63', btn: 'horn', detail: 'waist' },
      look: { skin: 1, hair: 2, style: 'long' }, model: { h: 175, size: 'S' },
      pair: ['oxford-shirt', 'straight-jeans', 'poplin-shirt-dress'],
      reviews: [
        R('Alice W.', '2026-11-16', 5, 't', 'S', 168, 'Kept me dry', 'Kept me dry walking through a proper downpour. The stone colour is classic.'),
        R('Esra Y.', '2026-10-09', 4, 't', 'M', 164, 'Solid buckle', 'Mid-calf on me, but it hangs well. The belt buckle feels solid.'),
        R('Freya N.', '2026-09-21', 5, 'l', 'S', 172, 'Room to layer', 'Roomy enough to layer a blazer underneath.')
      ]
    },
    {
      id: 'quilted-liner-jacket', name: 'Quilted liner jacket', cat: 'outerwear', price: 260, isNew: true,
      fabric: 'Nylon', composition: 'Recycled nylon shell, recycled polyester padding', origin: 'Made in Portugal',
      desc: 'A light diamond-quilted jacket with a collarless neck, snap front and contrast binding. Wear it alone or under a coat.',
      details: ['Diamond quilting', 'Collarless, contrast binding', 'Snap front, welt pockets', 'Light padding'],
      care: ['Machine wash at 30°C', 'Tumble dry low with dryer balls', 'Do not iron'],
      colors: [C('olive', 'Olive', '#6C6A4E', 'green'), BLACK, C('stone', 'Stone', '#C8BCA6', 'neutral')],
      spec: { kind: 'jacket', neck: 'crew', sleeve: 'long', sleeveW: 9, len: 505, fit: { sh: 8, bust: 14, waist: 18, hip: 16 }, closure: 'snaps', pockets: 'welt', texture: 'quilt', binding: '#3A3128', detail: 'pocket' },
      look: { skin: 2, hair: 2, style: 'bob' }, model: { h: 172, size: 'S' },
      pair: ['fitted-tank', 'straight-jeans', 'knit-midi-dress'],
      reviews: [
        R('Holly G.', '2026-11-23', 5, 't', 'M', 167, 'Light but warm', 'Light but properly warm. It fits under my wool coat without bulk.'),
        R('Bea R.', '2026-10-18', 4, 't', 'S', 162, 'Firm snaps', 'The snaps are firm. I like the binding detail on the olive.'),
        R('Yasmin T.', '2026-09-05', 5, 'l', 'M', 170, 'Boxy on purpose', 'A boxy fit, which is what I wanted. Size down for a closer fit.')
      ]
    }
  ];

  /* deterministic stock per colour and size */
  const hash = s => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  P.forEach((p, i) => {
    p.order = i;
    p.stock = {};
    p.colors.forEach(c => {
      const st = {};
      M.SIZES.forEach(sz => { const v = hash(p.id + c.k + sz) % 13; st[sz] = v < 2 ? 0 : v < 4 ? v - 1 : v; });
      if (M.SIZES.filter(sz => st[sz] > 0).length < 3) { st.S = 6; st.M = 5; }
      st.M = Math.max(st.M, 1);
      p.stock[c.k] = st;
    });
    p.reviews.forEach((r, j) => { r.id = p.id + '-r' + j; r.helpful = hash(r.name + p.id) % 14; r.verified = true; });
  });

  M.PRODUCTS = P;
  M.byId = Object.fromEntries(P.map(p => [p.id, p]));
})();
