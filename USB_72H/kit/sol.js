/* Salida y puesta de sol aproximadas (algoritmo de NOAA, error típico de 1-2 minutos).
   Sin red. Devuelve instantes como objetos Date. */
(function (global) {
  "use strict";
  var rad = Math.PI / 180;
  function sol(lat, lon, fecha, zonaHoraria, dias = 0) {
    // Mediodía UTC del día pedido
    var d = Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + dias, 12);
    if (zonaHoraria) {
      var partes = new Intl.DateTimeFormat("es-ES", {
        timeZone: zonaHoraria, year: "numeric", month: "numeric", day: "numeric"
      }).formatToParts(fecha);
      var civil = {};
      partes.forEach(function (parte) { civil[parte.type] = parte.value; });
      d = Date.UTC(+civil.year, +civil.month - 1, +civil.day + dias, 12);
    }
    var n = Math.round((d / 864e5) - 10957.5); // días desde J2000
    var jStar = n - lon / 360;
    var M = (357.5291 + 0.98560028 * jStar) % 360;
    var C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
    var lambda = (M + C + 180 + 102.9372) % 360;
    var jTransit = 2451545 + jStar + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * lambda * rad);
    var dec = Math.asin(Math.sin(lambda * rad) * Math.sin(23.4397 * rad));
    var cosH = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec));
    if (cosH > 1 || cosH < -1) return null; // noche o día polar
    var H = Math.acos(cosH) / rad;
    var aFecha = function (j) { return new Date((j - 2440587.5) * 864e5); };
    return { salida: aFecha(jTransit - H / 360), puesta: aFecha(jTransit + H / 360), mediodia: aFecha(jTransit) };
  }
  global.kitSol = sol;
  global.kitSolLocal = function (lat, lon, zona, ahora, dias = 0) {
    var horas = sol(lat, lon, ahora, zona, dias);
    if (!horas) return null;
    var reloj = new Intl.DateTimeFormat("es-ES", { timeZone: zona, hour: "2-digit", minute: "2-digit" });
    var minutos = Math.max(0, Math.round((horas.puesta - ahora) / 60000));
    return {
      salida: reloj.format(horas.salida),
      puesta: reloj.format(horas.puesta),
      fecha: dias ? horas.mediodia.toLocaleDateString("es-ES", { timeZone: zona, day: "numeric", month: "long" }) : "",
      luz: dias ? "" : ahora < horas.salida ? "Aún no ha salido el sol." : ahora >= horas.puesta ? "El sol ya se ha puesto." :
        "Hasta la puesta de sol: " + Math.floor(minutos / 60) + " h " + minutos % 60 + " min."
    };
  };
  global.kitSolProvincia = function (provincia, ahora, dias = 0) {
    var zona = provincia.ca === "Canarias" ? "Atlantic/Canary" : "Europe/Madrid";
    return global.kitSolLocal(provincia.lat, provincia.lon, zona, ahora, dias);
  };
  if (typeof module !== "undefined") module.exports = sol;
})(typeof window !== "undefined" ? window : globalThis);
