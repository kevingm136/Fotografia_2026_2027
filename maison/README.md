# MAISON

A women's fashion storefront built with plain HTML, CSS and JavaScript: no build step and no dependencies. Open `index.html` in a browser, or serve the folder (`python3 -m http.server`).

## What it does

- **Browse**: category navigation, instant filters (colour, size in stock, price, fabric, reduced) with live counts, sorting, and removable filter chips. An empty result suggests which filter to drop.
- **Smart search**: understands categories, colours, fabrics, sizes, price ranges ("black wool under 500"), reductions and typos, with keyboard-accessible suggestions, recent searches and recently viewed pieces.
- **Product viewer**: ghost-mannequin front, back and side views, an on-model view and a close-up detail, with a swipeable carousel, thumbnails, arrow keys and zoom.
- **Buying**: colour and size selection with stock levels, a size guide and measurement-based size finder, fit feedback, reviews (filter, sort, helpful votes, write your own), favourites and a bag with quantity, size changes, undo and a demo checkout.
- **Sync**: colour, favourites, bag and reviews update everywhere at once, persist in `localStorage`, and stay in step across open tabs.

## Files

- `index.html`: page structure and dialogs
- `css/maison.css`: design tokens, bento layout and responsive rules (container queries for the product column)
- `js/data.js`: sample catalogue (20 pieces, stock, reviews)
- `js/garments.js`: parametric SVG renderer that draws each garment in any colour and view
- `js/app.js`: state, rendering, search, routing and the bag

All products, prices, stock and reviews are sample content. No orders are charged or shipped.
