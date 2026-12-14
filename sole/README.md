# Sole

A single-screen concept store for sneakers. It is plain HTML, CSS and JavaScript, with no build step.

Open `index.html` through any static server, for example `python3 -m http.server` run from this folder.

- `data.js` holds the products, colourways, specs and sample reviews.
- `app.js` runs the product viewer, rail, filters, search, favourites, bag and reviews.
- `assets/shoes/<model>/<colour>/` holds one WebP per angle (side, front, back, top), each with a transparent background, in three sizes.

The products, prices, ratings, reviews and checkout are sample content.

The sneaker images were generated with AI and cut out locally. The extra colourways are recolours of the same images, so every angle stays consistent.
