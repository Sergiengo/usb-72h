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
    if (u.startsWith("javascript:") || u.startsWith("data:")) continue;
    const [archivo, ancla] = u.split("#");
    const destino = archivo ? path.resolve(path.dirname(p), decodeURIComponent(archivo)) : p;
    if (!fs.existsSync(destino)) { rotos.push(`${path.relative(usb, p)} -> ${u}`); continue; }
    if (ancla && destino.endsWith(".html") && !fs.readFileSync(destino, "utf8").includes(`id="${ancla}"`)) rotos.push(`${path.relative(usb, p)} -> ${u} (ancla)`);
  }
}
ok("Enlaces locales (" + paginas.length + " páginas)", rotos.length === 0, rotos.join("; "));
ok("Sin enlaces ni recursos externos en las páginas", externos.length === 0, externos.join("; "));

const fichasPdf = [
  "imprimir/ficha-1-primeras-24-horas.pdf",
  "imprimir/ficha-2-mapa-local.pdf",
  "imprimir/ficha-3-plan-familiar-radio.pdf",
  "mapas/gandia-safor/callejero.pdf"
];
for (const ficha of fichasPdf) {
  const archivo = path.join(usb, ficha);
  const datos = fs.existsSync(archivo) ? fs.readFileSync(archivo) : Buffer.alloc(0);
  const fin = /startxref\s+(\d+)\s+%%EOF\s*$/.exec(datos.subarray(-1024).toString("latin1"));
  const inicioIndice = fin ? Number(fin[1]) : -1;
  const indice = datos.subarray(inicioIndice, inicioIndice + 40).toString("latin1");
  ok("Cabecera e índice final del PDF: " + ficha,
    datos.subarray(0, 5).toString() === "%PDF-" && /^(xref\b|\d+\s+\d+\s+obj\b)/.test(indice));
}

// ---------- 2. Navegador ----------
const nav = spawn(navegador, [
  "--headless=new", `--remote-debugging-port=${PUERTO}`, `--user-data-dir=${perfil}`,
  "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-networking",
  "--disable-component-update", "--disable-sync", "--disable-features=OptimizationHints,Translate,MediaRouter",
  "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1", "--proxy-server=http://127.0.0.1:9",
  "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--window-size=1280,1000",
  `--log-net-log=${path.join(informeDir, `netlog-${nombre}.json`)}`, "about:blank"], { stdio: "ignore" });

