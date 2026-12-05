# KM Fotografía · Anuncio motion graphic 2026

Anuncio de producto estilo Apple para **KM Fotografía (Medellín)**: photobook con pasta cristal, caja con moño,
impresiones, polaroids, tarjeta de sellos y cotizador por WhatsApp. Todo el texto, precios y fotos salen de la web
de la marca (`KM_Fotografia_2026_2027_Pagina_Completa.html`); no hay cifras ni testimonios inventados.

| Archivo | Formato | Uso |
|---|---|---|
| `renders/KM_Fotografia_Anuncio_9x16.mp4` | 1080×1920 · 30 fps · 30 s | Reels, TikTok, Historias |
| `renders/KM_Fotografia_Anuncio_1x1.mp4` | 1080×1080 · 30 fps · 30 s | Feed de Instagram / Facebook |
| `renders/KM_Fotografia_Anuncio_16x9.mp4` | 1920×1080 · 30 fps · 30 s | YouTube, web, pantallas |

## Guion por tiempos (120 BPM · cada corte cae en un beat)

| Seg. | Escena | Cámara / técnica | Texto en pantalla |
|---|---|---|---|
| 0–3 | **Gancho**: el iris de un obturador se abre y el photobook entra girando | Spin con freno *expo-out*, push-in, flotación | «Hay días que merecen / durar toda la vida.» |
| 3–6 | **Héroe** sobre lavanda (revelado circular) | Órbita 3/4 en contrapicado, sombra de contacto | «Colección Gold · Photobook — Formato XL. 30×60 cm · 50 fotografías · 8 hojas» |
| 6–9 | **Modo detalle**: pasta cristal, grosor y hojas | Zoom-through con desenfoque, perfil 3/4 macro, profundidad de campo, barrido de luz sobre el cristal | «Hecho para atesorar — Pasta cristal. Con material del color de tu vestido.» |
| 9–13 | **Apertura**: la tapa se abre y pasan las páginas | Picado alto, páginas con curvatura física, contador 0→50 / 0→8 | «50 fotografías · 8 hojas» → «Tu historia, bien contada.» |
| 13–17 | **Cenital** (flat lay) | Whip pan, plano cenital que rota, caída de objetos con física de muelle, etiquetas | «Del archivo digital a tus manos.» · 20×30 Carta · 15×20 Media carta · 10×15 Postal · Caja con moño |
| 17–21 | **Tarjeta de sellos** | Inmersión en la tarjeta, se levanta en 3D; 5 sellos al ritmo con impacto y chispas | «Junta 5 sellos, la sesión es nuestra.» · Sesión de regalo |
| 21–25 | **Cotizador** (interacción) | Whip vertical, tarjeta de cristal 3D, dedo que toca Premium y «Enviar por WhatsApp» | «Sesiones desde $79.900» |
| 25–30 | **Cierre + CTA** | Iris cierra/abre, momento de calma, logo con golpe, CTA fijo 3 s | «Reserva tu fecha con tiempo: la agenda es limitada.» · KM. Fotografía · WhatsApp +57 300 579 4428 · @km_fotografo01 |

## Psicología de color (sin dorado ni negro)

- **Esmeralda** (producto, cintas, acentos): exclusividad, permanencia, valor; es el color de la marca y del vestido.
- **Lavanda / malva**: elegancia, sensibilidad y nostalgia; el tono emocional de quinceañeras y recuerdos.
- **Mandarina**: energía y acción; se reserva para el iris, los sellos y los botones de llamada a la acción.
- **Azul cobalto**: confianza; aparece justo cuando se muestran los precios.
- **Papel marfil**: limpieza y aire de producto premium (inicio y cierre).

## Psicología de venta aplicada

- **Gancho emocional** (0–1 s): obturador + promesa «durar toda la vida».
- **Tangibilidad / efecto de dotación**: el producto se ve, se abre, se toca («El recuerdo que se toca»).
- **Anclaje y señuelo**: Gold aparece como «La más completa» y Premium es la opción que se elige en pantalla.
- **Reciprocidad / fidelización**: tarjeta de 5 sellos = sesión de regalo.
- **Precio de entrada visible**: «Sesiones desde $79.900».
- **Escasez real** (texto de la web): «Reserva tu fecha con tiempo: la agenda es limitada.»
- **Una sola acción**: WhatsApp, repetido en el cotizador y en el cierre, con el CTA quieto 3 s.

## Cómo regenerar

```bash
npm install                      # three.js + tipografías de marca (Manrope, DM Serif Display)
python3 audio/make_audio.py raw.wav && ffmpeg -i raw.wav -af loudnorm=I=-14:TP=-1.2 audio/km_score.wav
node render.mjs video 1080x1920 v.mp4 30 0 30 2   # 30 fps, 2 subframes de motion blur
ffmpeg -i v.mp4 -i audio/km_score.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest final.mp4
node render.mjs stills 1080x1920 0.5,7,14.8 out/  # capturas de control
```

Vista previa en vivo: sirve la carpeta (`npx serve .`) y abre `index.html?w=1080&h=1920` (también `?t=12` para saltar a un segundo).

La música y los efectos son sintetizados (libres de derechos). Si se reemplaza por música comercial, debe tener licencia para publicidad.
