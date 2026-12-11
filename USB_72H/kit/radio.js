/* USB 72H - emisoras por comunidad y provincia (listados oficiales del Ministerio, en datos/radio.js). */
(function () {
  "use strict";
  var R = window.KIT_RADIO, $ = function (id) { return document.getElementById(id); };
  if (!R) { $("r-salida").textContent = "No se han podido cargar los datos de radio."; return; }
  var porCa = {};
  R.rne_fm.concat(R.rne_om).forEach(function (e) {
    (porCa[e.ca] = porCa[e.ca] || {})[e.prov] = true;
  });
  var cas = Object.keys(porCa).sort(function (a, b) { return a.localeCompare(b, "es"); });
  $("r-ca").add(new Option("— Elige —", ""));
  cas.forEach(function (c) { $("r-ca").add(new Option(c, c)); });
  var porPotencia = function (a, b) { return (b.kw || 0) - (a.kw || 0) || a.f - b.f; };
  var num = function (e) { return e.f.toLocaleString("es-ES") + " " + e.u; };
  var fecha = function (f) { return f ? f.split("-").reverse().join("/") : "sin fecha"; };

  function tabla(titulo, nota, filas) {
    var h = document.createElement("h3"); h.textContent = titulo;
    var p = document.createElement("p"); p.className = "etiqueta"; p.textContent = nota;
    var t = document.createElement("table");
    t.innerHTML = "<thead><tr><th>Frecuencia</th><th>Repetidor</th><th>Potencia</th></tr></thead>";
    var tb = document.createElement("tbody");
    if (!filas.length) tb.innerHTML = "<tr><td colspan=\"3\">Sin datos en el listado oficial.</td></tr>";
    filas.forEach(function (e) {
      var tr = document.createElement("tr");
      [num(e), e.nombre + (e.prov ? " (" + e.prov + ")" : ""), e.kw ? e.kw.toLocaleString("es-ES") + " kW" : "—"].forEach(function (v, i) {
        var td = document.createElement("td"); td.textContent = v; if (i === 0) td.className = "num"; tr.appendChild(td);
      });
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    return [h, p, t];
  }
  function provincias() {
    var ca = $("r-ca").value, sel = $("r-prov");
    sel.innerHTML = "";
    sel.add(new Option("Todas", ""));
    if (ca) Object.keys(porCa[ca]).sort().forEach(function (p) { sel.add(new Option(p, p)); });
  }
  function pintar() {
    var ca = $("r-ca").value, prov = $("r-prov").value, out = $("r-salida");
    out.innerHTML = "";
    if (!ca) { out.innerHTML = "<p>Elige tu comunidad y tu provincia.</p>"; return; }
    try { localStorage.setItem("kit.radio", JSON.stringify([ca, prov])); } catch (e) { /* sin almacenamiento */ }
    var enZona = function (e) { return !prov || e.prov === prov; };
    var nodos = [];
    var aut = R.autonomicas[ca];
    if (aut) {
      nodos = nodos.concat(tabla("Radio pública autonómica (FM): " + aut.emisora,
        "Listado del Ministerio con fecha " + fecha(aut.fecha) + ". Puede incluir varias cadenas de la misma radio pública.",
        aut.lista.filter(enZona).sort(porPotencia)));
    } else {
      var p = document.createElement("p");
      p.textContent = "El Ministerio no publica un listado de emisoras FM autonómicas para " + ca + ".";
      nodos.push(p);
    }
    nodos = nodos.concat(tabla("RNE · Radio Nacional de España (FM)",
      "Listado del Ministerio con fecha " + fecha(R.fecha_rne_fm) + ". Ordenado de más a menos potencia.",
      R.rne_fm.filter(function (e) { return e.ca === ca && enZona(e); }).sort(porPotencia)));
    nodos = nodos.concat(tabla("RNE · onda media (AM), toda la comunidad",
      "Listado del Ministerio con fecha " + fecha(R.fecha_rne_om) + ".",
      R.rne_om.filter(function (e) { return e.ca === ca; }).sort(porPotencia)));
    nodos.forEach(function (n) { out.appendChild(n); });
  }
  $("r-ca").addEventListener("change", function () { provincias(); pintar(); });
  $("r-prov").addEventListener("change", pintar);
  // Selección inicial: #p=Provincia (desde el panel) o la última usada
  var inicial = null, m = location.hash.match(/p=([^&]+)/);
  if (m) {
    var pv = decodeURIComponent(m[1]);
    R.rne_fm.some(function (e) { if (e.prov === pv) { inicial = [e.ca, pv]; return true; } return false; });
  }
  if (!inicial) { try { inicial = JSON.parse(localStorage.getItem("kit.radio")); } catch (e) { inicial = null; } }
  if (inicial && porCa[inicial[0]]) {
    $("r-ca").value = inicial[0];
    provincias();
    $("r-prov").value = inicial[1] || "";
    pintar();
    if (m) $("escucha").scrollIntoView();
  }
})();
