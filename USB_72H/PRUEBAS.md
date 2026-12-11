# Resultado de las pruebas · USB 72H v0.2 · 11/12/2026

## Método

1. Copia completa de `USB_72H` (2,48 GB) a otra ruta con espacios: `…\prueba\otra ruta\USB_72H_copia`.
2. Navegador sin interfaz con **perfil nuevo** (sin caché, sin historial) y caché desactivada por CDP.
3. **Red bloqueada por software:** DNS falso para todos los dominios (`--host-resolver-rules=MAP * ~NOTFOUND`) y proxy inexistente. No se desconectó el adaptador de red del equipo.
4. Registro de **todas** las peticiones con Chrome DevTools Protocol y, aparte, con el registro de red del navegador (`--log-net-log`).
5. Script: `herramientas/5_probar_offline.mjs`. Pruebas unitarias de cálculos: `herramientas/pruebas_unitarias/` (UTM, distancia, rumbo, salida y puesta de sol).

## Resultados

| Prueba | Edge 158.0.4370.61 | Chrome 158.0.8127.108 |
|---|---|---|
| Enlaces locales en 14 páginas (incluidas anclas `#`) | OK | OK |
| Sin enlaces ni recursos externos en el HTML | OK | OK |
| Las 14 páginas cargan sin errores de JavaScript | OK | OK |
| Panel con 6 botones | OK | OK |
| Teclado: Tab recorre «Saltar al contenido» y los botones; Intro abre el enlace | OK | OK |
| Panel «Mi zona» (Valencia): 52 provincias, salida del sol y 4 emisoras | OK | OK |
| Radio: Madrid muestra 11 emisoras, entre ellas Onda Madrid 101,3 | OK | OK |
| Búsqueda de lugar «gandia» | OK (14) | OK (14) |
| Búsqueda de calle sin tildes «blasco ibanez, gandia» | OK (8) | OK (8) |
| Búsqueda en Galicia «mayor, ourense» | OK (1) | OK (1) |
| Visor: pide elegir el archivo con un aviso claro | OK | OK |
| Mapa de España (2,42 GB) elegido con el selector dibuja teselas | OK | OK |
| Rótulos con fuentes locales (sin `fetch`) | OK | OK |
| «Ver» desde la búsqueda lleva el mapa a la calle (zoom 17) | OK | OK |
| Puntos útiles alrededor (zoom 12 o más) | OK (17) | OK (17) |
| Coordenadas UTM de la cruz en Gandia: zona 30S | OK | OK |
| Zoom 18,5 (más que el zoom 15 del archivo) dibuja calles | OK | OK |
| Marca y ruta guardadas, con distancia | OK | OK |
| Modo día/noche mantiene marcas y puntos | OK | OK |
| PDF se abre en el navegador | OK | OK |
| **Peticiones a internet desde el kit** | **0** de 100 | **0** de 101 |
| Sin errores de JavaScript | OK | OK |
| Netlog: URL externas distintas de servicios del navegador | 0 | 0 |

**Resultado: 37/37 en Edge y 37/37 en Chrome.** Salidas, JSON y capturas: carpeta `pruebas/` del repositorio.

**Nota sobre el registro de red.** El propio navegador intentó contactar con sus servicios (Edge: `edge.microsoft.com`, `bing.com`, `edge-consumer-static.azureedge.net`; Chrome: `clients2.google.com`, `accounts.google.com`). Son peticiones del navegador, no del kit. La prueba las bloqueó.

## Plan familiar desde archivo local

Prueba en Chrome para Windows con perfil temporal, red desactivada en el navegador y datos ficticios. Desde el botón «Imprimir mi plan y la lista pendiente» se obtuvieron estos resultados:

- El PDF de una página contenía los siete campos del plan y los siete artículos pendientes. Los seis artículos preparados quedaron fuera.
- En una segunda prueba se abrió la vista previa nativa y se pulsó «Cancelar». Volvió el panel y se vació el resumen de impresión.

En Chrome y Edge se rellenaron los siete campos con valores ficticios y se leyó el PDF de impresión general del panel. Incluía el 112 y ninguno de los siete valores. Con JavaScript desactivado se mostró el enlace a la ficha familiar en papel.

## Mochila con teclado

En Chrome y Edge sin conexión, a 320 píxeles de ancho, se activó «Solo pendientes» y se marcaron los trece artículos con la barra espaciadora. El foco pasó al siguiente artículo visible y, al terminar, al filtro. Al desactivarlo se pudo corregir una casilla. Tras recargar, la lista conservó los doce artículos preparados y el pendiente.

## Radio en pantalla y en el plan impreso

En Chrome sin red se recorrieron las 52 opciones de «Mi zona». Cada enlace abrió la ficha de radio con la provincia correcta y frecuencias en MHz. Con Madrid seleccionado, el PDF del plan incluyó las tres frecuencias que mostraba el panel y solo los artículos pendientes. Tras quitar la provincia, el siguiente PDF omitió las emisoras anteriores. La prueba comprueba la navegación y el contenido impreso. La recepción depende del lugar y se comprueba con un receptor.

Se cotejaron las 1.529 entradas del listado en texto con los datos del visor, comparando provincia, frecuencia, red y repetidor. Se abrió el archivo completo desde el panel y la guía de radio con Chrome y Edge sin red y con JavaScript desactivado.

## Localizar un punto por coordenadas

En Chrome y Edge sin red se introdujeron las coordenadas de Las Palmas con coma decimal antes de elegir el mapa. Al abrir el archivo se centró el punto indicado y se guardó una marca con la misma latitud y longitud. Se repitió la búsqueda en Madrid con punto decimal. Al intercambiar latitud y longitud, introducir letras o usar dos separadores, el visor mostró un aviso y mantuvo la vista anterior.

