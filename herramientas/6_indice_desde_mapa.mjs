// Crea los índices de búsqueda del USB leyendo el propio archivo del mapa (PMTiles de Protomaps).
// No descarga nada: usa las teselas de zoom 15 (calles, puntos útiles) y 12-15 (lugares).
//
// Uso: node 6_indice_desde_mapa.mjs CARPETA_NPM MAPA.pmtiles REGION.geojson RADIO_JS CARPETA_USB
//   CARPETA_NPM: carpeta con node_modules (pmtiles, @mapbox/vector-tile, pbf).
// Escribe:
//   kit/datos/lugares.js         lugares con nombre de España (ciudades, pueblos, aldeas, barrios)
//   kit/datos/provincias.js      provincias (nombres del Ministerio), comunidad y capital con coordenadas
//   mapas/espana/indice/cW_S.js  calles y puntos útiles de cada celda de 1°x1° (se cargan al usarlas)
// Datos (c) colaboradores de OpenStreetMap, ODbL 1.0, vía Protomaps Basemap.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const [npmDir, mapaPath, regionPath, radioPath, usb] = process.argv.slice(2);
const req = createRequire(path.resolve(npmDir, "package.json"));
const imp = (m) => import(pathToFileURL(req.resolve(m)).href);
const { PMTiles } = await imp("pmtiles");
const { VectorTile } = await imp("@mapbox/vector-tile");
const { PbfReader } = await imp("pbf");

// ---- Categorías de puntos útiles (kind de Protomaps -> categoría del kit)
const CATS = {
  farmacia: "Farmacia", hospital: "Hospital", salud: "Centro de salud o clínica",
  agua: "Agua potable (según OSM)", alimentacion: "Tienda de alimentación",
  bomberos: "Bomberos", policia: "Policía o Guardia Civil", ayuntamiento: "Ayuntamiento",
  gasolinera: "Gasolinera", refugio: "Refugio de montaña",
};
const KIND = {
  pharmacy: "farmacia", hospital: "hospital", clinic: "salud", doctors: "salud",
  drinking_water: "agua", supermarket: "alimentacion", convenience: "alimentacion", bakery: "alimentacion",
  butcher: "alimentacion", greengrocer: "alimentacion", general: "alimentacion", deli: "alimentacion",
  fire_station: "bomberos", police: "policia", townhall: "ayuntamiento", fuel: "gasolinera",
  alpine_hut: "refugio", wilderness_hut: "refugio",
};
const TIPOS = ["city", "town", "village", "hamlet", "suburb", "quarter", "neighbourhood"];
const NOMBRE_TIPO = ["ciudad", "localidad", "pueblo", "aldea", "barrio", "barrio", "barrio"];
// Provincia (nombre del Ministerio) -> texto que contiene el nombre de su capital
const CAPITAL = {
  "Coruña (A)": "coruna", "Lugo": "lugo", "Ourense": "ourense", "Pontevedra": "pontevedra",
  "Asturias": "oviedo", "Cantabria": "santander", "Bizkaia": "bilbao", "Gipuzkoa": "donostia",
  "Araba/Álava": "vitoria", "Navarra": "pamplona", "Rioja (La)": "logrono", "Huesca": "huesca",
  "Zaragoza": "zaragoza", "Teruel": "teruel", "Barcelona": "barcelona", "Girona": "girona",
  "Lleida": "lleida", "Tarragona": "tarragona", "León": "leon", "Zamora": "zamora",
  "Salamanca": "salamanca", "Ávila": "avila", "Segovia": "segovia", "Valladolid": "valladolid",
  "Palencia": "palencia", "Burgos": "burgos", "Soria": "soria", "Madrid": "madrid",
  "Guadalajara": "guadalajara", "Cuenca": "cuenca", "Toledo": "toledo", "Ciudad Real": "ciudad real",
  "Albacete": "albacete", "Cáceres": "caceres", "Badajoz": "badajoz",
  "Castellón/Castelló": "castello de la plana", "Valencia/València": "valencia",
  "Alicante/Alacant": "alacant", "Murcia": "murcia", "Huelva": "huelva", "Sevilla": "sevilla",
  "Cádiz": "cadiz", "Málaga": "malaga", "Córdoba": "cordoba", "Jaén": "jaen", "Granada": "granada",
  "Almería": "almeria", "Balears (Illes)": "palma", "Palmas (Las)": "las palmas de gran canaria",
  "Santa Cruz de Tenerife": "santa cruz de tenerife", "Ceuta": "ceuta", "Melilla": "melilla",
};

const norm = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/[^a-z0-9ñ ]/g, " ").replace(/\s+/g, " ").trim();
const r5 = (v) => Math.round(v * 1e5) / 1e5;
function dentro(x, y, anillo) {
  let d = false;
  for (let i = 0, j = anillo.length - 1; i < anillo.length; j = i++) {
    const [x1, y1] = anillo[j], [x2, y2] = anillo[i];
    if ((y1 > y) !== (y2 > y) && x < (x2 - x1) * (y - y1) / (y2 - y1) + x1) d = !d;
  }
  return d;
}
const anillos = JSON.parse(fs.readFileSync(regionPath, "utf8")).coordinates.map((p) => p[0]);
const enEspana = (lon, lat) => anillos.some((a) => dentro(lon, lat, a));

