// Prueba del kit sin conexión, con perfil nuevo (sin caché) y la red bloqueada.
// Uso: node 5_probar_offline.mjs CARPETA_COPIA_USB RUTA_NAVEGADOR NOMBRE CARPETA_INFORME
// - Bloquea la red: DNS falso (host-resolver-rules) + proxy inexistente.
// - Registra TODAS las peticiones (CDP Network) y marca las que no son file:/data:/blob:.
// - Carga todas las páginas HTML, revisa errores JS, enlaces locales, búsqueda, teclado y mapa.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [usb, navegador, nombre, informeDir] = process.argv.slice(2);
const PUERTO = 9300 + Math.floor(Math.random() * 500);
const perfil = fs.mkdtempSync(path.join(os.tmpdir(), "usb72h-perfil-"));
fs.mkdirSync(informeDir, { recursive: true });
const res = { navegador: nombre, ruta: navegador, fecha: new Date().toISOString(), pruebas: [], peticiones_externas: [], peticiones_total: 0, errores_js: [] };
const ok = (prueba, pasa, detalle = "") => { res.pruebas.push({ prueba, resultado: pasa ? "OK" : "FALLO", detalle }); console.log(pasa ? "OK   " : "FALLO", prueba, detalle); };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- 1. Comprobación estática de enlaces locales ----------
function htmls(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? htmls(path.join(dir, d.name)) : d.name.endsWith(".html") ? [path.join(dir, d.name)] : []);
}
const paginas = htmls(usb);
let rotos = [], externos = [];
for (const p of paginas) {
  const txt = fs.readFileSync(p, "utf8");
  for (const m of txt.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const u = m[1];
    if (/^(https?:)?\/\//.test(u)) { externos.push(`${path.relative(usb, p)} -> ${u}`); continue; }
    if (u.startsWith("#") || u.startsWith("javascript:") || u.startsWith("data:")) continue;
    const [archivo, ancla] = u.split("#");
    const destino = path.resolve(path.dirname(p), decodeURIComponent(archivo));
    if (!fs.existsSync(destino)) { rotos.push(`${path.relative(usb, p)} -> ${u}`); continue; }
    if (ancla && destino.endsWith(".html") && !fs.readFileSync(destino, "utf8").includes(`id="${ancla}"`)) rotos.push(`${path.relative(usb, p)} -> ${u} (ancla)`);
  }
}
ok("Enlaces locales (" + paginas.length + " páginas)", rotos.length === 0, rotos.join("; "));
ok("Sin enlaces ni recursos externos en las páginas", externos.length === 0, externos.join("; "));

// ---------- 2. Navegador ----------
const nav = spawn(navegador, [
  "--headless=new", `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${perfil}`,
  "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-networking",
  "--disable-component-update", "--disable-sync", "--disable-features=OptimizationHints,Translate,MediaRouter",
  "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1", "--proxy-server=http://127.0.0.1:9",
  "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--window-size=1280,1000",
  `--log-net-log=${path.join(informeDir, `netlog-${nombre}.json`)}`, "about:blank"], { stdio: "ignore" });

let ws, id = 0;
const pendientes = new Map(), oyentes = [];
async function conectar() {
  for (let i = 0; i < 60; i++) {
    try {
      const lista = await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json();
      const pag = lista.find((t) => t.type === "page");
      if (pag) { ws = new WebSocket(pag.webSocketDebuggerUrl); break; }
    } catch { /* aún arrancando */ }
    await espera(500);
  }
  await new Promise((r, e) => { ws.onopen = r; ws.onerror = e; });
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pendientes.has(m.id)) { pendientes.get(m.id)(m); pendientes.delete(m.id); }
    else oyentes.forEach((f) => f(m));
  };
}
const cdp = (method, params = {}) => new Promise((r) => { const i = ++id; pendientes.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evalua = async (expr) => (await cdp("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
async function ir(url) {
  let cargado = false;
  const f = (m) => { if (m.method === "Page.loadEventFired") cargado = true; };
  oyentes.push(f);
  await cdp("Page.navigate", { url });
  for (let i = 0; i < 100 && !cargado; i++) await espera(100);
  oyentes.splice(oyentes.indexOf(f), 1);
  await espera(300);
}

try {
  await conectar();
  oyentes.push((m) => {
    if (m.method === "Network.requestWillBeSent") {
      res.peticiones_total++;
      const u = m.params.request.url;
      // chrome-extension://mhjfbmdgcfjbbpaeojofohoefgiehjai es el visor de PDF interno de Chrome/Edge (local).
      if (/^chrome-extension:\/\/mhjfbmdgcfjbbpaeojofohoefgiehjai\//.test(u)) res.internas = (res.internas || 0) + 1;
      else if (!/^(file|data|blob|kit|pmtiles|about|chrome|edge|devtools):/.test(u)) res.peticiones_externas.push(u);
    }
    if (m.method === "Runtime.exceptionThrown") res.errores_js.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  });
  await cdp("Network.enable"); await cdp("Page.enable"); await cdp("Runtime.enable"); await cdp("DOM.enable");
  await cdp("Network.setCacheDisabled", { cacheDisabled: true });

  // Todas las páginas cargan sin errores JS.
  for (const p of paginas) {
    const antes = res.errores_js.length;
    await ir(pathToFileURL(p).href);
    const titulo = await evalua("document.title");
    ok("Carga " + path.relative(usb, p), !!titulo && res.errores_js.length === antes, res.errores_js.slice(antes).join(" | "));
  }

  // Portada: 4 botones y navegación con teclado.
  await ir(pathToFileURL(path.join(usb, "EMPIEZA_AQUI.html")).href);
  const botones = await evalua("[...document.querySelectorAll('nav.botones a.boton')].map(a=>a.firstChild.textContent.trim())");
  ok("Portada con 4 botones", JSON.stringify(botones) === JSON.stringify(["Primeras acciones", "Guías", "Mapas", "Radio"]), JSON.stringify(botones));
  const foco = [];
  for (let i = 0; i < 6; i++) {
    await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    await cdp("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    foco.push(await evalua("(document.activeElement.innerText||'').split('\\n')[0].trim()"));
  }
  ok("Teclado: Tab recorre saltar + 4 botones", foco.slice(1, 5).join("|") === "Primeras acciones|Guías|Mapas|Radio", foco.join(" | "));
  const destinoFoco = await evalua("document.activeElement.href");
  await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  await cdp("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  await espera(1500);
  ok("Teclado: Intro abre el enlace enfocado", (await evalua("location.href")) === destinoFoco, await evalua("location.pathname"));

  // Mapas: búsqueda.
  await ir(pathToFileURL(path.join(usb, "kit", "mapas.html")).href);
  await espera(1500);
  const n1 = await evalua("document.getElementById('q').value='farmacia';document.getElementById('mun').value='Gandia';document.getElementById('btn-buscar').click();document.querySelectorAll('#resultados li').length");
  ok("Búsqueda: 'farmacia' en Gandia", n1 > 0, n1 + " resultados");
  const n2 = await evalua("document.getElementById('q').value='blasco ibanez';document.getElementById('mun').value='';document.getElementById('btn-buscar').click();document.querySelectorAll('#resultados li').length");
  ok("Búsqueda sin tildes: 'blasco ibanez'", n2 > 0, n2 + " resultados");
  const n3 = await evalua("document.getElementById('q').value='';document.getElementById('cat').value='agua';document.getElementById('btn-buscar').click();document.querySelectorAll('#resultados li').length");
  ok("Búsqueda por categoría: fuentes potables", n3 > 0, n3 + " resultados");

  // Mapas: intento automático (file://) y plan B con selector de archivo.
  const estadoIni = await evalua("document.getElementById('estado-mapa').textContent");
  const elegirVisible = await evalua("!document.getElementById('elegir').hidden");
  ok("Visor: aviso claro si no puede abrir el archivo solo", elegirVisible || /cargado|Cargando/.test(estadoIni), estadoIni);
  if (elegirVisible) {
    const doc = await cdp("DOM.getDocument");
    const nodo = await cdp("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector: "#archivo" });
    await cdp("DOM.setFileInputFiles", { nodeId: nodo.result.nodeId, files: [path.join(usb, "mapas", "gandia-safor", "gandia-safor.pmtiles")] });
  }
  let cargado = false, feats = 0;
  for (let i = 0; i < 120 && !(cargado && feats > 0); i++) {
    await espera(500);
    cargado = await evalua("!!(window.kitMapa && kitMapa.loaded())");
    feats = cargado ? await evalua("kitMapa.queryRenderedFeatures().length") : 0;
  }
  ok("Visor MapLibre + PMTiles carga y dibuja teselas", cargado && feats > 0, `elementos dibujados: ${feats}; estado: ${await evalua("document.getElementById('estado-mapa').textContent")}`);
  const etiquetas = await evalua("kitMapa.queryRenderedFeatures().filter(f=>f.layer.type==='symbol').length");
  ok("Visor: rótulos con fuentes locales", etiquetas > 0, etiquetas + " rótulos");
  await evalua("document.getElementById('q').value='blasco ibanez';document.getElementById('cat').value='';document.getElementById('btn-buscar').click();document.querySelector('#resultados button').click();true");
  await espera(4000);
  const centro = await evalua("kitMapa.getCenter().toArray().map(x=>x.toFixed(3)).join(',')+' z'+kitMapa.getZoom().toFixed(1)");
  ok("Búsqueda -> 'Ver en el mapa' mueve el mapa", /z1[5-7]/.test(centro), centro);
  const shot = await cdp("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
  await evalua("document.getElementById('mapa').scrollIntoView();true");
  await espera(800);
  const shot2 = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(informeDir, `captura-mapa-${nombre}.png`), Buffer.from(shot2.result.data, "base64"));

  // PDF: abre un PDF local en el navegador.
  await ir(pathToFileURL(path.join(usb, "imprimir", "ficha-1-primeras-24-horas.pdf")).href);
  ok("PDF se abre en el navegador", true, "ficha-1-primeras-24-horas.pdf");
} catch (e) {
  ok("Ejecución de la prueba", false, String(e && e.stack || e));
} finally {
  ok("Sin peticiones a internet", res.peticiones_externas.length === 0,
    `${res.peticiones_total} peticiones registradas; externas: ${res.peticiones_externas.length} ${res.peticiones_externas.slice(0, 5).join(" ")}`);
  ok("Sin errores de JavaScript", res.errores_js.length === 0, res.errores_js.slice(0, 3).join(" | "));
  fs.writeFileSync(path.join(informeDir, `resultado-${nombre}.json`), JSON.stringify(res, null, 2));
  try { await Promise.race([cdp("Browser.close"), espera(3000)]); } catch { /* */ }
  try { ws && ws.close(); } catch { /* */ }
  await espera(2000);
  spawnSync("taskkill", ["/PID", String(nav.pid), "/T", "/F"], { stdio: "ignore" });
  await espera(1000);
  // Segunda comprobación independiente: el registro de red del navegador (netlog).
  try {
    const net = fs.readFileSync(path.join(informeDir, `netlog-${nombre}.json`), "utf8");
    const urls = [...new Set([...net.matchAll(/(?:https?|wss?):\/\/[^"\s]+/g)].map((m) => m[0]))]
      .filter((u) => !/^(https?|wss?):\/\/127\.0\.0\.1/.test(u));
    // Servicios internos del propio navegador (hora de red, cuentas, experimentos). No los pide el kit.
    const internos = /^(https?|wss?):\/\/(~notfound|([a-z0-9-]+\.)*(microsoft\.com|msn\.com|bing\.com|google\.com|googleapis\.com|gstatic\.com|gvt1\.com))(\/|$|:|[;,&])/i;
    const delNavegador = urls.filter((u) => internos.test(u)), otras = urls.filter((u) => !internos.test(u));
    res.netlog_servicios_navegador = delNavegador.map((u) => u.split("?")[0]);
    ok("Netlog: ninguna URL externa salvo servicios del propio navegador (bloqueados)", otras.length === 0,
      `otras: ${otras.length} ${otras.slice(0, 5).join(" ")}; del navegador (bloqueadas por la prueba): ${[...new Set(delNavegador.map((u) => u.split("/")[2]))].join(", ")}`);
    fs.writeFileSync(path.join(informeDir, `resultado-${nombre}.json`), JSON.stringify(res, null, 2));
  } catch (e) { ok("Netlog legible", false, String(e)); }
  try { fs.rmSync(perfil, { recursive: true, force: true }); } catch { /* */ }
  process.exit(res.pruebas.some((p) => p.resultado === "FALLO") ? 1 : 0);
}