## Ruta en curso

En Chrome y Edge sin red se dibujó una ruta de dos puntos, se pasó a «+ Marca» y se nombró un punto de encuentro. Al continuar la ruta se conservaron los dos puntos y la distancia. Se canceló el diálogo del nombre, se añadió y quitó un tercer punto y se guardó la ruta. Al descartar otro borrador y recargar, la marca y la ruta guardadas seguían disponibles.

## Recuperación de datos del mapa

En perfiles temporales de Chrome y Edge sin red se probaron una lista con registros válidos y dañados, texto JSON truncado y el valor nulo. Con preferencias de vista y capas también nulas, el mapa de España abrió en los seis casos. Tras añadir otra marca y recargar, las marcas válidas siguieron disponibles. En cada caso se comparó la copia local del registro original con el texto anterior a la edición.

## Copia de marcas y rutas

En Chrome sin red se importó un GPX con una marca y dos tramos separados. Se descargaron las copias GPX y GeoJSON desde el visor y cada archivo se abrió en un perfil vacío. Al recargar se conservaron los nombres, las coordenadas y los tramos. Un GPX con una coordenada ausente dejó intacta la lista previa. Al simular un fallo de escritura en el navegador apareció el aviso para exportar antes de cerrar.

## Búsquedas offline del mapa

Chrome mostró localidades sin cargar el mapa y encontró calles en Gandia y Ourense al indicar el municipio. Al solicitar farmacias antes de abrir el mapa, el visor pidió situar la cruz. Con el mapa abierto aparecieron resultados ordenados por distancia. Se retrasó una carga para comprobar que una búsqueda anterior no reemplazaba otra más reciente. Al simular un archivo del índice ilegible apareció un aviso y la búsqueda se recuperó al repetirla con el archivo disponible.

En Chrome y Edge se repitió la importación de una misma copia, también después de recargar. Una marca presente en GPX y GeoJSON apareció una sola vez. Una copia ampliada añadió la ruta nueva y una marca con el mismo nombre en otra ubicación. Un archivo con una coordenada inválida conservó intactos los datos anteriores.

## Mapa en pantallas estrechas

En Chrome de escritorio sin red, con interacción táctil emulada, se abrió el archivo de España, se buscó Gandia y se guardó una marca en la cruz. Se comprobó que el mapa y las herramientas eran accesibles a 320 × 568, 360 × 740 y 740 × 360 píxeles. Al volver a abrir la página, «Ver» llevó al selector de archivo y, tras elegir el mapa, a la marca guardada.

## Consulta sin gráficos WebGL

En Chrome y Edge sin red se desactivó WebGL. Un archivo de mapa inválido permitió volver al selector. Al elegir el archivo válido de España, la aplicación identificó la limitación del visor y mostró las coordenadas de los resultados ya encontrados. Se buscó otra calle en Ourense y se llegó a las fichas imprimibles desde el aviso. La consulta se probó en una ventana de 360 píxeles de ancho.

## Vista del mapa en papel

En Chrome sin red se abrió el archivo de España, se giró el mapa 45° y se generó un PDF A4 con el estilo de impresión. Se comprobaron la orientación escrita y los píxeles de la cruz central y la escala en la imagen imprimible.

## Comprobaciones adicionales

- El mapa incluido superó `pmtiles verify`. La cabecera indica formato PMTiles v3, niveles de zoom 0 a 15 y 1.193.919 teselas direccionables. La lectura de calles y la comparación de copias se comprueban por separado.

- Índice nacional: se reconstruyó desde el PMTiles local. Las 99 celdas, el listado de localidades y el de provincias coincidieron con el contenido distribuido, normalizando los saltos de línea. Se contaron 95.993 lugares, 873.359 entradas de calle y 154.590 puntos útiles.
- Visor cartográfico: con las dependencias, fuentes e iconos conservados se regeneraron nueve archivos en una carpeta temporal. Su contenido coincidió con el del kit, normalizando los saltos de línea.

- Radio: se regeneraron el selector y el listado de texto usando los archivos oficiales conservados, con las descargas bloqueadas. El contenido de ambos coincidió con el distribuido (904 registros de RNE y 13 listados autonómicos).

- Reconstrucción del callejero en otra carpeta con los cinco extractos originales de Overpass. La fecha leída fue 11/12/2026. El proceso obtuvo 4.230 entradas y el contenido de los dos mapas SVG coincidió con el del kit.

- En Chrome sin conexión, con permiso de ubicación y coordenadas simuladas en Valencia, «Mi posición» centró el mapa en la ubicación de prueba. Los botones de ubicación, zoom y orientación mostraron su nombre en español.

- Los tres PDF de fichas tienen una página cada uno. El callejero de Gandia incluido tiene 22 páginas. Al imprimir, el estilo oscuro pasa a blanco y negro.
- `file://` y `fetch`: Edge y Chrome no dejan leer el `.pmtiles` sin elegirlo. Fuentes, iconos, estilos e índices no usan `fetch`: van en archivos `.js` cargados con `<script>`.
- Las 52 capitales de provincia del índice se revisaron a mano (nombre y coordenadas).

## Lo que no se ha probado

- **USB físico:** no se ha probado en un USB físico. La prueba se hizo en el disco del equipo, en otra ruta. La lectura del mapa desde un USB lento puede ser más lenta.
- **Desconexión real** del Wi-Fi o del cable: no se hizo; la red se bloqueó en el navegador.
- **Doble clic manual** con el navegador predeterminado.
- Botón «Mi posición» en un dispositivo con GPS.
- Firefox, Safari, macOS, Linux, Android, iOS y equipos antiguos físicos.
- Lectores de pantalla.
- Impresión real en papel (solo PDF).
