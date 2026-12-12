# USB 72H · Kit de emergencia sin internet para toda España (v0.2)

Kit para un apagón, un corte de agua o una caída de las comunicaciones. Funciona desde un USB, sin internet, sin cuenta, sin instalación y sin servidor.

Abre el panel con doble clic en `EMPIEZA_AQUI.html`. Para tener el kit en papel, imprime la ficha de primeras 24 horas, tu plan familiar y un mapa de tu zona. La ficha 2 contiene el mapa de Gandia. Para otro municipio, abre «Mapa táctico», elige `mapas/espana/espana.pmtiles`, busca el municipio, ajusta la vista y pulsa «Imprimir vista». Comprueba en la vista previa que se leen los nombres de las calles y que aparecen los puntos de encuentro que necesitas.

> Este kit no sustituye las instrucciones de las autoridades. Revisión del contenido: 11/12/2026.

## Preparar el plan familiar

Desde [Pregunta al kit](EMPIEZA_AQUI.html#pregunta-kit) puedes escribir **Mi plan** y elegir qué dato consultar. **¿Dónde quedamos?** muestra los puntos de encuentro anotados en este navegador. Para encontrar instrucciones en las guías, prueba **Busca en las guías linternas** y abre una de las fichas que aparecen.

1. Marca lo que tienes en el kit y pulsa **Solo pendientes**. Vuelve a pulsar para revisar todo. Con **Imprimir lo que falta** puedes llevarte una lista en papel para marcar los artículos pendientes.
2. Rellena **Mi plan**. Pulsa **Imprimir mi plan y la lista pendiente** para obtener una copia con los contactos y los artículos que faltan. La ficha 3 sigue disponible en blanco. La copia contiene datos personales.
3. Si aparece un aviso de guardado, conserva una copia antes de cerrar. Borrar el plan del navegador no elimina copias impresas ni archivos PDF.

Para comprobar el panel en una copia de prueba, usa datos ficticios. Marca un artículo y verifica que quedan 12 de 13 pendientes. Recarga la página y comprueba que las marcas y el plan se mantienen si el navegador permite guardar. Abre la vista previa, comprueba los 12 artículos y el contacto, cancela y verifica que el panel vuelve a aparecer. Prueba también con todos los artículos marcados.

## Contenido

| Carpeta / archivo | Qué es |
|---|---|
| `EMPIEZA_AQUI.html` | Panel principal: hora, red y batería del equipo, 112, primeros pasos, 6 botones (teclas 1-6), «Mi zona» (provincia: salida y puesta de sol, emisoras), lista del kit 72 h y «Mi plan» (se guardan en el navegador) |
| `LEEME.txt` | Instrucciones en texto simple (Bloc de notas) |
| `kit/primeras-acciones.html` | Qué hacer ahora, en la primera hora y en las primeras 24 h |
| `kit/guias/` | Guías: urbana (apagón, agua, comunicaciones, inundación, kit 72 h, botiquín, alimentos, evacuación, plantilla familiar), aire libre, agua, fuego |
| `kit/radio.html` | Emisoras públicas por comunidad y provincia (RNE FM, radio autonómica), ES-Alert, walkies PMR446, radioafición, 112, mensaje de ejemplo |
| `kit/mapas.html` | Mapa táctico: toda España con calles, zoom hasta 19, modo día/noche, búsqueda sin internet, «lo más cercano», marcas, rutas con distancia y rumbo, coordenadas (decimal, grados y UTM), exportar/importar GPX y GeoJSON, imprimir la vista |
| `kit/datos/` | Radio (listados del Ministerio), lugares de España, provincias y capitales |
| `kit/lib/` | MapLibre GL JS, PMTiles, estilos día/noche, fuentes e iconos incrustados + `licencias/` |
| `imprimir/` | Fichas A4 (HTML y PDF): 1 primeras 24 h · 2 mapa local (ejemplo: Gandia) · 3 plan familiar, radio y contactos |
| `mapas/espana/` | `espana.pmtiles` (mapa) e `indice/` (calles y puntos útiles por celdas de 1°) |
| `mapas/gandia-safor/` | Ejemplo en papel: callejero HTML/PDF y mapas SVG de Gandia y la Safor |

## Tamaño de cada paquete (medido el 11/12/2026, bytes decimales)

| Paquete | Tamaño |
|---|---|
| Mapa de España con calles: `espana.pmtiles` (península, Baleares, Canarias, Ceuta y Melilla; z0-15) | 2.415,16 MB |
| Índice de búsqueda de España (95.993 lugares, 873.359 calles, 154.590 puntos útiles) | 54,90 MB |
| Ejemplo de Gandia (callejero HTML/PDF, SVG) | 6,09 MB |
| Visor (`kit/lib`: MapLibre, PMTiles, estilos, fuentes, iconos, licencias) | 2,50 MB |
| Frecuencias de radio (`radio.js` y `radio-fm.txt` de `kit/datos/`) | 0,20 MB |
| Panel, guías, fichas y demás archivos | 0,75 MB |
| **Total de la carpeta USB_72H** | **2.479,61 MB** (145 archivos) |

## Qué funciona y qué falta

**Funciona (probado en Edge y Chrome, sin red):**
- Panel con 6 botones y navegación con teclado; «Mi zona» para las 52 provincias.
- Radio: 904 frecuencias FM de RNE, 13 comunidades con radio autonómica, de listados oficiales.
- Mapa de España: carga desde el archivo elegido, rótulos con fuentes locales, zoom 18,5 con calles, modo noche.
- Búsqueda sin tildes de lugares («gandia»), calles («blasco ibanez, gandia», «mayor, ourense») y puntos útiles cercanos.
- Marcas y rutas con distancia; coordenadas UTM correctas.
- Ninguna petición a internet desde el kit.

**Falta o está pendiente:**
- El visor no abre el mapa solo con doble clic: Chrome y Edge no dejan leer archivos locales sin elegirlos. Hay que elegir `espana.pmtiles` cada vez que se abre la página.
- Puntos útiles (farmacias, centros de salud, agua potable, tiendas…) salen de OpenStreetMap: pueden faltar, estar cerrados o no ser correctos. No hay direcciones postales en el índice de España.
- Puntos oficiales (refugios, puntos de reunión, albergues): no incluidos. No hay una lista nacional publicada por la autoridad civil.
- Radio: el listado del Ministerio no dice qué programa de RNE emite cada frecuencia. Sin datos autonómicos para Cantabria, Castilla y León, Navarra, La Rioja, Ceuta y Melilla. Sin emisoras privadas.
- Dosis de lejía aplicable al producto disponible y condiciones actuales de CB-27.
- Fichas de orientación, señales y encender/apagar fuego: conocimiento general, sin fuente oficial (se indica en cada ficha).
- «Mi plan», el kit 72 h, las marcas y las rutas se guardan en el navegador del equipo, no en el USB. Para llevar el plan y los artículos pendientes a otro equipo, imprime el resumen o guárdalo como PDF desde el diálogo de impresión. Para las marcas y las rutas usa GPX/GeoJSON.
- La salida y puesta de sol son aproximadas (algoritmo de NOAA, calculado para la capital de provincia).

## Sistemas y navegadores probados

- **Probado:** Windows 10 Home 22H2 (10.0.19045) con Microsoft Edge 158.0.4370.61 y Google Chrome 158.0.8127.108, sin interfaz (headless), con perfil nuevo y la red bloqueada por software.
- **No probado:** Firefox, macOS, Linux, Android, iOS, equipos antiguos, un USB físico, el doble clic a mano y la desconexión real del adaptador de red. **No garantizamos que funcione en cualquier equipo.**

Detalle en [PRUEBAS.md](PRUEBAS.md). Fuentes y licencias en [FUENTES_Y_LICENCIAS.md](FUENTES_Y_LICENCIAS.md).
