# USB 72H · Kit de emergencia sin internet (primera versión)

Kit para un apagón, un corte de agua o una caída de las comunicaciones. Funciona desde un USB, sin internet, sin cuenta, sin instalación y sin servidor.

**Cómo se usa:** doble clic en `EMPIEZA_AQUI.html`. Si el navegador no funciona, usa los PDF de `imprimir/` y `mapas/gandia-safor/callejero.pdf`. **Imprime las tres fichas:** el USB necesita un equipo con batería; el papel es el respaldo.

> Este kit no sustituye las instrucciones de las autoridades. Revisión del contenido: 11/12/2026.

## Contenido

| Carpeta / archivo | Qué es |
|---|---|
| `EMPIEZA_AQUI.html` | Portada con 4 botones: Primeras acciones, Guías, Mapas, Radio (teclas de acceso 1-4) |
| `LEEME.txt` | Instrucciones en texto simple (Bloc de notas) |
| `kit/primeras-acciones.html` | Qué hacer ahora, en la primera hora y en las primeras 24 h |
| `kit/guias/` | Guías: urbana (apagón, agua, comunicaciones, inundación, kit 72 h, botiquín, alimentos, evacuación, plantilla familiar), aire libre, agua, fuego |
| `kit/radio.html` | FM (solo recepción), walkies PMR446, radioafición, 112, mensaje de ejemplo |
| `kit/mapas.html` + `kit/mapas.js` | Visor MapLibre + PMTiles, búsqueda local, catálogo de paquetes |
| `kit/fuentes.html` | Fuentes, licencias, fechas y lo que falta verificar |
| `kit/lib/` | MapLibre GL JS, PMTiles, estilo, fuentes e iconos incrustados + `licencias/` |
| `imprimir/` | Fichas A4 (HTML y PDF): 1 primeras 24 h · 2 mapa local · 3 plan familiar, radio y contactos |
| `mapas/gandia-safor/` | `gandia-safor.pmtiles`, `indice.js` (búsqueda), `callejero.html/.pdf`, `gandia.svg`, `safor.svg` |
| `mapas/paquetes.js` | Catálogo de paquetes (incluidos y pendientes) |

## Tamaño de cada paquete (medido el 11/12/2026, bytes decimales)

| Paquete | Estado | Tamaño |
|---|---|---|
| Portada, guías, radio, fichas (HTML + PDF) | Incluido | 0,59 MB |
| Visor (`kit/lib`: MapLibre, PMTiles, estilo, fuentes, iconos, licencias) | Incluido | 2,37 MB |
| Gandia, la Safor y alrededores: `gandia-safor.pmtiles` (z0-15) | Incluido | 11,74 MB |
| Gandia-Safor: índice de búsqueda, callejero HTML/PDF, SVG | Incluido | 6,45 MB |
| **Total del USB_72H** | | **21,20 MB** (38 archivos, con README, fuentes y pruebas) |
| Europa general | Pendiente | z6 11 MB · z7 59 MB · **z8 198 MB** (propuesta) |
| España, Portugal, Francia y Andorra | Pendiente | z11 579 MB · z12 1,4 GB · **z13 2,9 GB** (propuesta) |
| Canarias | Pendiente | z12 5,8 MB |
| Comunitat Valenciana con calles (opcional) | Pendiente | z14 116 MB |

Los tamaños pendientes son estimaciones de `pmtiles extract --dry-run` sobre el build de Protomaps del 11/12/2026. No se ha descargado nada. Con la propuesta (z8 + z13 + Canarias + CV z14) el total sería de unos 3,2 GB, muy por debajo del límite de 12 GB.

## Qué funciona y qué falta

**Funciona (probado):**
- Portada, guías, radio, fichas y fuentes: 14 páginas HTML, sin enlaces rotos, sin recursos externos.
- Navegación con teclado (Tab, Intro; enlace «Saltar al contenido»).
- Búsqueda local por nombre (sin tildes), municipio y categoría: 4.230 entradas, 42 municipios.
- Visor MapLibre con PMTiles elegido desde el navegador (selector de archivo). Fuentes e iconos locales.
- 4 PDF: tres fichas A4 de una página y el callejero (23 páginas).
- Ninguna petición a internet desde el kit.

**Falta o está pendiente:**
- Frecuencias de RNE, Cadena SER Radio Gandia y otras emisoras (no hemos podido leer las webs de los emisores).
- Puntos oficiales (refugios, puntos de reunión, albergues) de Gandia y la Safor: no hemos encontrado una lista publicada por la autoridad civil. El mapa no muestra ninguno.
- Cantidad oficial de agua por persona y día; dosis oficial española de lejía; condiciones actuales de CB-27.
- Fichas de orientación, señales y encender/apagar fuego: conocimiento general, sin fuente oficial (se indica en cada ficha).
- Paquetes de mapa de Europa, España-Portugal-Francia-Andorra, Canarias y CV (pendientes de tu permiso).
- El visor no abre el mapa solo con doble clic: Chrome y Edge no dejan leer archivos locales sin elegirlos. Hay que elegir `gandia-safor.pmtiles` una vez por sesión.
- Municipios cortados por el borde de la zona descargada (por ejemplo Cullera, Pego o Dénia) no están en la búsqueda.

## Sistemas y navegadores probados

- **Probado:** Windows 10 Home 22H2 (10.0.19045) con Microsoft Edge 158.0.4370.61 y Google Chrome 158.0.8127.108, en modo sin interfaz (headless) con perfil nuevo.
- **No probado:** Firefox, macOS, Linux, Android, iOS, equipos antiguos, un USB físico y la desconexión real del adaptador de red (la red se bloqueó por software). **No garantizamos que funcione en cualquier equipo.**

Detalle en [PRUEBAS.md](PRUEBAS.md). Fuentes y licencias en [FUENTES_Y_LICENCIAS.md](FUENTES_Y_LICENCIAS.md).
