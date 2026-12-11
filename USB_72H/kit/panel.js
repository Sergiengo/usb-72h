/* USB 72H - panel principal. Sin red. Guarda datos solo en este navegador (localStorage). */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var guardar = function (k, v) { try { localStorage.setItem("kit." + k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } };
  var leer = function (k, d) { try { var v = localStorage.getItem("kit." + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  var hm = function (d) { return d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }); };

  /* Reloj y estado */
  function tic() {
    var a = new Date();
    $("reloj").textContent = hm(a);
    $("fecha").textContent = a.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    $("b-red").innerHTML = navigator.onLine ? 'Red del equipo: <span class="ok">activa</span> (no garantiza internet)' : 'Red del equipo: <span class="mal">sin conexión</span>';
  }
  tic();
  setInterval(tic, 15000);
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
  function zona() {
    var i = $("provincia").value;
    guardar("provincia", i);
    $("zona").hidden = i === "";
    $("zona-vacia").hidden = i !== "";
    if (i === "") return;
    var p = PROV[+i];
    $("z-capital").textContent = p.cap;
    var s = window.kitSol ? window.kitSol(p.lat, p.lon, new Date()) : null;
    if (s) {
      $("z-sale").textContent = hm(s.salida);
      $("z-pone").textContent = hm(s.puesta);
      var queda = (s.puesta - new Date()) / 36e5;
      $("z-luz").textContent = queda > 0 && new Date() > s.salida
        ? "Quedan unas " + Math.floor(queda) + " h " + Math.round((queda % 1) * 60) + " min de luz."
        : "Ahora es de noche.";
    }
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
    }
    function linea(quien, e) {
      var li = document.createElement("li");
      li.textContent = e.f.toLocaleString("es-ES") + " " + e.u + " · " + quien + " · repetidor " + e.nombre;
      lista.appendChild(li);
    }
    $("z-radio-mas").href = "kit/radio.html#p=" + encodeURIComponent(p.p);
    $("z-mapa").href = "kit/mapas.html#12/" + p.lat.toFixed(4) + "/" + p.lon.toFixed(4);
  }
  $("provincia").value = leer("provincia", "");
  $("provincia").addEventListener("change", zona);
  zona();

  /* Kit 72 h */
  var cajas = document.querySelectorAll("#kit-lista input");
  var marcado = leer("kit72", []);
  function cuenta() {
    var n = 0, est = [];
    cajas.forEach(function (c, i) { est[i] = c.checked; if (c.checked) n++; });
    guardar("kit72", est);
    $("kit-cuenta").textContent = n + " de " + cajas.length + " preparados";
    $("kit-barra").style.width = Math.round(100 * n / cajas.length) + "%";
  }
  cajas.forEach(function (c, i) { c.checked = !!marcado[i]; c.addEventListener("change", cuenta); });
  cuenta();

  /* Mi plan */
  var campos = ["p-punto1", "p-punto2", "p-canal", "p-horas", "p-contacto"];
  var plan = leer("plan", {});
  campos.forEach(function (id) {
    $(id).value = plan[id] || "";
    $(id).addEventListener("input", function () { plan[id] = this.value; guardar("plan", plan); });
  });
  $("p-borrar").addEventListener("click", function () {
    if (!confirm("¿Borrar tu plan de este equipo? No se puede deshacer.")) return;
    plan = {};
    campos.forEach(function (id) { $(id).value = ""; });
    guardar("plan", plan);
  });
})();
