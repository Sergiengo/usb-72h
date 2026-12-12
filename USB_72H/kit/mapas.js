/* USB 72H - mapa táctico. Sin peticiones a internet.
   Mapa: archivo PMTiles local elegido por el usuario. Fuentes e iconos: recursos-mapa.js.
   Búsqueda: kit/datos/lugares.js (toda España) + índices por celdas de 1° (se cargan al usarlos).
   Marcas y rutas: localStorage de este navegador; exportar/importar GPX y GeoJSON. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var G = window.kitGeo;
  var L = window.KIT_LUGARES;
  var CATS = L ? L.cats : {};
  var COLOR = { farmacia: "#3ddc84", hospital: "#ff4d4d", salud: "#ff8a80", agua: "#4fc3f7", alimentacion: "#ffb627",
    bomberos: "#ff6d00", policia: "#7c8cff", ayuntamiento: "#e0e0e0", gasolinera: "#b388ff",
    desfibrilador: "#ff4081", refugio: "#a1887f" };
  var centroInicial = [-3.7038, 40.4168];
  var coberturaArchivo = null;
  function comprobarCobertura() {
    if (!mapa || !coberturaArchivo) return;
    var c = mapa.getCenter(), h = coberturaArchivo;
    var fuera = c.lng < h.minLon || c.lng > h.maxLon || c.lat < h.minLat || c.lat > h.maxLat;
    var aviso = $("aviso-cobertura");
    aviso.hidden = !fuera;
    aviso.textContent = fuera ? "El centro de la cruz está fuera del área del archivo abierto. Elige mapas/espana/espana.pmtiles en el paso 1 o vuelve a la zona de ese archivo." : "";
  }
  var mapa = null, listo = false, noche = leer("noche", true, function (v) { return typeof v === "boolean"; });
  function guardar(k, v) {
    try {
      localStorage.setItem("kit.mapa." + k, JSON.stringify(v));
      if (k === "objetos") $("aviso-guardado").hidden = true;
    } catch (e) {
      if (k === "objetos") $("aviso-guardado").hidden = false;
    }
  }
  function leer(k, defecto, validar) {
    try {
      var bruto = localStorage.getItem("kit.mapa." + k);
      if (bruto === null) return defecto;
      var valor = JSON.parse(bruto);
      return validar(valor) ? valor : defecto;
    } catch (e) { return defecto; }
  }
  function estado(t) { $("estado-mapa").textContent = t; }
  function norm(s) {
    return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ ]/g, " ").replace(/\s+/g, " ").trim();
  }
  function el(tag, txt) { var e = document.createElement(tag); if (txt !== undefined) e.textContent = txt; return e; }
  function boton(txt, fn) { var b = el("button", txt); b.type = "button"; b.addEventListener("click", fn); return b; }

  /* ================= Índices por celdas ================= */
  var celdas = {}, cargando = {};
  var existe = {};
  (L ? L.celdas : []).forEach(function (c) { existe[c] = true; });
  window.KIT_CELDA = function (id, datos) { celdas[id] = datos; };
  function cargarCelda(id) {
    if (celdas[id] || !existe[id]) return Promise.resolve();
    if (cargando[id]) return cargando[id];
    cargando[id] = new Promise(function (ok) {
      var s = document.createElement("script");
      s.src = "../mapas/espana/indice/" + id + ".js";
      s.onload = s.onerror = function () { delete cargando[id]; s.remove(); ok(); };
      document.head.appendChild(s);
    });
    return cargando[id];
  }
  function cargarAlrededor(lon, lat) {
    var ids = [];
    for (var x = Math.floor(lon - 0.7); x <= Math.floor(lon + 0.7); x++) {
      for (var y = Math.floor(lat - 0.7); y <= Math.floor(lat + 0.7); y++) {
        var id = "c" + x + "_" + y;
        if (existe[id]) ids.push(id);
      }
    }
    return Promise.all(ids.map(cargarCelda)).then(function () { return ids; });
  }
  function lugarTxt(i) { return i >= 0 && L ? L.l[i][0] : ""; }

  /* ================= Búsqueda ================= */
  var claves = L ? L.l.map(function (l) { return norm(l[0]); }) : [];
  if (L) {
    $("cat").add(new Option("— Elige qué buscar —", ""));
    Object.keys(CATS).forEach(function (c) { $("cat").add(new Option(CATS[c], c)); });
    $("estado-busqueda").textContent = "Índice: " + L.l.length.toLocaleString("es-ES") + " lugares de España. OpenStreetMap, " + L.fecha + ".";
  } else {
    $("estado-busqueda").textContent = "No se ha podido cargar el índice de búsqueda. Vuelve a copiar kit/datos/lugares.js desde el kit original y abre de nuevo esta página.";
    ["q", "btn-buscar", "cat", "btn-cerca"].forEach(function (id) { $(id).disabled = true; });
  }
  function centro() { return mapa ? [mapa.getCenter().lng, mapa.getCenter().lat] : leer("centro", centroInicial, numOk); }
  function coincide(clave, palabras) {
    for (var j = 0; j < palabras.length; j++) if (clave.indexOf(palabras[j]) < 0) return false;
    return true;
  }
  function buscarLugares(q, max) {
    var pal = q.split(" "), res = [];
    for (var i = 0; i < claves.length; i++) {
      if (coincide(claves[i], pal)) res.push(i);
    }
    // Primero coincidencia exacta, luego ciudades y localidades, luego por población
    res.sort(function (a, b) {
      var ea = claves[a] === q ? 0 : 1, eb = claves[b] === q ? 0 : 1;
      return ea - eb || L.l[a][1] - L.l[b][1] || L.l[b][4] - L.l[a][4];
    });
    return res.slice(0, max);
  }
  function mostrar(items, texto) {
    var ol = $("resultados");
    ol.innerHTML = "";
    $("estado-busqueda").textContent = texto;
    items.forEach(function (it) {
      var li = el("li");
      li.appendChild(el("span", it.txt));
      if (!listo) {
        li.appendChild(el("span", " · Latitud " + it.lat.toFixed(5) + ", longitud " + it.lon.toFixed(5)));
      }
      if (!$("d-abrir").hidden) {
        li.appendChild(boton("Ver", function () { ver(it); }));
      }
      ol.appendChild(li);
    });
    pintarResultados(items);
  }
  var ultimaBusqueda = 0;
  var tipoSolicitado = "";
  var diaSolar = null;
  function avisoIndice(ids) {
    var archivos = ids.filter(function (id) { return !celdas[id]; }).map(function (id) { return id + ".js"; });
    return archivos.length ? " Búsqueda incompleta. Vuelve a copiar desde el kit original estos archivos de mapas/espana/indice/ y repite la búsqueda: " + archivos.join(", ") + "." : "";
  }
  function buscar() {
    var turno = ++ultimaBusqueda;
    if (!L) return;
    var bruto = $("q").value, partes = bruto.split(","), q = norm(partes[0]), sitio = norm(partes.slice(1).join(" "));
    var tipo = tipoSolicitado;
    var selector = $("localidad-calle");
    var elegida = selector.value === "" ? null : Number(selector.value);
    $("elegir-localidad").hidden = true;
    selector.replaceChildren();
    if (!q) { mostrar([], "Escribe un nombre."); return; }
    var base = null;
    if (sitio) {
      var cand = buscarLugares(sitio, Infinity);
      if (!cand.length) { mostrar([], "No encuentro el lugar «" + partes.slice(1).join(",").trim() + "»."); return; }
      base = cand[0];
      var iguales = cand.filter(function (i) { return claves[i] === claves[base]; });
      if (iguales.length > 1) {
        if (iguales.includes(elegida)) base = elegida;
        iguales.forEach(function (i) {
          var l = L.l[i];
          selector.add(new Option(l[0] + " · " + L.tipos[l[1]] + " · " + l[2].toFixed(5) + ", " + l[3].toFixed(5), i));
        });
        selector.value = String(base);
        $("elegir-localidad").hidden = false;
      }
    }
    var c = base !== null ? [L.l[base][3], L.l[base][2]] : centro();
    mostrar([], "Buscando…");
    var carga = base !== null || listo ? cargarAlrededor(c[0], c[1]) : Promise.resolve([]);
    carga.then(function (ids) {
      if (turno !== ultimaBusqueda) return;
      var res = [];
      if (base === null && !tipo) {
        buscarLugares(q, 40).forEach(function (i) {
          var l = L.l[i];
          var txt = l[0] + " — " + L.tipos[l[1]] + (l[4] ? " (" + l[4].toLocaleString("es-ES") + " hab.)" : "");
          if (diaSolar !== null && window.kitSolLocal) {
            var zona = l[2] < 30 && l[3] < -13 ? "Atlantic/Canary" : "Europe/Madrid";
            var horas = window.kitSolLocal(l[2], l[3], zona, new Date(), diaSolar);
            if (horas) txt += " · " + (horas.fecha || "Hoy") + " (hora local aproximada). Sale a las " + horas.salida + " y se pone a las " + horas.puesta + ".";
          }
          res.push({ lon: l[3], lat: l[2], nombre: l[0], zoom: l[1] <= 1 ? 13 : 15, txt: txt });
        });
      }
      var lugaresN = res.length;
      var pal = q.split(" ");
      // Con «calle, pueblo»: vale si su núcleo cercano es ese pueblo o si está a menos de R km de él
      var radio = base === null ? 0 : [12000, 6000, 3000, 2000, 2000, 2000, 2000][L.l[base][1]];
      var cerca = function (k, iCerca, iLat) {
        return base === null || k[iCerca] === base || G.distancia(c, [k[iLat + 1], k[iLat]]) <= radio;
      };
      var vistas = ids.filter(function (id) { return celdas[id]; });
      vistas.forEach(function (id) {
        var d = celdas[id];
        if (!tipo) d.calles.forEach(function (k) {
          if (cerca(k, 3, 1) && coincide(norm(k[0]), pal))
            res.push({ lon: k[2], lat: k[1], nombre: k[0], zoom: 17, d: G.distancia(c, [k[2], k[1]]),
              txt: k[0] + " — calle — " + lugarTxt(k[3]) });
        });
        d.puntos.forEach(function (k) {
          if (!cerca(k, 5, 2)) return;
          if (tipo ? k[1] === tipo : coincide(norm(k[0] + " " + CATS[k[1]]), pal))
            res.push({ lon: k[3], lat: k[2], nombre: k[0], zoom: 17, cat: k[1], d: G.distancia(c, [k[3], k[2]]),
              txt: k[0] + " — " + CATS[k[1]] + " — " + (k[4] || "cerca de " + lugarTxt(k[5])) });
        });
      });

      var resto = res.slice(lugaresN).sort(function (a, b) { return a.d - b.d; });
      res = res.slice(0, lugaresN).concat(resto).slice(0, 150);
      var zonaTexto = base !== null ? L.l[base][0] : "la cruz del mapa";
      var alcance = base !== null || listo ? "Calles y sitios: zona de " + zonaTexto + "." :
        "Localidades de España. Para una calle escribe «calle, pueblo».";
      var mensaje = res.length ? res.length + " resultados. " + alcance : "Sin resultados. " + alcance;
      if (tipo) mensaje = res.length + " resultados de la categoría «" + CATS[tipo] + "» en la zona de " + zonaTexto + ".";
      if (res.length === 150) mensaje += " Se muestran los 150 primeros.";
      mostrar(res, mensaje + avisoIndice(ids));
      if (!res.length && sitio && !tipo && $("q").value === bruto) {
        var calleOriginal = partes[0].trim();
        var sinPortal = calleOriginal.replace(/\s+(?:(?:n[º°.]?|n[uú]mero)\s*)?\d+[a-z]?$/i, "").trim();
        if (sinPortal && sinPortal !== calleOriginal) {
          var reintento = sinPortal + ", " + partes.slice(1).join(",").trim();
          $("estado-busqueda").append(" ", boton("Buscar «" + reintento + "» sin el número de portal", function () {
            $("q").value = reintento;
            $("q").focus();
            buscar();
          }));
        }
      }
      if (!$("d-abrir").hidden) estado(listo ? "Mapa listo." : "Busca sin mapa. Para ver un resultado, abre el mapa (paso 1).");
    });
  }
  function buscarCerca() {
    var turno = ++ultimaBusqueda;
    if (!listo) { mostrar([], "Abre el mapa en el paso 1 y sitúa la cruz donde quieres buscar."); return; }
    var cat = $("cat").value;
    if (!cat) { mostrar([], "Elige qué buscar."); return; }
    var c = centro();
    mostrar([], "Buscando cerca de la cruz…");
    cargarAlrededor(c[0], c[1]).then(function (ids) {
      if (turno !== ultimaBusqueda) return;
      var res = [];
      ids.forEach(function (id) {
        if (!celdas[id]) return;
        celdas[id].puntos.forEach(function (k) {
          if (k[1] !== cat) return;
          var d = G.distancia(c, [k[3], k[2]]);
          res.push({ lon: k[3], lat: k[2], nombre: k[0], zoom: 17, cat: cat, d: d,
            txt: G.textoDistancia(d) + " " + G.cardinal(G.rumbo(c, [k[3], k[2]])) + " — " + k[0] + " — " + (k[4] || "cerca de " + lugarTxt(k[5])) });
        });
      });
      res.sort(function (a, b) { return a.d - b.d; });
      res = res.slice(0, 30);
      var referencia = c[1].toFixed(4) + ", " + c[0].toFixed(4);
      var mensaje = res.length ? "Los " + res.length + " más cercanos a " + referencia + " (distancia en línea recta y dirección)." :
        "No hay datos de este tipo cerca de " + referencia + ".";
      mostrar(res, mensaje + avisoIndice(ids));
    });
  }
  $("form-buscar").addEventListener("submit", buscar);
  $("q").addEventListener("input", function () {
    tipoSolicitado = "";
    diaSolar = null;
    var reintento = $("estado-busqueda").querySelector("button");
    if (reintento) reintento.remove();
  });
  $("localidad-calle").addEventListener("change", buscar);
  $("form-cerca").addEventListener("submit", buscarCerca);
  if (location.hash.startsWith("#buscar=")) {
    var parametros = new URLSearchParams(location.hash.slice(1));
    var consultaInicial = parametros.get("buscar");
    history.replaceState(null, "", location.href.split("#")[0]);
    if (L && consultaInicial) {
      var tipoInicial = parametros.get("tipo");
      if (/^[012]$/.test(parametros.get("sol"))) diaSolar = Number(parametros.get("sol"));
      if (Object.hasOwn(CATS, tipoInicial) && consultaInicial.includes(",")) tipoSolicitado = tipoInicial;
      $("q").value = consultaInicial.slice(0, 240);
      buscar();
      $("q").focus();
    }
  }
  var pendiente = null;
  function conMapa(nombre, mostrarLugar) {
    if (listo) { mostrarLugar(); return; }
    if ($("d-abrir").hidden) { estado("Visor no disponible. Usa la búsqueda o las fichas en papel."); return; }
    pendiente = mostrarLugar;
    estado("Abre el mapa (paso 1). Después se mostrará: " + nombre + ".");
    $("d-abrir").open = true;
    $("archivo").focus();
  }
  function ver(it) {
    conMapa(it.nombre, function () {
      mapa.flyTo({ center: [it.lon, it.lat], zoom: it.zoom });
      new maplibregl.Popup().setLngLat([it.lon, it.lat]).setText(it.txt).addTo(mapa);
    });
  }
  /* ================= Marcas y rutas ================= */
  var copiaPendiente = null;
  function objetoValido(o) {
    if (!o || typeof o.nombre !== "string") return false;
    if (o.tipo === "marca") return numOk(o.coords);
    return o.tipo === "ruta" && Array.isArray(o.coords) && o.coords.length >= 2 && o.coords.every(numOk);
  }
  function leerObjetos() {
    var bruto;
    try { bruto = localStorage.getItem("kit.mapa.objetos"); }
    catch (e) { $("aviso-guardado").hidden = false; return []; }
    if (bruto === null) return [];
    var datos;
    try { datos = JSON.parse(bruto); } catch (e) { datos = null; }
    var validos = Array.isArray(datos) ? datos.filter(objetoValido) : [];
    if (!Array.isArray(datos) || validos.length !== datos.length) {
      copiaPendiente = bruto;
      $("aviso-recuperacion").hidden = false;
    }
    return validos;
  }
  var objetos = leerObjetos();
  var modo = null, ruta = [];
  function guardarObjetos() {
    pintarObjetos();
    if (copiaPendiente !== null) {
      try {
        localStorage.setItem("kit.mapa.copia." + Date.now(), copiaPendiente);
        copiaPendiente = null;
      } catch (e) {
        $("aviso-guardado").hidden = false;
        return;
      }
    }
    guardar("objetos", objetos);
  }
  function largo(c) { var t = 0; for (var i = 1; i < c.length; i++) t += G.distancia(c[i - 1], c[i]); return t; }
  var tipoGuardado = "";
  function filtrarObjetos() {
    var filtro = $("filtro-objetos");
    if (!objetos.length) { filtro.value = ""; tipoGuardado = ""; }
    $("campo-filtro-objetos").hidden = !objetos.length;
    var palabras = norm(filtro.value).split(" ").filter(Boolean);
    var filas = $("lista-objetos").children;
    var visibles = 0;
    objetos.forEach(function (o, i) {
      filas[i].hidden = (tipoGuardado && o.tipo !== tipoGuardado) || !coincide(norm(o.nombre), palabras);
      if (!filas[i].hidden) visibles++;
    });
    $("cuenta-filtro-objetos").textContent = palabras.length ? visibles + " de " + objetos.length +
      " visibles." + (tipoGuardado ? " Tipo: " + tipoGuardado + "." : "") + " Los botones de exportación al pie incluyen toda la colección." : "";
  }
  $("filtro-objetos").addEventListener("input", function () { tipoGuardado = ""; filtrarObjetos(); });
  function pintarObjetos() {
    var ul = $("lista-objetos");
    ul.innerHTML = "";
    if (!objetos.length) ul.appendChild(el("li", "Nada guardado."));
    objetos.forEach(function (o, i) {
      var li = el("li");
      var c = o.tipo === "marca" ? o.coords : o.coords[0];
      li.appendChild(el("span", (o.tipo === "marca" ? "◆ " : "➜ ") + o.nombre +
        (o.tipo === "ruta" ? " — " + G.textoDistancia(largo(o.coords)) + " por los tramos dibujados" : " — " + G.textoUtm(c[0], c[1]))));
      var verGuardado = boton("Ver", function () {
        conMapa(o.nombre, function () {
          if (o.tipo === "marca") mapa.flyTo({ center: o.coords, zoom: Math.max(mapa.getZoom(), 15) });
          else {
            var b = new maplibregl.LngLatBounds(o.coords[0], o.coords[0]);
            o.coords.forEach(function (p) { b.extend(p); });
            mapa.fitBounds(b, { padding: 60 });
          }
        });
      });
      verGuardado.hidden = $("d-abrir").hidden;
      li.appendChild(verGuardado);
      var individual = boton("Guardar GPX", function () {
        exportarGPX([o], nombreDescarga(o, "gpx"));
      });
      individual.setAttribute("aria-label", "Guardar GPX de " + o.nombre);
      li.appendChild(individual);
      var json = boton("Guardar GeoJSON", function () { exportarGeoJSON([o], nombreDescarga(o, "geojson")); });
      json.setAttribute("aria-label", "Guardar GeoJSON de " + o.nombre);
      li.appendChild(json);
      var renombrar = boton("Cambiar nombre", function () {
        var nombre = prompt("Nuevo nombre para «" + o.nombre + "»:", o.nombre);
        if (!nombre || !nombre.trim() || nombre.trim() === o.nombre) return;
        o.nombre = nombre.trim();
        guardarObjetos();
        (ul.children[i].hidden ? $("filtro-objetos") : ul.children[i].querySelector(".renombrar")).focus();
      });
      renombrar.className = "renombrar";
      renombrar.setAttribute("aria-label", "Cambiar nombre de " + o.nombre);
      li.appendChild(renombrar);
      li.appendChild(boton("Borrar", function () {
        if (!confirm("¿Borrar «" + o.nombre + "»? No se puede deshacer.")) return;
        objetos.splice(i, 1);
        guardarObjetos();
      }));
      ul.appendChild(li);
    });
    filtrarObjetos();
    if (listo && mapa.getSource("objetos")) mapa.getSource("objetos").setData(geoObjetos());
  }
  function geometriaGuardada(o) {
      return { type: "Feature", properties: { nombre: o.nombre, tipo: o.tipo },
        geometry: o.tipo === "marca" ? { type: "Point", coordinates: o.coords } : { type: "LineString", coordinates: o.coords } };
  }
  function geoObjetos() {
    var f = objetos.map(geometriaGuardada);
    if (ruta.length) {
      f.push({ type: "Feature", properties: { nombre: "Ruta en curso", tipo: "actual" }, geometry: { type: "LineString", coordinates: ruta.length > 1 ? ruta : [ruta[0], ruta[0]] } });
      ruta.forEach(function (p, i) { f.push({ type: "Feature", properties: { nombre: String(i + 1), tipo: "vertice" }, geometry: { type: "Point", coordinates: p } }); });
    }
    return { type: "FeatureCollection", features: f };
  }
  function ponModo(m) {
    modo = m;
    $("b-marca").setAttribute("aria-pressed", modo === "marca");
    $("b-ruta").setAttribute("aria-pressed", modo === "ruta");
    $("ruta-actual").hidden = modo !== "ruta" && !ruta.length;
    $("b-ruta").textContent = modo !== "ruta" && ruta.length ? "Continuar ruta" : "+ Ruta";
    $("b-punto-centro").hidden = modo !== "ruta";
    $("ayuda-modo").textContent = modo === "marca" ? "Toca el mapa donde quieres la marca. O usa «Marca en la cruz»." :
      modo === "ruta" ? "Toca el mapa para añadir puntos. O mueve el mapa y pulsa «Punto en la cruz». Al terminar, «Guardar ruta»." :
      "Pulsa «+ Marca» o «+ Ruta».";
    if (mapa) mapa.getCanvas().style.cursor = modo ? "crosshair" : "";
    pintarRuta();
  }
  function nuevaMarca(c) {
    var nombre = prompt("Nombre de la marca:", "Marca " + (objetos.filter(function (o) { return o.tipo === "marca"; }).length + 1));
    if (nombre === null) return;
    objetos.push({ tipo: "marca", nombre: nombre.trim() || "Marca", coords: [+c[0].toFixed(6), +c[1].toFixed(6)] });
    guardarObjetos();
    if (modo === "marca") ponModo(null);
  }
  function avisarSalida(evento) {
    evento.preventDefault();
    evento.returnValue = true;
  }
  function pintarRuta() {
    if (ruta.length) window.addEventListener("beforeunload", avisarSalida);
    else window.removeEventListener("beforeunload", avisarSalida);
    var ol = $("ruta-tramos");
    ol.innerHTML = "";
    for (var i = 1; i < ruta.length; i++) {
      var r = G.rumbo(ruta[i - 1], ruta[i]);
      ol.appendChild(el("li", G.textoDistancia(G.distancia(ruta[i - 1], ruta[i])) + " · rumbo " + Math.round(r) + "° " + G.cardinal(r)));
    }
    $("b-terminar").disabled = ruta.length < 2;
    $("b-deshacer").disabled = !ruta.length;
    $("ruta-total").textContent = "Total: " + G.textoDistancia(largo(ruta)) + " · " + ruta.length + " puntos";
    if (listo && mapa.getSource("objetos")) mapa.getSource("objetos").setData(geoObjetos());
  }
  function puntoRuta(c) {
    var punto = [+c[0].toFixed(6), +c[1].toFixed(6)];
    var anterior = ruta[ruta.length - 1];
    if (anterior && anterior[0] === punto[0] && anterior[1] === punto[1]) {
      pintarRuta();
      $("ruta-total").append(" · Este es el último punto añadido. Mueve la cruz o toca otro punto del mapa.");
      return;
    }
    ruta.push(punto);
    pintarRuta();
  }
  $("b-marca").addEventListener("click", function () { ponModo(modo === "marca" ? null : "marca"); });
  $("b-ruta").addEventListener("click", function () { ponModo(modo === "ruta" ? null : "ruta"); });
  $("b-marca-centro").addEventListener("click", function () { nuevaMarca(centro()); });
  $("b-punto-centro").addEventListener("click", function () { puntoRuta(centro()); });
  $("b-deshacer").addEventListener("click", function () { ruta.pop(); ponModo(modo); });
  function cerrarBorrador() {
    ruta = [];
    ponModo(modo === "ruta" ? null : modo);
  }
  $("b-cancelar").addEventListener("click", cerrarBorrador);
  $("b-terminar").addEventListener("click", function () {
    if (ruta.length < 2) { alert("Una ruta necesita al menos 2 puntos."); return; }
    var nombre = prompt("Nombre de la ruta:", "Ruta " + (objetos.filter(function (o) { return o.tipo === "ruta"; }).length + 1));
    if (nombre === null) return;
    objetos.push({ tipo: "ruta", nombre: nombre.trim() || "Ruta", coords: ruta.slice() });
    guardarObjetos();
    cerrarBorrador();
  });

  /* Exportar e importar */
  function nombreDescarga(objeto, extension) {
    var nombre = objeto.nombre.normalize("NFC").replace(/[^\p{L}\p{M}\p{N}]+/gu, "-");
    nombre = Array.from(nombre).slice(0, 48).join("").replace(/^-+|-+$/g, "");
    return "usb72h-" + objeto.tipo + (nombre ? "-" + nombre : "") + "." + extension;
  }
  function descargar(nombre, tipo, texto) {
    var a = el("a");
    a.href = URL.createObjectURL(new Blob([texto], { type: tipo }));
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
  function esc(s) { return String(s).replace(/[<>&"]/g, function (c) { return { "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c]; }); }
  function exportarGeoJSON(seleccion, archivo) {
    var g = { type: "FeatureCollection", features: seleccion.map(geometriaGuardada) };
    descargar(archivo, "application/geo+json", JSON.stringify(g, null, 1));
  }
  $("b-geojson").addEventListener("click", function () {
    exportarGeoJSON(objetos, "usb72h-marcas-rutas.geojson");
  });
  function exportarGPX(seleccion, archivo) {
    var x = ['<?xml version="1.0" encoding="UTF-8"?>', '<gpx version="1.1" creator="USB 72H" xmlns="http://www.topografix.com/GPX/1/1">'];
    seleccion.forEach(function (o) {
      if (o.tipo === "marca") x.push('<wpt lat="' + o.coords[1] + '" lon="' + o.coords[0] + '"><name>' + esc(o.nombre) + "</name></wpt>");
    });
    seleccion.forEach(function (o) {
      if (o.tipo !== "ruta") return;
      x.push("<trk><name>" + esc(o.nombre) + "</name><trkseg>");
      o.coords.forEach(function (p) { x.push('<trkpt lat="' + p[1] + '" lon="' + p[0] + '"></trkpt>'); });
      x.push("</trkseg></trk>");
    });
    x.push("</gpx>");
    descargar(archivo, "application/gpx+xml", x.join("\n"));
  }
  $("b-gpx").addEventListener("click", function () {
    exportarGPX(objetos, "usb72h-marcas-rutas.gpx");
  });
  function puntoGPX(nodo) {
    return ["lon", "lat"].map(function (atributo) {
      var valor = nodo.getAttribute(atributo);
      return valor && valor.trim() ? Number(valor) : NaN;
    });
  }
  function numOk(c) {
    return Array.isArray(c) && Number.isFinite(c[0]) && Number.isFinite(c[1]) &&
      Math.abs(c[0]) <= 180 && Math.abs(c[1]) <= 90;
  }
  function claveObjeto(objeto) {
    return JSON.stringify([objeto.tipo, objeto.nombre, objeto.coords]);
  }
  $("importar").addEventListener("change", function () {
    var f = this.files && this.files[0];
    if (!f) return;
    var aviso = $("estado-importacion");
    aviso.textContent = "Leyendo " + f.name + "…";
    var lector = new FileReader();
    lector.onload = function () {
      var nuevos = [];
      var omitidos = new Map();
      try {
        if (/\.gpx$/i.test(f.name)) {
          var d = new DOMParser().parseFromString(lector.result, "application/xml");
          var raiz = d.documentElement;
          if (d.querySelector("parsererror") || raiz.localName !== "gpx") throw new Error("GPX no válido");
          function hijosGPX(nodo, tipo) {
            return Array.from(nodo.children).filter(function (hijo) {
              return hijo.namespaceURI === raiz.namespaceURI && hijo.localName === tipo;
            });
          }
          var nom = function (n, def) {
            var e = hijosGPX(n, "name")[0];
            return e && e.textContent.trim() || def;
          };
          hijosGPX(raiz, "wpt").forEach(function (w) {
            nuevos.push({ tipo: "marca", nombre: nom(w, "Marca"), coords: puntoGPX(w) });
          });
          Array.from(raiz.children).forEach(function (t) {
            if (t.namespaceURI !== raiz.namespaceURI || (t.localName !== "trk" && t.localName !== "rte")) return;
            var segmentos = t.localName === "trk" ? hijosGPX(t, "trkseg") : [t];
            segmentos.forEach(function (segmento, indice) {
              var coords = hijosGPX(segmento, t.localName === "trk" ? "trkpt" : "rtept").map(puntoGPX);
              var nombre = nom(t, "Ruta");
              if (segmentos.length > 1) nombre += " · tramo " + (indice + 1);
              nuevos.push({ tipo: "ruta", nombre: nombre, coords: coords });
            });
          });
        } else {
          var g = JSON.parse(lector.result);
          function leerGeometria(gm, n) {
            var tipo = gm && gm.type;
            if (tipo === "GeometryCollection") {
              gm.geometries.forEach(function (parte) { leerGeometria(parte, n); });
            } else if (tipo === "Point" || tipo === "MultiPoint") {
              var puntos = gm.type === "Point" ? [gm.coordinates] : gm.coordinates;
              puntos.forEach(function (p) {
                nuevos.push({ tipo: "marca", nombre: n || "Marca", coords: p.slice(0, 2) });
              });
            } else if (tipo === "LineString" || tipo === "MultiLineString") {
              var tramos = gm.type === "LineString" ? [gm.coordinates] : gm.coordinates;
              tramos.forEach(function (tramo, indice) {
                var nombre = n || "Ruta";
                if (tramos.length > 1) nombre += " · tramo " + (indice + 1);
                nuevos.push({ tipo: "ruta", nombre: nombre, coords: tramo.map(function (p) { return p.slice(0, 2); }) });
              });
            } else {
              var etiqueta = tipo || "sin geometría";
              omitidos.set(etiqueta, (omitidos.get(etiqueta) || 0) + 1);
            }
          }
          var elementos = g.type === "FeatureCollection" ? g.features : [g];
          elementos.forEach(function (ft) {
            if (ft.type === "Feature") leerGeometria(ft.geometry, ft.properties && (ft.properties.nombre || ft.properties.name));
            else leerGeometria(ft);
          });
        }
        var detalleOmitidos = omitidos.size ? " Elementos omitidos: " + Array.from(omitidos, function (par) {
          return par[0] + " (" + par[1] + ")";
        }).join(", ") + "." : "";
        if (!nuevos.length) throw new Error("No contiene marcas ni rutas compatibles." + detalleOmitidos);
        var validos = nuevos.every(objetoValido);
        if (!validos) throw new Error("Hay coordenadas incompletas o una ruta con menos de dos puntos. No se ha añadido nada.");
        var existentes = new Set(objetos.map(claveObjeto));
        var incorporados = nuevos.filter(function (objeto) {
          var clave = claveObjeto(objeto);
          if (existentes.has(clave)) return false;
          existentes.add(clave);
          return true;
        });
        if (incorporados.length) {
          objetos = objetos.concat(incorporados);
          guardarObjetos();
        }
        aviso.textContent = f.name + " · Añadidos: " + incorporados.length +
          ". Repetidos: " + (nuevos.length - incorporados.length) + "." + detalleOmitidos;
      } catch (e) {
        aviso.textContent = f.name + " · No se pudo importar. " + e.message;
      }
    };
    lector.onerror = function () {
      aviso.textContent = "No se pudo leer " + f.name + ". Comprueba la copia del archivo y vuelve a elegirlo.";
    };
    lector.readAsText(f);
    this.value = "";
  });
  $("importar").disabled = false;
  var buscaGuardado = location.hash.startsWith("#guardado=");
  if (buscaGuardado) {
    var filtroInicial = new URLSearchParams(location.hash.slice(1));
    $("filtro-objetos").value = filtroInicial.get("guardado").slice(0, 240);
    if (objetos.length && ["ruta", "marca"].includes(filtroInicial.get("tipo"))) tipoGuardado = filtroInicial.get("tipo");
    history.replaceState(null, "", location.href.split("#")[0]);
  }
  pintarObjetos();
  if (buscaGuardado) $(objetos.length ? "filtro-objetos" : "mis-rutas").focus();

  /* ================= Visor ================= */
  function usarIndiceSinVisor() {
    estado("Mapa no disponible. Puedes buscar por nombre.");
    $("d-abrir").hidden = true;
    $("aviso-visor").hidden = false;
    document.body.classList.add("solo-indice");
    $("ayuda-modo").textContent = "Puedes importar o exportar las marcas y rutas guardadas.";
    pintarObjetos();
    if (ultimos && ultimos.length) mostrar(ultimos, $("estado-busqueda").textContent);
  }
  if (!window.maplibregl || !window.pmtiles || !window.KIT_MAPA) {
    usarIndiceSinVisor();
    return;
  }
  function b64(s) { var bin = atob(s), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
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
    var s = ruta.match(/^sprite\/((?:light|dark)(?:@2x)?)\.(json|png)$/);
    if (s) {
      var sp = window.KIT_MAPA.sprite[s[1]];
      return Promise.resolve({ data: s[2] === "json" ? sp.json : b64(sp.png) });
    }
    return Promise.reject(new Error("Recurso no incluido en el USB: " + ruta));
  });
  var protocolo = new pmtiles.Protocol();
  maplibregl.addProtocol("pmtiles", protocolo.tile);
  var clave = null;

  function estilo() {
    var f = noche ? "dark" : "light";
    return {
      version: 8, glyphs: "kit://fuentes/{fontstack}/{range}.pbf", sprite: "kit://sprite/" + f,
      sources: { protomaps: { type: "vector", url: "pmtiles://" + clave, attribution: "© colaboradores de OpenStreetMap (ODbL) · Protomaps" } },
      layers: window.KIT_MAPA.capas[f]
    };
  }
  function capasPropias() {
    mapa.addSource("puntos", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    mapa.addLayer({ id: "puntos", type: "circle", source: "puntos", minzoom: 12, paint: {
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 12, 4, 17, 9],
      "circle-color": ["match", ["get", "cat"]].concat(Object.keys(COLOR).reduce(function (a, k) { return a.concat([k, COLOR[k]]); }, []), ["#fff"]),
      "circle-stroke-color": "#000", "circle-stroke-width": 1.5 } });
    mapa.addLayer({ id: "puntos-txt", type: "symbol", source: "puntos", minzoom: 16, layout: {
      "text-field": ["get", "nombre"], "text-font": ["Noto Sans Medium"], "text-size": 12, "text-offset": [0, 1.2], "text-anchor": "top" },
      paint: { "text-color": noche ? "#fff" : "#000", "text-halo-color": noche ? "#000" : "#fff", "text-halo-width": 1.5 } });
    mapa.addSource("resultados", { type: "geojson", data: geoResultados(ultimos) });
    mapa.addLayer({ id: "resultados", type: "circle", source: "resultados", paint: {
      "circle-radius": 9, "circle-color": "rgba(0,0,0,0)", "circle-stroke-color": "#ffd400", "circle-stroke-width": 3 } });
    mapa.addSource("objetos", { type: "geojson", data: geoObjetos() });
    mapa.addLayer({ id: "rutas", type: "line", source: "objetos", filter: ["==", ["geometry-type"], "LineString"], paint: {
      "line-color": ["match", ["get", "tipo"], "actual", "#ff5a4f", "#ffb627"], "line-width": 4,
      "line-dasharray": ["match", ["get", "tipo"], "actual", ["literal", [2, 1]], ["literal", [1, 0]]] } });
    mapa.addLayer({ id: "marcas", type: "circle", source: "objetos", filter: ["==", ["geometry-type"], "Point"], paint: {
      "circle-radius": ["match", ["get", "tipo"], "vertice", 5, 8], "circle-color": ["match", ["get", "tipo"], "vertice", "#ff5a4f", "#ffb627"],
      "circle-stroke-color": "#000", "circle-stroke-width": 2 } });
    mapa.addLayer({ id: "marcas-txt", type: "symbol", source: "objetos", filter: ["all", ["==", ["geometry-type"], "Point"], ["!=", ["get", "tipo"], "vertice"]],
      layout: { "text-field": ["get", "nombre"], "text-font": ["Noto Sans Medium"], "text-size": 13, "text-offset": [0, 1.1], "text-anchor": "top" },
      paint: { "text-color": "#ffb627", "text-halo-color": "#000", "text-halo-width": 2 } });
    actualizarPuntos();
  }
  function geoResultados(items) {
    return { type: "FeatureCollection", features: items.map(function (it) {
      return { type: "Feature", properties: { nombre: it.nombre }, geometry: { type: "Point", coordinates: [it.lon, it.lat] } };
    }) };
  }
  var ultimos = [];
  function pintarResultados(items) {
    ultimos = items;
    if (listo && mapa.getSource("resultados")) mapa.getSource("resultados").setData(geoResultados(items));
  }

  /* Capas de puntos útiles */
  var activas = leer("capas", Object.keys(COLOR), Array.isArray);
  Object.keys(CATS).forEach(function (c) {
    var lab = el("label"), chk = el("input"), p = el("span");
    lab.className = "capa";
    chk.type = "checkbox";
    chk.checked = activas.indexOf(c) >= 0;
    chk.addEventListener("change", function () {
      activas = Object.keys(CATS).filter(function (k) { return document.querySelector('[data-cat="' + k + '"]').checked; });
      guardar("capas", activas);
      actualizarPuntos();
    });
    chk.setAttribute("data-cat", c);
    p.className = "punto";
    p.style.background = COLOR[c];
    lab.appendChild(chk); lab.appendChild(p); lab.appendChild(document.createTextNode(CATS[c]));
    $("capas").appendChild(lab);
  });
  function actualizarPuntos() {
    if (!listo || !mapa.getSource("puntos")) return;
    var feats = [];
    Object.keys(celdas).forEach(function (id) {
      celdas[id].puntos.forEach(function (k) {
        if (activas.indexOf(k[1]) < 0) return;
        feats.push({ type: "Feature", properties: { nombre: k[0], cat: k[1], dir: k[4], cerca: lugarTxt(k[5]) },
          geometry: { type: "Point", coordinates: [k[3], k[2]] } });
      });
    });
    mapa.getSource("puntos").setData({ type: "FeatureCollection", features: feats });
  }

  /* Coordenadas de la cruz */
  var limitesVisor = kitGeo.limitesVisor;
  function decimal(campo) {
    var valor = campo.value.trim().replace(",", ".");
    return /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(valor) ? Number(valor) : NaN;
  }
  if (location.hash.startsWith("#lat=")) {
    var parInicial = new URLSearchParams(location.hash.slice(1));
    $("ir-lat").value = parInicial.get("lat").slice(0, 40);
    $("ir-lon").value = (parInicial.get("lon") || "").slice(0, 40);
    history.replaceState(null, "", location.href.split("#")[0]);
    $("ir-lat").focus();
  }
  $("form-coordenadas").addEventListener("submit", function (evento) {
    evento.preventDefault();
    var lat = decimal($("ir-lat")), lon = decimal($("ir-lon"));
    var aviso = $("aviso-coordenadas");
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      aviso.textContent = "Escribe un número decimal en cada campo. Ejemplo: latitud 40,4168 y longitud -3,7038.";
      return;
    }
    if (!kitGeo.dentroDelVisor(lon, lat)) {
      aviso.textContent = "El punto queda fuera de los límites del visor. Comprueba el orden y los signos.";
      return;
    }
    aviso.textContent = "";
    conMapa("el punto indicado", function () {
      mapa.jumpTo({ center: [lon, lat], zoom: 16 });
      aviso.textContent = "Punto localizado. Para guardarlo usa «Marca en la cruz».";
    });
  });
  function coords() {
    if (!mapa) return;
    var c = centro();
    $("c-dec").textContent = c[1].toFixed(5) + ", " + c[0].toFixed(5);
    $("c-gms").textContent = G.gms(c[1], "N", "S") + " · " + G.gms(c[0], "E", "O");
    $("c-utm").textContent = G.textoUtm(c[0], c[1]);
    $("c-zoom").textContent = mapa ? mapa.getZoom().toFixed(1) : "—";
  }

  function crearMapa() {
    if (mapa) { mapa.setStyle(estilo(), { diff: false }); return; }
    var inicio = leer("vista", { c: centroInicial, z: 6 }, function (v) {
      return v && numOk(v.c) && Number.isFinite(v.z) && v.z >= 4 && v.z <= 19;
    });
    mapa = new maplibregl.Map({
      container: "mapa", style: estilo(), center: inicio.c, zoom: inicio.z, hash: true,
      minZoom: 4, maxZoom: 19, maxBounds: limitesVisor, attributionControl: { compact: false },
      locale: {
        "NavigationControl.ZoomIn": "Acercar el mapa",
        "NavigationControl.ZoomOut": "Alejar el mapa",
        "NavigationControl.ResetBearing": "Arrastra para girar el mapa o pulsa para orientar el norte hacia arriba",
        "GeolocateControl.FindMyLocation": "Mi posición",
        "GeolocateControl.LocationNotAvailable": "Posición del equipo no disponible"
      },
      canvasContextAttributes: { preserveDrawingBuffer: true }
    });
    window.kitMapa = mapa; // para pruebas automáticas
    mapa.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
    mapa.addControl(new maplibregl.ScaleControl({ unit: "metric", maxWidth: 150 }), "bottom-left");
    var ubicacion = new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: false });
    ubicacion.on("error", function () {
      estado("El equipo no ha podido indicar tu posición. Busca tu localidad en el paso 2 o introduce tus coordenadas en el paso 5.");
    });
    ubicacion.on("outofmaxbounds", function () {
      estado("La posición del equipo está fuera de los límites del mapa. Busca un lugar de España en el paso 2.");
    });
    mapa.addControl(ubicacion, "top-right");
    mapa.on("style.load", function () {
      capasPropias();
      estado("Mapa listo. Acerca con + y −, la rueda o los dedos. Flechas para mover.");
      if (!listo) {
        listo = true;
        coords();
        ["b-marca", "b-ruta", "b-marca-centro", "b-punto-centro", "b-imprimir"].forEach(function (id) {
          $(id).disabled = false;
        });
        $("ayuda-modo").textContent = "Pulsa «+ Marca» y toca el mapa. Con teclado, mueve el mapa con las flechas y pulsa «Marca en la cruz».";
        if (pendiente) { pendiente(); pendiente = null; }
      }
    });
    mapa.on("moveend", function () {
      comprobarCobertura();
      var c = mapa.getCenter();
      guardar("vista", { c: [c.lng, c.lat], z: mapa.getZoom() });
      guardar("centro", [c.lng, c.lat]);
      if (mapa.getZoom() >= 11) {
        var b = mapa.getBounds(), p = [];
        for (var x = Math.floor(b.getWest()); x <= Math.floor(b.getEast()); x++)
          for (var y = Math.floor(b.getSouth()); y <= Math.floor(b.getNorth()); y++) p.push(cargarCelda("c" + x + "_" + y));
        Promise.all(p).then(actualizarPuntos);
      }
    });
    mapa.on("move", coords);
    mapa.on("click", function (e) {
      if (modo === "marca") { nuevaMarca([e.lngLat.lng, e.lngLat.lat]); return; }
      if (modo === "ruta") { puntoRuta([e.lngLat.lng, e.lngLat.lat]); return; }
      var f = mapa.queryRenderedFeatures(e.point, { layers: ["puntos", "marcas"] })[0];
      if (!f) return;
      var p = f.properties;
      new maplibregl.Popup().setLngLat(e.lngLat).setText(p.cat ? p.nombre + " — " + CATS[p.cat] + (p.dir ? " — " + p.dir : "") +
        (p.cerca ? " — cerca de " + p.cerca : "") + ". Dato de OpenStreetMap: puede estar cerrado o no ser correcto." : p.nombre).addTo(mapa);
    });
    mapa.on("error", function (e) { console.warn("Mapa:", e && e.error ? e.error.message : e); });
    coords();
  }
  $("b-noche").setAttribute("aria-pressed", noche);
  $("b-noche").addEventListener("click", function () {
    noche = !noche;
    guardar("noche", noche);
    this.setAttribute("aria-pressed", noche);
    if (mapa && clave) mapa.setStyle(estilo(), { diff: false });
  });

  /* Imprimir vista */
  $("b-imprimir").addEventListener("click", function () { window.print(); });
  window.addEventListener("beforeprint", function () {
    if (!listo) return;
    var c = centro(), d = $("impresion");
    d.innerHTML = "";
    d.appendChild(el("h1", "USB 72H · Mapa · " + new Date().toLocaleDateString("es-ES")));
    comprobarCobertura();
    if (!$("aviso-cobertura").hidden) {
      d.appendChild(el("p", "La cruz está fuera del área cubierta por el archivo. El mapa puede aparecer vacío o incompleto en esta hoja."));
    }
    var original = mapa.getCanvas();
    var copia = document.createElement("canvas");
    copia.width = original.width;
    copia.height = original.height;
    var ctx = copia.getContext("2d");
    ctx.drawImage(original, 0, 0);
    ctx.scale(copia.width / original.clientWidth, copia.height / original.clientHeight);
    var x = original.clientWidth / 2, y = original.clientHeight / 2;
    ctx.beginPath();
    ctx.moveTo(x - 8, y); ctx.lineTo(x + 8, y);
    ctx.moveTo(x, y - 8); ctx.lineTo(x, y + 8);
    ctx.lineWidth = 4; ctx.strokeStyle = "white"; ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = "black"; ctx.stroke();
    var escala = $("mapa").querySelector(".maplibregl-ctrl-scale");
    if (escala && escala.offsetWidth && escala.textContent) {
      var ancho = escala.offsetWidth, base = original.clientHeight - 12;
      ctx.fillStyle = "white"; ctx.fillRect(10, base - 23, ancho + 8, 26);
      ctx.fillStyle = "black"; ctx.font = "14px sans-serif";
      ctx.fillText(escala.textContent, 14, base - 7);
      ctx.fillRect(14, base - 2, ancho, 2);
    }
    copia.setAttribute("role", "img");
    copia.setAttribute("aria-label", "Vista del mapa centrada en las coordenadas de la tabla");
    d.appendChild(copia);
    var t = el("table"), filas = [["Centro (cruz)", c[1].toFixed(5) + ", " + c[0].toFixed(5) + " · " + G.textoUtm(c[0], c[1])],
      ["Orientación", "Dirección del borde superior: " + Math.round((mapa.getBearing() + 360) % 360) % 360 + "° desde el norte."],
      ["Datos", "© colaboradores de OpenStreetMap (ODbL) · Protomaps"]];
    var enLaCruz = mapa.queryRenderedFeatures([x, y], { layers: ["marcas"] })
      .filter(function (f) { return f.properties.tipo === "marca"; })
      .map(function (f) { return f.properties.nombre; });
    if (enLaCruz.length) filas.splice(1, 0, ["Marcas en la cruz", Array.from(new Set(enLaCruz)).join(" · ")]);
    filas.forEach(function (f) { var tr = el("tr"); tr.appendChild(el("th", f[0])); tr.appendChild(el("td", f[1])); t.appendChild(tr); });
    d.appendChild(t);
  });

  /* Abrir el archivo del mapa */
  var ultimaApertura = 0;
  function abrir(fuente, desc) {
    var intento = ++ultimaApertura;
    var p = new pmtiles.PMTiles(fuente);
    return p.getHeader().then(function (cabecera) {
      if (intento !== ultimaApertura) return;
      if (cabecera.tileType !== pmtiles.TileType.Mvt) {
        throw new Error("Este visor necesita un mapa vectorial en formato MVT.");
      }
      coberturaArchivo = cabecera;
      protocolo.add(p);
      clave = p.source.getKey();
      estado("Cargando " + desc + "…");
      try {
        crearMapa();
      } catch (error) {
        usarIndiceSinVisor();
        return;
      }
      comprobarCobertura();
      $("d-abrir").open = false;
    }, function (error) {
      if (intento === ultimaApertura) throw error;
    });
  }
  var urlLocal = new URL("../mapas/espana/espana.pmtiles", location.href).href;
  // 1) Intento automático: funciona si la página se sirve por http (no con doble clic en Edge o Chrome).
  (location.protocol === "file:" ? Promise.reject(new Error("file")) : abrir(new pmtiles.FetchSource(urlLocal), "el mapa"))
    .catch(function () { estado("Paso 1: elige el archivo del mapa. La búsqueda funciona sin el mapa."); });
  $("archivo").addEventListener("change", function () {
    var f = this.files && this.files[0];
    if (!f) return;
    abrir(new pmtiles.FileSource(f), f.name).catch(function (e) {
      estado("No se ha podido leer ese archivo. Elige espana.pmtiles. Detalle: " + e.message);
    });
  });
  $("archivo").disabled = false;
})();
