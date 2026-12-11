# USB 72H · Kit de emergencia sin internet

Kit de emergencia para un USB: guías en español con lenguaje simple, fichas A4 para imprimir, plan de radio y walkies, y mapas sin conexión de Gandia y la Safor (Comunitat Valenciana, España). Se abre con doble clic en `USB_72H/EMPIEZA_AQUI.html`, sin internet, cuenta, instalación ni servidor.

- **El kit para copiar al USB:** carpeta [`USB_72H/`](USB_72H/) (21 MB). Léase [`USB_72H/README.md`](USB_72H/README.md).
- **Fuentes y licencias:** [`USB_72H/FUENTES_Y_LICENCIAS.md`](USB_72H/FUENTES_Y_LICENCIAS.md).
- **Pruebas:** [`USB_72H/PRUEBAS.md`](USB_72H/PRUEBAS.md) y carpeta [`pruebas/`](pruebas/).
- **Herramientas de compilación** (no van al USB): [`herramientas/`](herramientas/).

> Este kit no sustituye las instrucciones de las autoridades. Estado: primera versión (v0.1, 11/12/2026). Probado solo en Windows 10 con Edge y Chrome.

## Copiar al USB

Copia la carpeta `USB_72H` completa a la raíz del USB. No hace falta formatear el USB. Para mapas grandes (más de 4 GB por archivo) el USB necesita exFAT o NTFS; la versión actual no tiene archivos grandes.

## Reconstruir el kit

Requisitos: Python 3.12, Node.js 22 o superior, Microsoft Edge o Google Chrome, y la CLI [`pmtiles`](https://github.com/protomaps/go-pmtiles) (no se incluye).

```powershell
# 1. Dependencias del visor (en una carpeta temporal, fuera del USB)
npm i maplibre-gl@5.24.1 pmtiles@4.5.0 @protomaps/basemaps@5.7.2

# 2. Extracto de teselas de la Safor (unos 12 MB; descarga solo lo necesario con peticiones de rango)
pmtiles extract https://build.protomaps.com/AAAAMMDD.pmtiles safor.pmtiles --bbox=-0.42,38.82,-0.02,39.18

# 3. Datos OSM (Overpass, consultas pequeñas)
python -I herramientas/1_descargar_osm.py CARPETA_TEMPORAL/osm

# 4. Visor: MapLibre, PMTiles, estilo, fuentes e iconos incrustados
node herramientas/2_preparar_visor.mjs CARPETA_NPM CARPETA_FUENTES CARPETA_SPRITES USB_72H

# 5. Índice de búsqueda, callejero y SVG
python -I herramientas/3_procesar_osm.py CARPETA_TEMPORAL/osm USB_72H/mapas/gandia-safor AAAA-MM-DD

# 6. PDF A4
python -I herramientas/4_generar_pdf.py USB_72H

# 7. Prueba sin conexión sobre una copia
node herramientas/5_probar_offline.mjs RUTA_COPIA "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" edge INFORME
```

Fuentes Noto Sans y sprites: `github.com/protomaps/basemaps-assets` (`fonts/Noto Sans {Regular,Medium,Italic}/{0-255,256-511,8192-8447}.pbf`, `sprites/v4/light*`).

**No descargues masivamente teselas del servidor público de OpenStreetMap.** Este proyecto usa extractos de los builds de Protomaps y consultas pequeñas a Overpass.

## Licencias

- Datos de mapa: © colaboradores de OpenStreetMap, ODbL 1.0.
- Software de terceros: ver `USB_72H/kit/lib/licencias/`.
- Contenido y código propios: pendiente de elegir licencia antes de publicar.
