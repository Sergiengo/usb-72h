// Catálogo de paquetes de mapa. Tamaños en bytes (decimales). Límite total del USB: 12 GB.
// "incluido": está en el USB. "pendiente": no descargado; tamaño estimado con
// "pmtiles extract --dry-run" sobre el build de Protomaps del 11/12/2026.
window.KIT_PAQUETES = [
  {
    id: "gandia-safor", nombre: "Gandia, la Safor y alrededores (calles, detalle máximo z15)",
    estado: "incluido", archivo: "../mapas/gandia-safor/gandia-safor.pmtiles",
    bytes: 11739949, zoom: "0-15", bbox: "-0.42,38.82,-0.02,39.18",
    fuente: "Protomaps Basemap v4 (build 20261211) a partir de OpenStreetMap y Natural Earth",
    licencia: "Datos ODbL 1.0 (© colaboradores de OpenStreetMap); Natural Earth: dominio público",
    fecha: "2026-12-11"
  },
  {
    id: "europa", nombre: "Europa: mapa general (fronteras, ciudades, carreteras principales)",
    estado: "pendiente", bytes_estimados: { "z6": 11e6, "z7": 59e6, "z8": 198e6 }, propuesta: "z8",
    bbox: "-25,34,45,72", fuente: "Protomaps Basemap v4 / OpenStreetMap", licencia: "ODbL 1.0", fecha: "por descargar"
  },
  {
    id: "es-pt-fr-ad", nombre: "España, Portugal, Francia y Andorra: detalle medio",
    estado: "pendiente", bytes_estimados: { "z11": 579e6, "z12": 1.4e9, "z13": 2.9e9 }, propuesta: "z13",
    bbox: "-10,35.9,9.6,51.2", fuente: "Protomaps Basemap v4 / OpenStreetMap", licencia: "ODbL 1.0", fecha: "por descargar",
    nota: "El rectángulo incluye zonas de países vecinos. Canarias es un paquete aparte."
  },
  {
    id: "canarias", nombre: "Canarias: detalle medio",
    estado: "pendiente", bytes_estimados: { "z12": 5.8e6 }, propuesta: "z12",
    bbox: "-18.5,27.5,-13.3,29.5", fuente: "Protomaps Basemap v4 / OpenStreetMap", licencia: "ODbL 1.0", fecha: "por descargar"
  },
  {
    id: "comunitat-valenciana", nombre: "Comunitat Valenciana: calles (opcional)",
    estado: "pendiente", bytes_estimados: { "z14": 116e6 }, propuesta: "z14",
    bbox: "-1.6,37.8,0.7,40.8", fuente: "Protomaps Basemap v4 / OpenStreetMap", licencia: "ODbL 1.0", fecha: "por descargar"
  }
];