// ---- Lectura del PMTiles desde disco
const fd = fs.openSync(mapaPath, "r");
const fuente = {
  getKey: () => mapaPath,
  getBytes: async (o, l) => { const b = Buffer.alloc(l); fs.readSync(fd, b, 0, l, o); return { data: b.buffer.slice(b.byteOffset, b.byteOffset + l) }; },
};
const pm = new PMTiles(fuente);
const cab = await pm.getHeader();
const metadatos = await pm.getMetadata();
const fechaOSM = metadatos["planetiler:osm:osmosisreplicationtime"];
const fecha = typeof fechaOSM === "string" && /^\d{4}-\d{2}-\d{2}T/.test(fechaOSM)
  ? fechaOSM.slice(0, 10) : "fecha no indicada en el mapa";
const lon2x = (lon, n) => Math.floor((lon + 180) / 360 * n);
const lat2y = (lat, n) => Math.floor((1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * n);
function aLonLat(z, x, y, ext, px, py) {
  const n = 2 ** z, gx = x + px / ext, gy = y + py / ext;
  return [gx / n * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * gy / n))) * 180 / Math.PI];
}
// Recorre los rectángulos de cada polígono de la región (sin repetir teselas)
function* teselas(z) {
  const n = 2 ** z, vistas = new Set();
  for (const a of anillos) {
    const xs = a.map((p) => p[0]), ys = a.map((p) => p[1]);
    const x0 = lon2x(Math.min(...xs), n), x1 = lon2x(Math.max(...xs), n);
    const y0 = lat2y(Math.max(...ys), n), y1 = lat2y(Math.min(...ys), n);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
      const k = x * n + y;
      if (vistas.has(k)) continue;
      vistas.add(k);
      yield [x, y];
    }
  }
}

const lugares = new Map(); // clave norm+coord -> [nombre, tipo, lat, lon, pob]
const celdas = new Map();  // "cW_S" -> { calles: Map, puntos: [] }
const celda = (lon, lat) => {
  const id = `c${Math.floor(lon)}_${Math.floor(lat)}`;
  if (!celdas.has(id)) celdas.set(id, { calles: new Map(), puntos: [], vistosP: new Set() });
  return celdas.get(id);
};
const cuenta = {};

async function leer(z, soloLugares) {
  let hechas = 0, conDatos = 0;
  const t0 = Date.now();
  for (const [x, y] of teselas(z)) {
    hechas++;
    if (hechas % 50000 === 0) console.log(`  z${z}: ${hechas} teselas, ${conDatos} con datos, ${Math.round((Date.now() - t0) / 1000)} s`);
    const t = await pm.getZxy(z, x, y);
    if (!t || !t.data) continue;
    conDatos++;
    const vt = new VectorTile(new PbfReader(new Uint8Array(t.data)));
    const pl = vt.layers.places;
    for (let i = 0; pl && i < pl.length; i++) {
      const f = pl.feature(i), p = f.properties;
      const tipo = TIPOS.indexOf(p.kind_detail);
      if (tipo < 0 || !p.name) continue;
      const g = f.loadGeometry()[0][0];
      const [lon, lat] = aLonLat(z, x, y, f.extent, g.x, g.y);
      if (!enEspana(lon, lat)) continue;
      const nombre = p.name;
      const k = norm(nombre) + "|" + lat.toFixed(2) + "|" + lon.toFixed(2);
      if (!lugares.has(k)) lugares.set(k, [nombre, tipo, r5(lat), r5(lon), +p.population || 0]);
    }
    if (soloLugares) continue;
    const ro = vt.layers.roads;
    for (let i = 0; ro && i < ro.length; i++) {
      const f = ro.feature(i), p = f.properties;
      if (!p.name || p.kind === "rail" || p.kind === "ferry") continue;
      const linea = f.loadGeometry()[0];
      const m = linea[Math.floor(linea.length / 2)];
      const [lon, lat] = aLonLat(z, x, y, f.extent, m.x, m.y);
      if (!enEspana(lon, lat)) continue;
      const c = celda(lon, lat), k = norm(p.name) + "|" + lat.toFixed(2) + "|" + lon.toFixed(2);
      if (!c.calles.has(k)) c.calles.set(k, [p.name, r5(lat), r5(lon)]);
    }
    const po = vt.layers.pois;
    for (let i = 0; po && i < po.length; i++) {
      const f = po.feature(i), p = f.properties, cat = KIND[p.kind];
      if (!cat) continue;
      const g = f.loadGeometry()[0][0];
      const [lon, lat] = aLonLat(z, x, y, f.extent, g.x, g.y);
      if (!enEspana(lon, lat)) continue;
      const c = celda(lon, lat), k = cat + "|" + lat.toFixed(4) + "|" + lon.toFixed(4);
      if (c.vistosP.has(k)) continue;
      c.vistosP.add(k);
      c.puntos.push([p.name || CATS[cat], cat, r5(lat), r5(lon)]);
      cuenta[cat] = (cuenta[cat] || 0) + 1;
    }
  }
  console.log(`z${z}: ${hechas} teselas, ${conDatos} con datos, ${Math.round((Date.now() - t0) / 1000)} s`);
}

