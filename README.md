# USB 72H · Kit de emergencia sin internet

Kit de emergencia para un USB, para toda España: panel principal, guías en español con lenguaje simple, fichas A4 para imprimir, emisoras públicas por comunidad y provincia, walkies, y un mapa táctico de España con calles, búsqueda, marcas y rutas. Todo sin conexión. Se abre con doble clic en `USB_72H/EMPIEZA_AQUI.html`, sin internet, cuenta, instalación ni servidor.

- **El kit para copiar al USB:** carpeta [`USB_72H/`](USB_72H/) (2,48 GB con el mapa). Léase [`USB_72H/README.md`](USB_72H/README.md).
- **Fuentes y licencias:** [`USB_72H/FUENTES_Y_LICENCIAS.md`](USB_72H/FUENTES_Y_LICENCIAS.md).
- **Pruebas:** [`USB_72H/PRUEBAS.md`](USB_72H/PRUEBAS.md) y carpeta [`pruebas/`](pruebas/).
- **Herramientas de compilación** (no van al USB): [`herramientas/`](herramientas/).

> Este kit no sustituye las instrucciones de las autoridades. Estado: v0.3 (14/12/2026). Probado solo en Windows 10 con Edge y Chrome.

## Descargar el mapa de España

**El archivo del mapa (`USB_72H/mapas/espana/espana.pmtiles`, unos 2,4 GB) no está en el repositorio ni en la descarga ZIP**: pesa demasiado para GitHub. Se descarga directamente de los builds públicos de [Protomaps](https://protomaps.com) (datos de OpenStreetMap), pidiendo solo las teselas de España.

En Windows, con internet y al menos 3 GB libres:

1. Descarga el kit (ZIP de la última [Release](../../releases/latest)) y descomprímelo.
2. Haz doble clic en `herramientas/DESCARGAR_MAPA.cmd`. El script descarga la herramienta `pmtiles` v1.31.2 (comprueba su huella SHA-256), busca el build más reciente de Protomaps y guarda el mapa en `USB_72H/mapas/espana/espana.pmtiles`. Puede tardar más de una hora.
3. Copia la carpeta `USB_72H` al USB.

En macOS o Linux, con la CLI [`pmtiles`](https://github.com/protomaps/go-pmtiles) instalada y la fecha del build más reciente de `https://build-metadata.protomaps.dev/builds.json`:

```sh
pmtiles extract https://build.protomaps.com/AAAAMMDD.pmtiles USB_72H/mapas/espana/espana.pmtiles --region=herramientas/region_espana.geojson --maxzoom=15
```

Protomaps solo conserva los builds de los últimos dos meses aproximadamente. Un mapa descargado otro día será de un build más reciente que el usado para el índice de búsqueda (20261211): se ve igual, pero puede tener calles o puntos que el buscador no encuentra, y su huella SHA-256 no coincidirá con la de la comprobación de abajo.

## Copiar al USB

Comprueba que el USB tiene al menos 2,5 GB libres y copia la carpeta `USB_72H` completa a su raíz. En el Explorador de Windows, la carpeta preparada ocupa aproximadamente 2,31 GB (145 archivos). El archivo más grande ocupa 2,42 GB decimales y cabe en un USB con formato FAT32.

Para comprobar la copia, conecta el pendrive de nuevo y compara sus archivos con el kit preparado en el ordenador. Desde la raíz del proyecto, con Python 3.12 y sustituyendo `E:` por la letra del USB:

```powershell
python -I herramientas/8_verificar_copia.py USB_72H "E:\USB_72H"
```

La comprobación lee ambas carpetas y compara el contenido mediante SHA-256. Si indica un fallo, vuelve a copiar el archivo señalado y repite la comprobación. Puedes conservar archivos personales adicionales en el pendrive.

**Comprobar el mapa en Windows sin instalar Python.** Conecta el pendrive de nuevo y abre PowerShell. Este comando comprueba el archivo grande de la edición preparada el 11/12/2026. Sustituye `E:` por la letra que muestra el Explorador para el USB.

```powershell
(Get-FileHash -LiteralPath 'E:\USB_72H\mapas\espana\espana.pmtiles' -Algorithm SHA256 -ErrorAction Stop).Hash -eq '6F8162DDC2F94734848B78FC70B2B8D4A7901B84F2AB61883F99D59759208AB6'
```

`True` confirma que el mapa coincide con esta edición. Si aparece `False`, compara la copia con el mapa de tu ordenador, especialmente si lo has regenerado. Si PowerShell indica que el archivo no existe, revisa la letra de la unidad y la carpeta de destino. Para probar el uso cotidiano, abre `EMPIEZA_AQUI.html` desde el pendrive, busca tu municipio en el visor y abre una ficha en PDF.

## Reconstruir el kit

Requisitos: Python 3.12, Node.js 22 o superior, Microsoft Edge o Google Chrome, y la CLI [`pmtiles`](https://github.com/protomaps/go-pmtiles) (no se incluye).

```powershell
# 1. Dependencias del visor (en una carpeta temporal, fuera del USB)
npm install --prefix CARPETA_NPM maplibre-gl@5.24.1 pmtiles@4.5.0 @protomaps/basemaps@5.7.2 @mapbox/vector-tile@2.0.5 pbf@5.2.1

# 2. Mapa de España (unos 2,4 GB; descarga solo las teselas de la región con peticiones de rango)
pmtiles extract https://build.protomaps.com/AAAAMMDD.pmtiles CARPETA_TEMPORAL/espana.pmtiles --region=herramientas/region_espana.geojson --maxzoom=15
if ($LASTEXITCODE -ne 0) { throw "No se ha completado la descarga del mapa." }
pmtiles verify CARPETA_TEMPORAL/espana.pmtiles
if ($LASTEXITCODE -ne 0) { throw "El archivo PMTiles no ha superado la verificación." }
Copy-Item -LiteralPath 'CARPETA_TEMPORAL/espana.pmtiles' -Destination 'USB_72H/mapas/espana/espana.pmtiles'

# 3. Visor: MapLibre, PMTiles, estilos día/noche, fuentes e iconos incrustados
# Para las versiones indicadas, prepara los avisos de licencia incluidos con esta edición:
Copy-Item -LiteralPath 'USB_72H/kit/lib/licencias/pmtiles_BSD-3.txt' -Destination 'CARPETA_NPM/LICENSE_pmtiles'
Copy-Item -LiteralPath 'USB_72H/kit/lib/licencias/protomaps-basemaps_BSD-3.txt' -Destination 'CARPETA_NPM/LICENSE_basemaps'
Copy-Item -LiteralPath 'USB_72H/kit/lib/licencias/noto-sans_OFL-1.1.txt' -Destination 'CARPETA_FUENTES/OFL.txt'
Copy-Item -LiteralPath 'USB_72H/kit/lib/licencias/iconos-tangrams_MIT.md' -Destination 'CARPETA_SPRITES/LICENSE_tangrams_icons.md'
node herramientas/2_preparar_visor.mjs CARPETA_NPM CARPETA_FUENTES CARPETA_SPRITES USB_72H

# 4. Radio: listados oficiales del Ministerio (FM de RNE, FM autonómicas)
python herramientas/7_radio.py CARPETA_TEMPORAL/radio CARPETA_TEMPORAL/radio-generada/radio.js   # PYPDF_DIR = carpeta con pypdf
if ($LASTEXITCODE -ne 0) { throw "No se han podido generar los listados de radio." }
Copy-Item -LiteralPath 'CARPETA_TEMPORAL/radio-generada/radio.js','CARPETA_TEMPORAL/radio-generada/radio-fm.txt' -Destination 'USB_72H/kit/datos'

# 5. Índice de búsqueda de España, sacado del propio mapa (sin descargas)
node herramientas/6_indice_desde_mapa.mjs CARPETA_NPM USB_72H/mapas/espana/espana.pmtiles herramientas/region_espana.geojson USB_72H/kit/datos/radio.js CARPETA_TEMPORAL/indice-generado
if ($LASTEXITCODE -ne 0) { throw "No se ha podido generar el índice de España." }
Copy-Item -Path 'CARPETA_TEMPORAL/indice-generado/mapas/espana/indice/*.js' -Destination 'USB_72H/mapas/espana/indice'
Copy-Item -LiteralPath 'CARPETA_TEMPORAL/indice-generado/kit/datos/lugares.js','CARPETA_TEMPORAL/indice-generado/kit/datos/provincias.js' -Destination 'USB_72H/kit/datos'

# 6. (Ejemplo de Gandia) datos OSM de la Safor, callejero y SVG
python -I herramientas/1_descargar_osm.py CARPETA_TEMPORAL/osm
python -I herramientas/3_procesar_osm.py CARPETA_TEMPORAL/osm CARPETA_TEMPORAL/safor
if ($LASTEXITCODE -ne 0) { throw "No se ha podido generar el callejero de la Safor." }
Copy-Item -LiteralPath 'CARPETA_TEMPORAL/safor/gandia.svg','CARPETA_TEMPORAL/safor/safor.svg','CARPETA_TEMPORAL/safor/callejero.html' -Destination 'USB_72H/mapas/gandia-safor'

# 7. PDF A4
python -I herramientas/4_generar_pdf.py USB_72H

# 8. Pruebas: cálculos y prueba sin conexión sobre una copia
# Tras editar las guías, actualiza el índice con python herramientas/9_indexar_guias.py
python herramientas/9_indexar_guias.py --comprobar RUTA_COPIA
if ($LASTEXITCODE -ne 0) { throw "Revisa el índice de las guías de la copia." }
node herramientas/pruebas_unitarias/geo.test.mjs
node herramientas/pruebas_unitarias/sol.test.mjs
node herramientas/5_probar_offline.mjs RUTA_COPIA "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" edge INFORME
```

Fuentes Noto Sans y sprites: `github.com/protomaps/basemaps-assets` (`fonts/Noto Sans {Regular,Medium,Italic}/{0-255,256-511,8192-8447}.pbf`, `sprites/v4/light*` y `sprites/v4/dark*`).

**No descargues masivamente teselas del servidor público de OpenStreetMap.** Este proyecto usa extractos de los builds de Protomaps.

## Licencias

- Datos de mapa: © colaboradores de OpenStreetMap, ODbL 1.0.
- Software de terceros: ver `USB_72H/kit/lib/licencias/`.
- Código y documentación originales de USB 72H: [licencia MIT](LICENSE). Los datos, las bibliotecas y los materiales de terceros se identifican en el inventario de fuentes.
