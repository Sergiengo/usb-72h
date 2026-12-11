// Copia MapLibre, PMTiles, estilo, fuentes e iconos al USB.
// Todo queda incrustado en archivos .js para que funcione con file:// (sin fetch).
// Uso: node 2_preparar_visor.mjs CARPETA_NPM CARPETA_FUENTES CARPETA_SPRITES CARPETA_USB
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const [npmDir, fontsDir, spritesDir, usbDir] = process.argv.slice(2);
const req = createRequire(path.resolve(npmDir, "package.json"));
const basemaps = req("@protomaps/basemaps");
const lib = path.join(usbDir, "kit", "lib");
const lic = path.join(lib, "licencias");
fs.mkdirSync(lic, { recursive: true });

const nm = (p) => path.join(npmDir, "node_modules", p);
fs.copyFileSync(nm("maplibre-gl/dist/maplibre-gl.js"), path.join(lib, "maplibre-gl.js"));
fs.copyFileSync(nm("maplibre-gl/dist/maplibre-gl.css"), path.join(lib, "maplibre-gl.css"));
fs.copyFileSync(nm("pmtiles/dist/pmtiles.js"), path.join(lib, "pmtiles.js"));
fs.copyFileSync(nm("maplibre-gl/LICENSE.txt"), path.join(lic, "maplibre-gl_BSD-3.txt"));
fs.copyFileSync(path.join(npmDir, "LICENSE_pmtiles"), path.join(lic, "pmtiles_BSD-3.txt"));
fs.copyFileSync(path.join(npmDir, "LICENSE_basemaps"), path.join(lic, "protomaps-basemaps_BSD-3.txt"));
fs.copyFileSync(path.join(fontsDir, "OFL.txt"), path.join(lic, "noto-sans_OFL-1.1.txt"));
fs.copyFileSync(path.join(spritesDir, "LICENSE_tangrams_icons.md"), path.join(lic, "iconos-tangrams_MIT.md"));

// Estilo: capas de Protomaps "light" (día) y "dark" (noche) con nombres en español.
const capas = {};
for (const f of ["light", "dark"]) capas[f] = basemaps.layers("protomaps", basemaps.namedFlavor(f), { lang: "es" });

// Fuentes incrustadas en base64.
const fuentes = {};
for (const f of fs.readdirSync(fontsDir)) {
  const m = f.match(/^(.+)_(\d+-\d+)\.pbf$/);
  if (!m) continue;
  const stack = m[1].replace(/_/g, " ");
  fuentes[`${stack}/${m[2]}`] = fs.readFileSync(path.join(fontsDir, f)).toString("base64");
}

// Iconos (sprite) incrustados.
const sprite = {};
for (const s of ["light", "light@2x", "dark", "dark@2x"]) {
  sprite[s] = {
    json: JSON.parse(fs.readFileSync(path.join(spritesDir, `v4_${s}.json`), "utf8")),
    png: fs.readFileSync(path.join(spritesDir, `v4_${s}.png`)).toString("base64"),
  };
}

const salida = `// Generado por herramientas/2_preparar_visor.mjs. No editar a mano.
// Estilo: @protomaps/basemaps ${req("@protomaps/basemaps/package.json").version} (BSD-3-Clause).
// Fuentes: Noto Sans (SIL OFL 1.1). Iconos: derivados de tangrams/icons (MIT).
window.KIT_MAPA = {
  capas: ${JSON.stringify(capas)},
  fuentes: ${JSON.stringify(fuentes)},
  sprite: ${JSON.stringify(sprite)}
};
`;
fs.writeFileSync(path.join(lib, "recursos-mapa.js"), salida);
console.log("capas", capas.light.length, capas.dark.length, "fuentes", Object.keys(fuentes).length, "bytes", salida.length);
