/* USB 72H - panel principal. Sin red. Guarda datos solo en este navegador (localStorage). */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var avisos = { provincia: "fallo-zona", kit72: "fallo-kit", plan: "fallo-plan" };
  function aviso(k, mensaje) {
    var nodo = $(avisos[k]);
    nodo.hidden = !mensaje;
    nodo.textContent = mensaje;
  }
  function guardar(k, v) {
    try {
      localStorage.setItem("kit." + k, JSON.stringify(v));
      aviso(k, "");
      return true;
    } catch (e) {
      aviso(k, "No se han guardado los cambios. Anótalos antes de cerrar esta página.");
      return false;
    }
  }
  function leer(k, d) {
    try {
      var v = localStorage.getItem("kit." + k);
      if (v === null) return d;
      var dato = JSON.parse(v);
      if (dato !== null && typeof dato === typeof d && Array.isArray(dato) === Array.isArray(d)) return dato;
    } catch (e) { /* El navegador puede impedir la lectura de archivos locales. */ }
    aviso(k, "No se pudieron leer los datos. Comprueba tu copia en papel antes de hacer cambios.");
    return d;
  }
  var hm = function (d, zonaHoraria) { return d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: zonaHoraria }); };

  /* Reloj y estado */
  function tic() {
    var a = new Date();
    $("reloj").textContent = hm(a);
    actualizarSol(a);
    $("fecha").textContent = a.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }
  function actualizarRed() {
    $("b-red").innerHTML = navigator.onLine ? 'Red del equipo: <span class="ok">activa</span> (no garantiza internet)' : 'Red del equipo: <span class="mal">sin conexión</span>';
  }
  window.addEventListener("online", actualizarRed);
  window.addEventListener("offline", actualizarRed);
  actualizarRed();
  if (navigator.getBattery) {
    navigator.getBattery().then(function (b) {
      function pinta() {
        var p = Math.round(b.level * 100);
        $("b-bat").innerHTML = "Batería: <span class=\"" + (p < 25 && !b.charging ? "mal" : "ok") + "\">" + p + " %" +
          (b.charging ? " (cargando)" : "") + "</span>";
      }
      pinta();
      b.addEventListener("levelchange", pinta);
      b.addEventListener("chargingchange", pinta);
    }).catch(function () {});
  }

  /* Mi zona */
  var PROV = window.KIT_PROVINCIAS || [];
  var R = window.KIT_RADIO;
  PROV.forEach(function (p, i) { $("provincia").add(new Option(p.p + " (" + p.ca + ")", i)); });
  function actualizarSol(ahora) {
    var provincia = $("provincia").value;
    if (provincia === "" || !window.kitSolProvincia) return;
    var s = window.kitSolProvincia(PROV[+provincia], ahora);
    if (!s) return;
    $("z-sale").textContent = s.salida;
    $("z-pone").textContent = s.puesta;
    $("z-luz").textContent = s.luz;
  }
  function zona() {
    var i = $("provincia").value;
    $("zona").hidden = i === "";
    $("zona-vacia").hidden = i !== "";
    if (i === "") return;
    var p = PROV[+i];
    $("z-capital").textContent = p.cap;
    actualizarSol(new Date());
    var lista = $("z-radio");
    lista.innerHTML = "";
    if (R) {
      var rne = R.rne_fm.filter(function (e) { return e.prov === p.p; })
        .sort(function (a, b) { return (b.kw || 0) - (a.kw || 0); }).slice(0, 2);
      var aut = R.autonomicas[p.ca];
      var autL = aut ? aut.lista.filter(function (e) { return e.prov === p.p; })
        .sort(function (a, b) { return (b.kw || 0) - (a.kw || 0); }).slice(0, 2) : [];
      rne.forEach(function (e) { linea("RNE", e); });
      autL.forEach(function (e) { linea(aut.emisora, e); });
      if (!rne.length && !autL.length) lista.innerHTML = "<li>Sin datos para esta provincia.</li>";
    } else {
      lista.innerHTML = "<li>Consulta tu provincia en el listado del USB: kit/datos/radio-fm.txt.</li>";
    }
    function linea(quien, e) {
      var li = document.createElement("li");
      li.textContent = e.f.toLocaleString("es-ES") + " " + e.u + " · " + quien + " · repetidor " + e.nombre;
      lista.appendChild(li);
    }
    $("z-radio-mas").href = R ? "kit/radio.html#p=" + encodeURIComponent(p.p) : "kit/datos/radio-fm.txt";
    $("z-radio-mas").textContent = R ? "Todas las emisoras de tu provincia" : "Abrir el listado de frecuencias en texto simple";
    $("z-mapa").href = "kit/mapas.html#12/" + p.lat.toFixed(4) + "/" + p.lon.toFixed(4);
    $("z-mapa").textContent = "Abrir el mapa en " + p.cap;
  }
  $("provincia").value = leer("provincia", "");
  $("provincia").addEventListener("change", function () {
    guardar("provincia", this.value);
    zona();
  });
  window.addEventListener("storage", function (evento) {
    if (evento.key === "kit.provincia" || evento.key === null) {
      $("provincia").value = leer("provincia", "");
      zona();
    }
  });
  zona();
  tic();
  setInterval(tic, 15000);

  /* Kit 72 h */
  var cajas = document.querySelectorAll("#kit-lista input");
  var sinGuardar = new Set();
  function cargarCasillas() {
    var anteriores = leer("kit72", []);
    try {
      cajas.forEach(function (c, i) {
        if (sinGuardar.has(i)) return;
        var dato = localStorage.getItem("kit.kit72." + i);
        c.checked = dato === null ? anteriores[i] === true : dato === "true";
        var ilegible = dato === null ? i in anteriores && typeof anteriores[i] !== "boolean" : dato !== "true" && dato !== "false";
        if (ilegible) {
          aviso("kit72", "Hay casillas guardadas ilegibles. Revisa las marcas de la mochila.");
        }
      });
    } catch (e) {
      aviso("kit72", "No se pudieron leer todas las casillas. Revisa las marcas de la mochila.");
    }
  }
  var filtro = $("pendientes");
  function cuenta() {
    var n = 0;
    cajas.forEach(function (c) { if (c.checked) n++; });
    var solo = filtro.getAttribute("aria-pressed") === "true";
    var enfocada = document.activeElement;
    var moverFoco = solo && enfocada.checked && $("kit-lista").contains(enfocada);
    cajas.forEach(function (c) { c.closest("li").hidden = solo && c.checked; });
    var siguiente = document.querySelector("#kit-lista input:not(:checked)");
    if (moverFoco) {
      var orden = Array.from(cajas);
      var posteriores = orden.slice(orden.indexOf(enfocada) + 1);
      var destino = posteriores.find(function (c) { return !c.checked; });
      (destino || siguiente || filtro).focus();
    }
    $("kit-siguiente").hidden = false;
    $("kit-siguiente").textContent = siguiente
      ? "Por preparar: " + siguiente.labels[0].textContent
      : solo ? "Lista completada. Desactiva «Solo pendientes» para revisar lo preparado." : "Lista completada. Puedes imprimir el plan familiar.";
    $("kit-cuenta").textContent = n + " de " + cajas.length + " preparados";
    $("kit-barra").style.width = Math.round(100 * n / cajas.length) + "%";
  }
  cargarCasillas();
  cajas.forEach(function (c, i) {
    c.addEventListener("change", function () {
      sinGuardar.add(i);
      try {
        sinGuardar.forEach(function (indice) {
          localStorage.setItem("kit.kit72." + indice, String(cajas[indice].checked));
          sinGuardar.delete(indice);
        });
        aviso("kit72", "");
      } catch (e) {
        aviso("kit72", "No se han guardado los cambios. Anótalos antes de cerrar esta página.");
      }
      cuenta();
    });
  });
  window.addEventListener("storage", function (evento) {
    if (evento.key === null || evento.key === "kit.kit72" || evento.key.startsWith("kit.kit72.")) {
      cargarCasillas();
      cuenta();
    }
  });
  filtro.hidden = false;
  filtro.addEventListener("click", function () {
    this.setAttribute("aria-pressed", this.getAttribute("aria-pressed") !== "true");
    cuenta();
  });
  cuenta();

  /* Mi plan */
  var campos = ["p-punto1", "p-punto2", "p-emisora", "p-canal", "p-horas", "p-contacto", "p-apoyo", "p-encargos"];
  var cambiosPlan = {};
  function mostrarPlan() {
    // Los planes de versiones anteriores guardaban todos los campos en kit.plan.
    var plan = leer("plan", {});
    try {
      campos.forEach(function (id) {
        var actual = localStorage.getItem("kit.plan." + id);
        if (actual !== null) plan[id] = actual;
      });
    } catch (e) {
      aviso("plan", "No se pudieron leer los datos. Comprueba tu copia en papel antes de hacer cambios.");
    }
    campos.forEach(function (id) {
      if (id in cambiosPlan) return;
      if (id in plan && typeof plan[id] !== "string") {
        aviso("plan", "Hay campos guardados que no se han podido leer. Revisa los espacios vacíos con tu copia en papel.");
      }
      var valor = typeof plan[id] === "string" ? plan[id] : "";
      if ($(id).value !== valor) $(id).value = valor;
    });
  }
  mostrarPlan();
  window.addEventListener("storage", function (evento) {
    if (evento.key === null || evento.key === "kit.plan" || evento.key.startsWith("kit.plan.")) {
      $("estado-borrado").textContent = "";
      mostrarPlan();
    }
  });
  campos.forEach(function (id) {
    $(id).addEventListener("input", function () {
      $("estado-borrado").textContent = "";
      cambiosPlan[id] = this.value;
      try {
        Object.keys(cambiosPlan).forEach(function (campo) {
          localStorage.setItem("kit.plan." + campo, cambiosPlan[campo]);
          delete cambiosPlan[campo];
        });
        aviso("plan", "");
      } catch (e) {
        aviso("plan", "No se han guardado los cambios. Anótalos antes de cerrar esta página.");
      }
    });
  });
  $("p-borrar").addEventListener("click", function () {
    if (!confirm("¿Borrar tu plan de este equipo? No se puede deshacer.")) return;
    try {
      localStorage.removeItem("kit.plan");
      campos.forEach(function (id) { localStorage.removeItem("kit.plan." + id); });
    } catch (e) {
      aviso("plan", "No se pudo borrar el plan. Puede quedar una copia en este navegador.");
      return;
    }
    aviso("plan", "");
    cambiosPlan = {};
    campos.forEach(function (id) { $(id).value = ""; });
    $("p-punto1").focus();
    $("estado-borrado").textContent = "Plan borrado de este navegador.";
  });

  /* Solo el botón específico incluye los datos personales en el resumen. */
  var resumen = $("resumen");
  function limpiarResumen() {
    document.body.classList.remove("con-resumen");
    resumen.textContent = "";
  }
  window.addEventListener("afterprint", limpiarResumen);
  $("plan-editor").hidden = false;
  $("plan-papel").hidden = true;
  $("imprimir-plan").hidden = false;
  function linea(tipo, texto) {
    var el = document.createElement(tipo);
    el.textContent = texto;
    resumen.appendChild(el);
  }
  $("imprimir-plan").addEventListener("click", function () {
    limpiarResumen();
    linea("h1", "USB 72H · Plan familiar");
    linea("p", "Impreso el " + new Date().toLocaleDateString("es-ES") + " · Datos personales");
    campos.forEach(function (id) {
      var campo = $(id);
      linea("p", campo.labels[0].textContent + ": " + (campo.value.trim() || "________________________"));
    });
    var seleccion = $("provincia").value;
    if (seleccion !== "") {
      linea("h2", "Radio FM · " + PROV[+seleccion].p);
      Array.from($("z-radio").children).forEach(function (emisora) {
        linea("p", emisora.textContent);
      });
    }
    linea("h2", "Kit de 72 horas · Pendiente");
    imprimirConPendientes();
  });
  $("imprimir-mochila").hidden = false;
  $("imprimir-mochila").addEventListener("click", function () {
    limpiarResumen();
    linea("h1", "Mochila de 72 horas · Por preparar");
    linea("p", new Date().toLocaleDateString("es-ES"));
    imprimirConPendientes();
  });
  function imprimirConPendientes() {
    var lista = document.createElement("ul");
    cajas.forEach(function (c) {
      if (c.checked) return;
      var li = document.createElement("li");
      li.textContent = c.labels[0].textContent;
      lista.appendChild(li);
    });
    if (lista.children.length) resumen.appendChild(lista);
    else linea("p", "Todos los elementos están marcados.");
    document.body.classList.add("con-resumen");
    try { window.print(); } catch (error) { limpiarResumen(); throw error; }
  }
})();