console.log("Mapa:", mapaPath, "zoom", cab.minZoom, "-", cab.maxZoom);
for (const z of [10, 12, 13, 14]) await leer(z, true);
await leer(15, false);
const L = [...lugares.values()];
console.log("lugares", L.length, "puntos", cuenta);

// ---- Núcleo de población más cercano (rejilla de 0,05°), para "Calle X — Pueblo"
const rej = new Map();
L.forEach((l, i) => {
  if (l[1] > 3) return; // solo ciudades, localidades, pueblos y aldeas (no barrios)
  const k = `${Math.floor(l[2] / 0.05)}|${Math.floor(l[3] / 0.05)}`;
  if (!rej.has(k)) rej.set(k, []);
  rej.get(k).push(i);
});
function cercano(lat, lon) {
  const ky = Math.floor(lat / 0.05), kx = Math.floor(lon / 0.05), cos = Math.cos(lat * Math.PI / 180);
  let mejor = -1, dmin = Infinity;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    for (const i of rej.get(`${ky + dy}|${kx + dx}`) || []) {
      const d = (L[i][2] - lat) ** 2 + ((L[i][3] - lon) * cos) ** 2;
      if (d < dmin) { dmin = d; mejor = i; }
    }
  }
  return mejor;
}

const dirIdx = path.join(usb, "mapas", "espana", "indice");
fs.mkdirSync(dirIdx, { recursive: true });
for (const f of fs.readdirSync(dirIdx)) fs.unlinkSync(path.join(dirIdx, f));
let totC = 0, totP = 0;
for (const [id, c] of celdas) {
  // Una entrada por calle y lugar cercano (la misma calle en el mismo pueblo aparece una vez)
  const vistas = new Set(), calles = [];
  for (const [nombre, lat, lon] of c.calles.values()) {
    const cerca = cercano(lat, lon), k = norm(nombre) + "|" + cerca;
    if (vistas.has(k)) continue;
    vistas.add(k);
    calles.push([nombre, lat, lon, cerca]);
  }
  const puntos = c.puntos.map((p) => [p[0], p[1], p[2], p[3], "", cercano(p[2], p[3])]);
  totC += calles.length; totP += puntos.length;
  fs.writeFileSync(path.join(dirIdx, `${id}.js`),
    `window.KIT_CELDA&&KIT_CELDA(${JSON.stringify(id)},${JSON.stringify({ calles, puntos })});\n`);
}
console.log("celdas", celdas.size, "calles", totC, "puntos", totP);

const datos = path.join(usb, "kit", "datos");
fs.mkdirSync(datos, { recursive: true });
fs.writeFileSync(path.join(datos, "lugares.js"),
  "// Lugares con nombre de España. Generado por herramientas/6_indice_desde_mapa.mjs. (c) OpenStreetMap, ODbL.\n" +
  "window.KIT_LUGARES=" + JSON.stringify({ fecha, tipos: NOMBRE_TIPO, cats: CATS,
    celdas: [...celdas.keys()].sort(), l: L }) + ";\n");

// ---- Provincias y capitales
const radio = JSON.parse(fs.readFileSync(radioPath, "utf8").replace(/^window\.KIT_RADIO=/, "").replace(/;\s*$/, ""));
const provs = new Map();
radio.rne_fm.forEach((e) => { if (!provs.has(e.prov)) provs.set(e.prov, e.ca); });
const lista = [];
for (const [p, ca] of provs) {
  const tok = CAPITAL[p];
  const cands = L.filter((l) => l[1] <= 1 && norm(l[0]).includes(tok));
  if (!cands.length) throw new Error(`Sin capital para ${p} (${tok})`);
  const cap = cands.reduce((a, b) => (b[4] > a[4] ? b : a));
  lista.push({ p, ca, cap: cap[0], lat: cap[2], lon: cap[3] });
  console.log(`  ${p.padEnd(26)} ${cap[0].padEnd(34)} ${cap[2]} ${cap[3]} pob ${cap[4]}`);
}
lista.sort((a, b) => norm(a.p).localeCompare(norm(b.p)));
fs.writeFileSync(path.join(datos, "provincias.js"),
  "// Provincias y capitales. Generado por herramientas/6_indice_desde_mapa.mjs. Coordenadas: OpenStreetMap.\n" +
  "window.KIT_PROVINCIAS=" + JSON.stringify(lista) + ";\n");
console.log("Hecho.");
