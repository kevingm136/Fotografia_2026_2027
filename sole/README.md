# Sole

Tienda de tenis en español, con precios en pesos colombianos (COP). Hecha con React, TypeScript, Tailwind CSS v4 y Motion.

- **Inicio:** banner horizontal de 5 anuncios que pasa solo y se puede arrastrar.
- **Catálogo:** organizado por secciones (Running, Urbano, Clásicos y Trail), con filtro Hombre/Mujer, precio, color y talla.
- **Detalle del modelo:** panel con visor de 4 ángulos (arrastrar para girar, lupa, puntos de detalle, pantalla completa), colores, tallas EU, especificaciones y reseñas.
- **Favoritos y bolsa:** se guardan en el navegador. El pedido se envía por WhatsApp.
- **Componentes de terceros:**
  - `GooeyInput`, `FloatingDock` y `Stateful Button` de Aceternity UI.
  - `HoloCard` de React Bits.

## Uso

```sh
npm install
npm run dev      # desarrollo
npm run build    # genera dist/
```

## Ajustes

- **Número de WhatsApp de la tienda:** `WHATSAPP_NUMBER` en `src/data.ts`, en formato internacional sin "+" (por ejemplo `573001234567`). Si queda vacío, WhatsApp abre el mensaje y deja elegir el contacto.
- **Productos, precios, colores y reseñas:** `src/data.ts`. Son contenido de muestra.
- **Imágenes:**
  - Los tenis están en `public/assets/shoes/<modelo>/<color>/`. Cada color tiene 4 vistas y una tarjeta `card.webp`.
  - Los fondos del banner están en `public/assets/hero/`.
