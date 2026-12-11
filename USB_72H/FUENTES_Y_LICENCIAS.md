# Inventario de fuentes y licencias · USB 72H

Fecha de consulta de todas las fuentes: 11/12/2026. La misma información está en `kit/fuentes.html`.

## Fuentes de contenido

| # | Fuente | Organismo · país | Fecha del documento | Se usa en |
|---|---|---|---|---|
| 1 | Guía de recomendaciones a los ayuntamientos ante fenómenos meteorológicos adversos · `www.112cv.gva.es/documents/163565706/163566523/guiarecomendacionesfma_cas.pdf` | Generalitat Valenciana, 112 CV · España | PDF de 26/11/2025 | Apagón, inundación, kit 72 h, botiquín, evacuación, aire libre, fuego en casa, 112 |
| 2 | Consells a la població. Risc d'inundacions · `www.112cv.gva.es/documents/163565706/163566523/ConsejosPoblacionInundaciones_val.pdf` | Generalitat Valenciana, 112 CV · España | PDF de 28/08/2025 | Inundación, apagón |
| 3 | Alimentos refrigerados tras el corte eléctrico · `www.aesan.gob.es/es/actualidad/actualidad-noticias/alimentos_refrigerados` | AESAN · España | 29/04/2025 | Alimentos, ficha 1 |
| 4 | Preguntas frecuentes DANA · `www.sanidad.gob.es/areas/alertasEmergenciasSanitarias/alertasActuales/infoDana/faq/home.htm` | Ministerio de Sanidad · España | Sin fecha | Agua, alimentos (latas), heridas |
| 5 | Boil water, WHO/FWC/WSH/15.02 · `www.who.int/publications/i/item/WHO-FWC-WSH-15.02` | OMS · internacional | 2015 | Hervir agua, contaminación química |
| 6 | Incendios forestales · `www.proteccioncivil.es/coordinacion/gestion-de-riesgos/incendios-forestales` | Protección Civil, Ministerio del Interior · España | Sin fecha | Fuego |
| 7 | Decreto 91/2023, reglamento forestal CV · `dogv.gva.es/auto/dogv/docvpub/rlgv/2023/D_2023_091_ca_C_20231229.pdf` | Generalitat Valenciana · España | 29/12/2023 | Fuego (verificado solo por resumen) |
| 8 | BOE-A-2018-8017, interfaces IR-4 e IR-97 (PMR446) · `www.boe.es/diario_boe/txt.php?id=BOE-A-2018-8017` | BOE · España | 15/06/2018 | PMR446 |
| 9 | Radioaficionados y CB-27 · `digital.gob.es/.../espectro-radioelectrico/radioaficionados-cb27` | Ministerio para la Transformación Digital y de la Función Pública · España | Consulta 11/12/2026 | Radioafición |
| 10 | Sintonitza À Punt · `www.apuntmedia.es/sintonitza` | À Punt Mèdia (emisor) · España | Consulta 11/12/2026 | FM la Safor 103.5 |

**Sin fuente oficial verificada (indicado en cada ficha):** orientación sin GPS, señales, encender y apagar un fuego pequeño. **Criterio propio del kit:** linterna antes que velas; no usar hornillos, braseros ni generadores en interiores; no comer plantas ni setas sin identificación experta.

## Datos de mapa y software

| Componente | Licencia | Versión / fecha | Ubicación |
|---|---|---|---|
| Datos OpenStreetMap (teselas, índice, callejero, SVG) | ODbL 1.0 · © colaboradores de OpenStreetMap | 11/12/2026 | `mapas/gandia-safor/` |
| Protomaps Basemap, extracto del build 20261211 (bbox -0.42,38.82,-0.02,39.18; z0-15) | Datos ODbL 1.0; Natural Earth dominio público | esquema 4.15.2 | `gandia-safor.pmtiles` |
| Datos Overpass API (POI, calles, límites municipales) | ODbL 1.0 | 11/12/2026 | `indice.js`, `callejero.*`, `*.svg` |
| @protomaps/basemaps (estilo) | BSD-3-Clause | 5.7.2 | `kit/lib/recursos-mapa.js` |
| MapLibre GL JS | BSD-3-Clause | 5.24.1 | `kit/lib/maplibre-gl.js` |
| PMTiles JS | BSD-3-Clause | 4.5.0 | `kit/lib/pmtiles.js` |
| Noto Sans (Regular, Medium, Italic; rangos 0-511 y 8192-8447) | SIL OFL 1.1 | basemaps-assets | `kit/lib/recursos-mapa.js` |
| Iconos (sprite v4 «light») | MIT (tangrams/icons) | basemaps-assets | `kit/lib/recursos-mapa.js` |

Textos completos de las licencias: `kit/lib/licencias/`. Atribución visible en el visor, en el callejero, en la ficha 2 y en `kit/fuentes.html`.

## Qué no se incluye a propósito

- Refugios, puntos de reunión y centros de evacuación: solo se incluirán si los publica la autoridad civil. Los `emergency=assembly_point` de OpenStreetMap no se usan.
- Bases militares: no se marcan como refugios.
- Fuentes: solo las que constan como agua potable en OSM (`amenity=drinking_water` o `drinking_water=yes`). No se garantiza que funcionen.
- Extractos brutos y herramientas de compilación: no están en el USB (están en `herramientas/` del repositorio y en una carpeta temporal).
