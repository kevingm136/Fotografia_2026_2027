# Spot de producto: portátil ultradelgado

Motion graphic publicitario de 22,5 s hecho a partir de la fotografía de producto de KM Fotografía.

## Entregables (`video/`)

| Archivo | Formato | Uso |
|---|---|---|
| `spot_16x9_1920x1080.mp4` | 16:9 · 1920×1080 · 30 fps | YouTube, web, pantallas |
| `spot_9x16_1080x1920.mp4` | 9:16 · 1080×1920 · 30 fps | Reels, TikTok, Stories (zonas seguras respetadas) |
| `spot_1x1_1080x1080.mp4` | 1:1 · 1080×1080 · 30 fps | Feed de Instagram / Facebook |

## Guion por tiempos (120 BPM, cortes en el beat)

| Tiempo | Plano / cámara | Movimiento | Texto |
|---|---|---|---|
| 0–3 s | **Cenital** 3D, portátil cerrado | Push-in desde arriba + giro, barrido de luz | Ligera. / Delgada. / **Imparable.** |
| 3–6 s | **Macro rasante (modo detalle)** del canto | Travelling lateral sobre curva Catmull-Rom, luego pull-back | Tan delgada que casi **desaparece.** + cota "Perfil ultradelgado" |
| 6–9,5 s | **Órbita 3/4 → frontal** | La tapa se abre con spring, la pantalla se enciende con bloom | Ábrela. → Y todo **cobra vida.** |
| 9,5–12,5 s | **Zoom infinito** a través de la pantalla | La cámara entra en la pantalla; Ken Burns sobre el fondo | Una pantalla que te atrapa. |
| 12,5–16,5 s | **Tu foto** + interacción | Cursor que hace clic en puntos clave, lupa de detalle 2,1×, tilt 3D, tarjetas glass | Cada detalle, **pensado para ti.** |
| 16,5–19 s | **Picado → contrapicado** (crane) | Giro 360° del portátil abierto | Ligera por fuera. **Imparable por dentro.** |
| 19–22,5 s | **CTA** con tu foto | Entrada con spring, clic en el botón con ripple, cierre fijo ≥2 s | **Hazla tuya.** · Disponible ahora |

Transiciones: whip pan con desenfoque direccional (en el beat) y zoom infinito a través de la pantalla.

## Psicología de color (sin dorado ni negro)
- **Azul cobalto eléctrico** `#1F4BFF`: confianza, tecnología, precisión. Además es el color del propio producto y de su pantalla.
- **Violeta** `#8B3FEF`: exclusividad, creatividad y sensación premium sin caer en el lujo clásico.
- **Porcelana / hielo** `#F4F6FC`: limpieza, aire y espacio en blanco, en la línea del minimalismo premium.
- **Índigo profundo** `#121A4A` para el texto en lugar del negro: igual de legible y más elegante.
- **Coral** `#FF4F6A → #FF7A59` **solo en el botón de compra**: es el complementario cálido del azul. Por el efecto Von Restorff, el ojo va directo a la acción.

## Psicología de ventas aplicada
- **Gancho en 0–1 s**: movimiento fuerte y una sola palabra.
- **Regla de tres** como mantra de marca ("Ligera. Delgada. Imparable."). Abre el spot y vuelve a aparecer en el cierre (efecto de mera exposición).
- **Beneficios, no especificaciones**: lenguaje sensorial ("te atrapa", "cobra vida"). No se inventan cifras.
- **Identidad y pertenencia**: "pensado para ti", "Cabe en tu vida".
- **Interacción simulada** (cursor, lupa, clic): el espectador se imagina usándolo.
- **Momento de calma antes del CTA** y **peak-end rule**: el mejor plano va al final.
- **CTA de posesión** ("Hazla tuya") con urgencia suave ("Disponible ahora").

## Volver a renderizar
```bash
cd fuente
npm install                 # three.js
node render.mjs 169 video ../video/v169.mp4   # 169 | 916 | 11
python3 audio_gen.py mix.wav                   # música + SFX sintetizados
```
Para cambiar textos, edita el objeto `TX` en `index.html`. La música es sintetizada y libre de derechos; puedes reemplazarla por una pista licenciada.
