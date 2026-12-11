# Resultado de las pruebas · USB 72H v0.1 · 11/12/2026

## Método

1. Copia completa de `USB_72H` a otra ruta (con espacios): `…\prueba\otra ruta\USB_72H_copia`.
2. Navegador sin interfaz con **perfil nuevo** (sin caché, sin historial) y caché desactivada por CDP.
3. **Red bloqueada por software:** DNS falso para todos los dominios (`--host-resolver-rules=MAP * ~NOTFOUND`) y proxy inexistente. No se desconectó el adaptador de red del equipo.
4. Registro de **todas** las peticiones con Chrome DevTools Protocol y, aparte, con el registro de red del navegador (`--log-net-log`).
5. Script: `herramientas/5_probar_offline.mjs` (en el repositorio, no en el USB).

## Resultados

| Prueba | Edge 158.0.4370.61 | Chrome 158.0.8127.108 |
|---|---|---|
| Enlaces locales en 14 páginas (incluidas anclas `#`) | OK | OK |
| Sin enlaces ni recursos externos en el HTML | OK | OK |
| Las 14 páginas cargan sin errores de JavaScript | OK | OK |
| Portada con 4 botones (Primeras acciones, Guías, Mapas, Radio) | OK | OK |
| Teclado: Tab recorre «Saltar al contenido» y los 4 botones; Intro abre el enlace | OK | OK |
| Búsqueda «farmacia» en Gandia | OK (26) | OK (26) |
| Búsqueda sin tildes «blasco ibanez» | OK (18) | OK (18) |
| Búsqueda por categoría (fuentes potables) | OK (146) | OK (146) |
| Visor: aviso y pasos si no puede abrir el mapa solo | OK | OK |
| Visor MapLibre + PMTiles elegido con el selector de archivo dibuja teselas | OK (1031 elementos) | OK (1024 elementos) |
| Rótulos con fuentes locales (sin `fetch`) | OK (63) | OK (61) |
| «Ver en el mapa» desde la búsqueda centra el mapa | OK | OK |
| PDF se abre en el navegador | OK | OK |
| **Peticiones a internet desde el kit** | **0** de 56 | **0** de 57 |
| Netlog: URL externas distintas de servicios del navegador | 0 | 0 |

**Resultado: 30/30 en Edge y 30/30 en Chrome.** Salidas completas, JSON y capturas: carpeta `pruebas/` del repositorio.

**Nota sobre el registro de red.** El propio navegador intentó contactar con sus servicios (Edge: `edge.microsoft.com`, `bing.com`; Chrome: `clients2.google.com`, `accounts.google.com`, `update.googleapis.com`). Son peticiones del navegador (hora de red, cuentas, actualizaciones), no del kit. La prueba las bloqueó. Con internet disponible, el navegador puede hacerlas igualmente; el kit no las necesita.

## Comprobaciones adicionales

- PDF: `ficha-1` 1 página, `ficha-2` 1 página, `ficha-3` 1 página, `callejero` 23 páginas. Generados con Edge sin interfaz y red bloqueada.
- `file://` y `fetch`: en Edge y Chrome el intento automático de abrir el `.pmtiles` con `fetch` falla, como se esperaba. El kit muestra el selector de archivo. Fuentes, iconos, estilo e índice no usan `fetch`: van en archivos `.js` cargados con `<script>`.

## Lo que no se ha probado

- **USB físico:** no se ha probado en un USB físico. La prueba se hizo en el disco del equipo, en otra ruta.
- **Desconexión real** del Wi-Fi o del cable: no se hizo; la red se bloqueó en el navegador.
- **Doble clic manual** con el navegador predeterminado: no se hizo. La prueba abre las mismas URL `file://` que abre el doble clic.
- Firefox, Safari, macOS, Linux, Android, iOS y equipos antiguos o sin WebGL.
- Lectores de pantalla.
- Impresión real en papel (solo PDF).