let ws, id = 0;
let errorArranque;
nav.on("error", (error) => { errorArranque = error; });
const pendientes = new Map(), oyentes = [];
async function conectar() {
  for (let i = 0; i < 60; i++) {
    if (errorArranque) throw new Error("No se pudo iniciar el navegador: " + errorArranque.message);
    if (nav.exitCode !== null || nav.signalCode !== null) throw new Error("El navegador se cerró antes de conectar.");
    try {
      const lista = await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json();
      const pag = lista.find((t) => t.type === "page");
      if (pag) { ws = new WebSocket(pag.webSocketDebuggerUrl); break; }
    } catch { /* aún arrancando */ }
    await espera(500);
  }
  if (!ws) throw new Error("El navegador no ofreció una pestaña de prueba en el tiempo de espera.");
  await new Promise((r, e) => { ws.onopen = r; ws.onerror = e; });
  ws.onclose = () => {
    for (const pendiente of pendientes.values()) pendiente.reject(new Error("Se cerró la conexión con el navegador."));
    pendientes.clear();
  };
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pendientes.has(m.id)) { pendientes.get(m.id).resolve(m); pendientes.delete(m.id); }
    else oyentes.forEach((f) => f(m));
  };
}
const cdp = (method, params = {}) => new Promise((resolve, reject) => {
  if (ws?.readyState !== WebSocket.OPEN) throw new Error("No hay conexión con el navegador.");
  const i = ++id;
  pendientes.set(i, { resolve, reject });
  ws.send(JSON.stringify({ id: i, method, params }));
});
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
  const seccionesGuias = [];
  for (const p of paginas) {
    const antes = res.errores_js.length;
    await ir(pathToFileURL(p).href);
    const titulo = await evalua("document.title");
    if (path.basename(path.dirname(p)) === "guias") {
      seccionesGuias.push(...await evalua("Array.from(document.querySelectorAll('section.ficha[id]'), s => location.href + '#' + s.id)"));
    }
    ok("Carga " + path.relative(usb, p), !!titulo && res.errores_js.length === antes, res.errores_js.slice(antes).join(" | "));
  }

  // Panel: 6 botones, teclado y «Mi zona».
  await ir(pathToFileURL(path.join(usb, "EMPIEZA_AQUI.html")).href);
  const esperados = ["Primeras acciones", "Guías", "Mapa táctico", "Radio", "Fichas A4", "Mi plan"];
  const botones = await evalua("[...document.querySelectorAll('nav.botones a.boton')].map(a=>a.firstChild.textContent.trim())");
  ok("Panel con 6 botones", JSON.stringify(botones) === JSON.stringify(esperados), JSON.stringify(botones));
  const foco = [];
  const orden = ["Saltar al contenido", ...esperados];
  const tabular = async () => {
    await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
    await cdp("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
  };
  const intro = async () => {
    await cdp("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
    await cdp("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 });
  };
  for (let i = 0; i < orden.length; i++) {
    await tabular();
    foco.push(await evalua("(document.activeElement.innerText||'').split('\\n')[0].trim()"));
  }
  ok("Teclado: Tab recorre el salto al contenido y los seis botones", foco.join("|").toLowerCase() === orden.join("|").toLowerCase(), foco.join(" | "));
  await intro();
  await tabular();
  ok("Teclado: desde Mi plan se llega al primer punto de encuentro", await evalua("location.hash === '#plan' && document.activeElement.id === 'p-punto1'"));
  await evalua("document.querySelector('nav.botones a.boton').focus();true");
  const destinoFoco = await evalua("document.activeElement.href");
  await intro();
  await espera(1500);
  ok("Teclado: Intro abre el enlace enfocado", (await evalua("location.href")) === destinoFoco, await evalua("location.pathname"));
  await ir(pathToFileURL(path.join(usb, "EMPIEZA_AQUI.html")).href);
  const zona = await evalua(`(()=>{const s=document.getElementById('provincia');const i=[...s.options].findIndex(o=>o.text.startsWith('Valencia'));s.selectedIndex=i;s.dispatchEvent(new Event('change'));
    return {n:s.options.length-1, sol:document.getElementById('z-sale').textContent, radio:document.querySelectorAll('#z-radio li').length, txt:document.getElementById('z-radio').innerText}})()`);
  ok("Panel: Mi zona (Valencia) con sol y radio", zona.n === 52 && /^\d\d:\d\d$/.test(zona.sol) && zona.radio > 0, JSON.stringify(zona));

  const ayuda = await evalua(`(() => {
    const form = document.getElementById('consulta-kit');
    const pregunta = document.getElementById('pregunta-kit');
    const destino = () => document.querySelector('#respuesta-kit a')?.getAttribute('href');
    document.querySelector('#ejemplos-kit button').click();
    const ejemplo = destino();
    pregunta.value = '¿Qué emisora puedo escuchar en Madrid?';
    form.requestSubmit();
    const emisora = destino();
    pregunta.value = 'xyzxyz';
    form.requestSubmit();
    return [ejemplo, emisora, destino()];
  })()`);
  ok("Asistente local: ejemplo, provincia y consulta desconocida", JSON.stringify(ayuda) ===
    JSON.stringify(["kit/guias/urbana.html#apagon", "kit/radio.html#p=Madrid", "kit/guias.html"]));

  const enlacesAsistente = await evalua(`(() => {
    document.getElementById("pregunta-kit").value = "Busca en las guías linternas";
    document.getElementById("consulta-kit").requestSubmit();
    return Array.from(document.querySelectorAll("#respuesta-kit li a"), a => a.href).sort();
  })()`);
  const indiceGuias = await evalua("KIT_INDICE_GUIAS.map(f => new URL(f[1], location.href).href).sort()");
  await ir(pathToFileURL(path.join(usb, "kit", "guias.html")).href);
  const listadoGuias = await evalua("Array.from(document.querySelectorAll('.indice-fichas a'), a => a.href).sort()");
  const secciones = JSON.stringify(seccionesGuias.sort());
  ok("Guías: el índice de palabras y el listado enlazan todas las secciones reales",
    seccionesGuias.length > 0 && JSON.stringify(indiceGuias) === secciones && JSON.stringify(listadoGuias) === secciones,
    seccionesGuias.length + " secciones");
  const enlacesGuias = await evalua(`(() => {
    const filtro = document.getElementById("filtro");
    filtro.value = "linternas";
    filtro.dispatchEvent(new Event("input"));
    return Array.from(document.querySelectorAll(".indice-fichas li:not([hidden]) a"), a => a.href).sort();
  })()`);
  ok("Guías: buscar linternas desde el asistente y desde el filtro encuentra las mismas fichas",
    enlacesAsistente.some(url => url.endsWith("/urbana.html#apagon")) &&
    JSON.stringify(enlacesAsistente) === JSON.stringify(enlacesGuias));

  // Radio por provincia
  await ir(pathToFileURL(path.join(usb, "kit", "radio.html")).href + "#p=Madrid");
  await espera(500);
  const radio = await evalua("({filas:document.querySelectorAll('#r-salida tbody tr').length, onda:document.getElementById('r-salida').innerText.includes('101,3')})");
  ok("Radio: Madrid muestra emisoras (Onda Madrid 101,3)", radio.filas > 3 && radio.onda, JSON.stringify(radio));

  // Mapa táctico: búsqueda sin mapa.
  await ir(pathToFileURL(path.join(usb, "kit", "mapas.html")).href);
  await espera(1500);
  const buscar = async (q) => { await evalua(`document.getElementById('q').value=${JSON.stringify(q)};document.getElementById('btn-buscar').click();true`);
    for (let i = 0; i < 40; i++) { await espera(250); const n = await evalua("document.querySelectorAll('#resultados li').length"); if (n) return n; } return 0; };
  await evalua("document.getElementById('cat').value='farmacia';document.getElementById('btn-cerca').click();true");
  const sinCentro = await evalua("document.querySelector('#c-dec').textContent === '—' && document.querySelector('#estado-busqueda').textContent.includes('Abre el mapa') && !document.querySelector('#resultados li')");
  ok("Sin mapa no se presentan coordenadas ni recursos cercanos de otra ciudad", sinCentro);
  const n1 = await buscar("gandia");
  ok("Búsqueda de lugar: 'gandia'", n1 > 0, n1 + " resultados");
  const n2 = await buscar("blasco ibanez, gandia");
  ok("Búsqueda de calle sin tildes: 'blasco ibanez, gandia'", n2 > 0, n2 + " resultados");
  const n3 = await buscar("mayor, ourense");
  ok("Búsqueda en Galicia: 'mayor, ourense'", n3 > 0, n3 + " resultados");

  // Mapa táctico: abrir el archivo con el selector.
  const estadoIni = await evalua("document.getElementById('estado-mapa').textContent");
  ok("Visor: pide elegir el archivo con un aviso claro", /elige el archivo|abre el mapa/i.test(estadoIni) && await evalua("!!document.getElementById('archivo')"), estadoIni);
  const doc = await cdp("DOM.getDocument");
  const nodo = await cdp("DOM.querySelector", { nodeId: doc.result.root.nodeId, selector: "#archivo" });
  const seleccionarMapa = (archivo) => cdp("DOM.setFileInputFiles", { nodeId: nodo.result.nodeId, files: [archivo] });
  const mapaEspana = path.resolve(usb, "mapas", "espana", "espana.pmtiles");
  await seleccionarMapa(mapaEspana);
  const dibuja = async () => {
    let c = false, f = 0;
    for (let i = 0; i < 120 && !(c && f > 0); i++) { await espera(500); c = await evalua("!!(window.kitMapa && kitMapa.loaded())"); f = c ? await evalua("kitMapa.queryRenderedFeatures().length") : 0; }
    return f;
  };
  let feats = await dibuja();
  ok("Visor: mapa de España carga y dibuja teselas", feats > 0, `elementos dibujados: ${feats}`);
  const etiquetas = await evalua("kitMapa.queryRenderedFeatures().filter(f=>f.layer.type==='symbol').length");
  ok("Visor: rótulos con fuentes locales", etiquetas > 0, etiquetas + " rótulos");
  // El lector de PMTiles obtiene el tipo de tesela del byte 99 de la cabecera v3.
  const cabecera = Buffer.alloc(16384);
  const descriptor = fs.openSync(mapaEspana, "r");
  try { fs.readSync(descriptor, cabecera); } finally { fs.closeSync(descriptor); }
  cabecera[99] = 2; // PNG
  const incompatible = path.join(perfil, "prueba-raster.pmtiles");
  fs.writeFileSync(incompatible, cabecera);
  await seleccionarMapa(incompatible);
  const estadoMapa = () => evalua("document.getElementById('estado-mapa').textContent");
  for (let i = 0; i < 50 && !/MVT/.test(await estadoMapa()); i++) await espera(100);
  const conservaMapa = await evalua("kitMapa.loaded() && kitMapa.getStyle().sources.protomaps.url.endsWith('espana.pmtiles') && kitMapa.queryRenderedFeatures().length > 0");
  ok("Visor: avisa del formato incompatible y conserva el mapa abierto", /MVT/.test(await estadoMapa()) && conservaMapa);
  await seleccionarMapa(mapaEspana);
  for (let i = 0; i < 100 && !/Mapa listo/.test(await estadoMapa()); i++) await espera(100);
  ok("Visor: permite volver a abrir el mapa tras el aviso", /Mapa listo/.test(await estadoMapa()) && await dibuja() > 0);
  await buscar("blasco ibanez, gandia");
  await evalua("document.querySelector('#resultados button').click();true");
  await espera(5000);
  const centro = await evalua("kitMapa.getCenter().toArray().map(x=>x.toFixed(3)).join(',')+' z'+kitMapa.getZoom().toFixed(1)");
  ok("Búsqueda -> «Ver» mueve el mapa a la calle", /z1[5-7]/.test(centro), centro);
  feats = await dibuja();
  const puntos = await evalua("kitMapa.querySourceFeatures('puntos').length");
  ok("Puntos útiles cargados alrededor (zoom 12+)", puntos > 0, puntos + " puntos");
  const utm = await evalua("document.getElementById('c-utm').textContent");
  ok("Coordenadas UTM de la cruz (Gandia = zona 30S)", /^30S /.test(utm), utm);
  await evalua("kitMapa.jumpTo({zoom:18.5});true");
  feats = await dibuja();
  ok("Zoom 18,5 (más allá del zoom 15 del archivo) dibuja calles", feats > 0, feats + " elementos");
  await evalua("kitMapa.jumpTo({zoom:16});true");
  // Marcas y rutas
  await evalua("window.prompt=()=> 'Prueba';window.confirm=()=>true;window.alert=()=>{};document.getElementById('b-marca-centro').click();true");
  await evalua("document.getElementById('b-ruta').click();document.getElementById('b-punto-centro').click();kitMapa.jumpTo({center:kitMapa.getCenter().toArray().map((v,i)=>v+(i?0.002:0.003))});document.getElementById('b-punto-centro').click();true");
  const tramo = await evalua("document.getElementById('ruta-total').textContent");
  await evalua("document.getElementById('b-marca').click();true");
  const pausa = await evalua("document.getElementById('b-ruta').textContent === 'Continuar ruta' && !document.getElementById('ruta-actual').hidden");
  await evalua("document.getElementById('b-ruta').click();true");
  ok("Cambiar a marca y retomar conserva los puntos de la ruta", pausa && await evalua("document.getElementById('ruta-total').textContent") === tramo);
  await evalua("document.getElementById('b-terminar').click();true");
  const objs = await evalua("[...document.querySelectorAll('#lista-objetos li')].map(l=>l.firstChild.textContent)");
  ok("Marca y ruta guardadas (con distancia)", objs.length === 2 && /Total: \d/.test(tramo), JSON.stringify(objs) + " · " + tramo);
  await evalua("document.getElementById('b-noche').click();true");
  await espera(1500);
  feats = await dibuja();
  const capasOk = await evalua("!!kitMapa.getLayer('marcas') && !!kitMapa.getLayer('puntos')");
  ok("Modo día/noche cambia el estilo y mantiene marcas y puntos", feats > 0 && capasOk, feats + " elementos");
  await evalua("document.getElementById('b-noche').click();true");
  await espera(1500);
  await dibuja();
  const shot2 = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(informeDir, `captura-mapa-${nombre}.png`), Buffer.from(shot2.result.data, "base64"));
  for (const [width, height] of [[320, 568], [740, 360]]) {
    await cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
    await evalua("new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))");
    const visible = await evalua('(() => { const r = kitMapa.getCanvas().getBoundingClientRect(); return r.width >= 200 && r.height >= 180 && r.top >= 0 && Math.round(r.bottom) <= innerHeight && document.documentElement.scrollWidth <= innerWidth; })()');
    ok("Mapa visible con las herramientas a " + width + " × " + height, visible === true);
  }
  await cdp("Emulation.clearDeviceMetricsOverride");
  await ir(pathToFileURL(path.join(usb, "EMPIEZA_AQUI.html")).href);
  const shot3 = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(informeDir, `captura-panel-${nombre}.png`), Buffer.from(shot3.result.data, "base64"));

  await cdp("Emulation.setEmulatedMedia", { media: "print" });
  const planPrivado = await evalua("document.getElementById('p-contacto').getClientRects().length === 0 && document.getElementById('resumen').getClientRects().length === 0 && document.getElementById('h-112').getClientRects().length > 0");
  ok("La impresión general muestra el panel y oculta los datos familiares", planPrivado === true);
  await cdp("Emulation.setEmulatedMedia", { media: "" });
  const enlaceRuta = await evalua(`(() => {
    document.getElementById("pregunta-kit").value = "Busca mi ruta Prueba";
    document.getElementById("consulta-kit").requestSubmit();
    return document.querySelector("#respuesta-kit a")?.href;
  })()`);
  if (enlaceRuta) await ir(enlaceRuta);
  const rutaFiltrada = await evalua(`(() => {
    const filtro = document.getElementById("filtro-objetos");
    if (!filtro || document.activeElement !== filtro) return false;
    const visibles = () => [...document.querySelectorAll("#lista-objetos li")].filter(li => li.getClientRects().length);
    const filas = visibles();
    if (filas.length !== 1 || !filas[0].textContent.includes("por los tramos dibujados")) return false;
    filtro.value = "";
    filtro.dispatchEvent(new Event("input"));
    return visibles().length === 2;
  })()`);
  ok("El asistente encuentra la ruta y permite recuperar la marca homónima al quitar el filtro", rutaFiltrada === true);
  for (const ficha of fichasPdf) {
    const url = pathToFileURL(path.join(usb, ficha)).href;
    await ir(url);
    const documento = await evalua("({url: location.href, tipo: document.contentType})");
    ok("El navegador abre el PDF: " + ficha, documento?.url === url && documento.tipo === "application/pdf");
  }
} catch (e) {
  ok("Ejecución de la prueba", false, String(e && e.stack || e));
} finally {
  ok("Sin peticiones a internet", res.peticiones_total > 0 && res.peticiones_externas.length === 0,
    `${res.peticiones_total} peticiones registradas; externas: ${res.peticiones_externas.length} ${res.peticiones_externas.slice(0, 5).join(" ")}`);
  if (res.peticiones_total > 0) {
    ok("Sin errores de JavaScript", res.errores_js.length === 0, res.errores_js.slice(0, 3).join(" | "));
  }
  try { await Promise.race([cdp("Browser.close"), espera(3000)]); } catch { /* */ }
  try { ws && ws.close(); } catch { /* */ }
  await espera(2000);
  if (nav.pid && nav.exitCode === null && nav.signalCode === null) {
    spawnSync("taskkill", ["/PID", String(nav.pid), "/T", "/F"], { stdio: "ignore" });
  }
  await espera(1000);
  // Segunda comprobación independiente: el registro de red del navegador (netlog).
  try {
    if (!nav.pid) throw new Error("El navegador no arrancó para generar el registro.");
    const net = fs.readFileSync(path.join(informeDir, `netlog-${nombre}.json`), "utf8");
    const registro = JSON.parse(net);
    if (!Array.isArray(registro?.events) || !registro.events.length) throw new Error("El registro de red no contiene eventos.");
    const urls = [...new Set([...net.matchAll(/(?:https?|wss?):\/\/[^"\s]+/g)].map((m) => m[0]))]
      .filter((u) => !/^(https?|wss?):\/\/127\.0\.0\.1/.test(u));
    // Servicios internos del propio navegador (hora de red, cuentas, experimentos). No los pide el kit.
    const internos = /^(https?|wss?):\/\/(~notfound|([a-z0-9-]+\.)*(microsoft\.com|msn\.com|bing\.com|google\.com|googleapis\.com|gstatic\.com|gvt1\.com|edge-consumer-static\.azureedge\.net))(\/|$|:|[;,&])/i;
    const delNavegador = urls.filter((u) => internos.test(u)), otras = urls.filter((u) => !internos.test(u));
    res.netlog_servicios_navegador = delNavegador.map((u) => u.split("?")[0]);
    ok("Netlog: ninguna URL externa salvo servicios del propio navegador (bloqueados)", otras.length === 0,
      `otras: ${otras.length} ${otras.slice(0, 5).join(" ")}; del navegador (bloqueadas por la prueba): ${[...new Set(delNavegador.map((u) => u.split("/")[2]))].join(", ")}`);
  } catch (e) { ok("Netlog legible", false, String(e)); }
  fs.writeFileSync(path.join(informeDir, `resultado-${nombre}.json`), JSON.stringify(res, null, 2));
  try { fs.rmSync(perfil, { recursive: true, force: true }); } catch { /* */ }
  process.exit(res.pruebas.some((p) => p.resultado === "FALLO") ? 1 : 0);
}
