/* USB 72H - visor de mapas y búsqueda local. Sin peticiones a internet.
   El mapa usa archivos PMTiles locales. Fuentes e iconos van incrustados en recursos-mapa.js. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var INDICE = window.KIT_INDICE;
  var CATS = INDICE ? INDICE.categorias : {};
  var COLOR = { farmacia: "#080", sanitario: "#c00", agua: "#06c", alimentacion: "#a60" };
  var mapa = null;
  var mapaListo = false;

  /* ---------- Búsqueda local (funciona sin mapa) ---------- */
  function normalizar(s) {
    return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[·'’`-]/g, " ").replace(/\s+/g, " ").trim();
  }
  var claves = [];
  if (INDICE) {
    INDICE.items.forEach(function (it) { claves.push(normalizar(it[0] + " " + it[2])); });
    INDICE.municipios.forEach(function (m) { $("mun").add(new Option(m, m)); });
    Object.keys(CATS).forEach(function (c) { $("cat").add(new Option(CATS[c], c)); });
    $("estado-busqueda").textContent = "Índice cargado: " + INDICE.items.length + " entradas de " +
      INDICE.municipios.length + " municipios. Datos de OpenStreetMap del " + INDICE.fecha_datos + ".";
  } else {
    $("estado-busqueda").textContent = "No se ha podido cargar el índice de búsqueda.";
  }

  function buscar() {
    if (!INDICE) return;
    var q = normalizar($("q").value), mun = $("mun").value, cat = $("cat").value;
    var palabras = q ? q.split(" ") : [];
    var lista = $("resultados");
    lista.innerHTML = "";
    if (!palabras.length && !mun && !cat) {
      $("estado-busqueda").textContent = "Escribe un nombre o elige un municipio o una categoría.";
      return;
    }
    var res = [];
    for (var i = 0; i < INDICE.items.length; i++) {
      var it = INDICE.items[i];
      if (mun && it[3] !== mun) continue;
      if (cat && it[1] !== cat) continue;
      var ok = true;
      for (var j = 0; j < palabras.length; j++) { if (claves[i].indexOf(palabras[j]) < 0) { ok = false; break; } }
      if (ok) res.push(it);
    }
    var max = 200;
    $("estado-busqueda").textContent = res.length + " resultados" + (res.length > max ? " (se muestran los " + max + " primeros; afina la búsqueda)" : "") + ".";
    res.slice(0, max).forEach(function (it) {
      var li = document.createElement("li");
      var txt = it[0] + " — " + CATS[it[1]] + (it[1] !== "calle" && it[2] !== CATS[it[1]] ? " (" + it[2] + ")" : "") +
        " — " + it[3] + (it[7] ? " — " + it[7] : "") + (it[6] ? " — cuadro " + it[6] + " del mapa de Gandia" : "");
      li.appendChild(document.createTextNode(txt));
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = "Ver en el mapa";
      b.addEventListener("click", function () { verEnMapa(it); });
      li.appendChild(b);
      lista.appendChild(li);
    });
    mostrarResultados(res.slice(0, max));
  }
  $("form-buscar").addEventListener("submit", buscar);

  /* ---------- Tabla de paquetes ---------- */
  function tam(b) { return b >= 1e9 ? (b / 1e9).toFixed(2) + " GB" : (b / 1e6).toFixed(1) + " MB"; }
  (window.KIT_PAQUETES || []).forEach(function (p) {
    var tr = document.createElement("tr");
    var t = p.bytes ? tam(p.bytes) + " (medido)" :
      Object.keys(p.bytes_estimados).map(function (z) { return z + ": " + tam(p.bytes_estimados[z]); }).join(" · ") + " (estimado)";
    [p.nombre + (p.nota ? ". " + p.nota : ""), p.estado === "incluido" ? "Incluido" : "Pendiente (no descargado)", t,
     p.fuente + ". " + p.licencia + ". Fecha: " + p.fecha].forEach(function (c) {
      var td = document.createElement("td"); td.textContent = c; tr.appendChild(td);
    });
    document.querySelector("#tabla-paquetes tbody").appendChild(tr);
  });

  /* ---------- Visor ---------- */
  function estado(t) { $("estado-mapa").textContent = t; }
  if (!window.maplibregl || !window.pmtiles || !window.KIT_MAPA) {
    estado("El visor no se puede cargar en este navegador. Usa el callejero en PDF o la búsqueda.");
    return;
  }

  function b64(s) {
    var bin = atob(s), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u.buffer;
  }
  // Protocolo propio "kit://": sirve fuentes e iconos desde la memoria (sin fetch, sin red).
  maplibregl.addProtocol("kit", function (params) {
    var ruta = decodeURIComponent(params.url.replace("kit://", ""));
    var m = ruta.match(/^fuentes\/([^/]+)\/(\d+-\d+)\.pbf$/);
    if (m) {
      var pilas = m[1].split(","), datos = null;
      for (var i = 0; i < pilas.length && !datos; i++) datos = window.KIT_MAPA.fuentes[pilas[i].trim() + "/" + m[2]];
      if (!datos) datos = window.KIT_MAPA.fuentes["Noto Sans Regular/" + m[2]];
      return Promise.resolve({ data: datos ? b64(datos) : new ArrayBuffer(0) });
    }
    var s = ruta.match(/^sprite\/(light(?:@2x)?)\.(json|png)$/);
    if (s) {
      var sp = window.KIT_MAPA.sprite[s[1]];
      return Promise.resolve({ data: s[2] === "json" ? sp.json : b64(sp.png) });
    }
    return Promise.reject(new Error("Recurso no incluido en el USB: " + ruta));
  });
  var protocolo = new pmtiles.Protocol();
  maplibregl.addProtocol("pmtiles", protocolo.tile);

  function crearMapa(clave) {
    var estilo = {
      version: 8,
      glyphs: "kit://fuentes/{fontstack}/{range}.pbf",
      sprite: "kit://sprite/light",
      sources: {
        protomaps: {
          type: "vector",
          url: "pmtiles://" + clave,
          attribution: "© colaboradores de OpenStreetMap (ODbL) · Protomaps"
        }
      },
      layers: window.KIT_MAPA.capas
    };
    if (mapa) { mapa.setStyle(estilo); return; }
    mapa = new maplibregl.Map({
      container: "mapa", style: estilo, center: [-0.181, 38.968], zoom: 12,
      maxBounds: [[-0.6, 38.7], [0.15, 39.3]], attributionControl: { compact: false }
    });
    window.kitMapa = mapa; // para pruebas automáticas
    mapa.addControl(new maplibregl.NavigationControl(), "top-right");
    mapa.addControl(new maplibregl.ScaleControl({ unit: "metric" }));
    mapa.on("load", function () {
      mapaListo = true;
      anadirCapasUtiles();
      estado("Mapa cargado. Usa + y − para acercar. Arrastra para mover. Con teclado: flechas y teclas + y −.");
      if (pendiente) { verEnMapa(pendiente); pendiente = null; }
    });
    mapa.on("error", function (e) { console.warn("Mapa:", e && e.error ? e.error.message : e); });
  }

  function geojson(items) {
    return {
      type: "FeatureCollection",
      features: items.map(function (it) {
        return { type: "Feature", geometry: { type: "Point", coordinates: [it[5], it[4]] },
          properties: { nombre: it[0], cat: it[1], tipo: it[2], municipio: it[3], dir: it[7] } };
      })
    };
  }
  function anadirCapasUtiles() {
    var utiles = INDICE ? INDICE.items.filter(function (it) { return it[1] !== "calle"; }) : [];
    mapa.addSource("utiles", { type: "geojson", data: geojson(utiles) });
    mapa.addLayer({ id: "utiles", type: "circle", source: "utiles", paint: {
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, 3, 15, 8],
      "circle-color": ["match", ["get", "cat"], "farmacia", COLOR.farmacia, "sanitario", COLOR.sanitario,
        "agua", COLOR.agua, COLOR.alimentacion],
      "circle-stroke-color": "#fff", "circle-stroke-width": 1.5 } });
    mapa.addSource("resultados", { type: "geojson", data: geojson([]) });
    mapa.addLayer({ id: "resultados", type: "circle", source: "resultados", paint: {
      "circle-radius": 9, "circle-color": "#000", "circle-stroke-color": "#ffbf00", "circle-stroke-width": 3 } });
    ["utiles", "resultados"].forEach(function (capa) {
      mapa.on("click", capa, function (e) {
        var p = e.features[0].properties;
        new maplibregl.Popup().setLngLat(e.lngLat).setText(p.nombre + " — " + (CATS[p.cat] || p.cat) + " — " + p.municipio +
          (p.dir ? " — " + p.dir : "")).addTo(mapa);
      });
    });
    $("ver-utiles").addEventListener("change", function () {
      mapa.setLayoutProperty("utiles", "visibility", this.checked ? "visible" : "none");
    });
  }
  var ultimos = [];
  function mostrarResultados(items) {
    ultimos = items;
    if (mapaListo && mapa.getSource("resultados")) mapa.getSource("resultados").setData(geojson(items));
  }
  var pendiente = null;
  function verEnMapa(it) {
    if (!mapaListo) {
      pendiente = it;
      estado("Primero abre el archivo del mapa (más abajo). Después se mostrará: " + it[0] + ".");
      $("visor").scrollIntoView();
      return;
    }
    mapa.getSource("resultados").setData(geojson(ultimos.indexOf(it) >= 0 ? ultimos : [it]));
    mapa.flyTo({ center: [it[5], it[4]], zoom: it[1] === "calle" ? 16 : 17 });
    new maplibregl.Popup().setLngLat([it[5], it[4]]).setText(it[0] + " — " + it[3]).addTo(mapa);
    $("mapa").scrollIntoView();
  }

  function abrirPMTiles(fuente, descripcion) {
    var p = new pmtiles.PMTiles(fuente);
    return p.getHeader().then(function () {
      protocolo.add(p);
      crearMapa(p.source.getKey());
      estado("Cargando " + descripcion + "…");
    });
  }

  // 1) Intento automático: solo funciona en algunos navegadores con file:// (no usa internet).
  var paquete = (window.KIT_PAQUETES || []).filter(function (p) { return p.estado === "incluido"; })[0];
  var urlLocal = new URL(paquete.archivo, location.href).href;
  var intento = location.protocol === "file:" || location.protocol === "http:" || location.protocol === "https:"
    ? abrirPMTiles(new pmtiles.FetchSource(urlLocal), "el mapa del USB")
    : Promise.reject(new Error("protocolo"));
  intento.catch(function () {
    // 2) Plan B: el usuario elige el archivo. Lo lee el navegador desde el disco.
    estado("Elige el archivo del mapa para verlo (pasos abajo). La búsqueda y los PDF funcionan sin el visor.");
    $("elegir").hidden = false;
  });
  $("archivo").addEventListener("change", function () {
    var f = this.files && this.files[0];
    if (!f) return;
    abrirPMTiles(new pmtiles.FileSource(f), f.name).catch(function (e) {
      estado("No se ha podido leer ese archivo. Elige gandia-safor.pmtiles. Detalle: " + e.message);
    });
  });
})();
