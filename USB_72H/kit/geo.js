/* USB 72H - cálculos de coordenadas sin red: UTM (WGS84), distancia, rumbo, grados-minutos-segundos. */
(function (global) {
  "use strict";
  var R = 6371008.8, rad = Math.PI / 180;

  // Distancia en metros (fórmula del haversine, Tierra esférica: error < 0,5 %).
  function distancia(a, b) {
    var dLat = (b[1] - a[1]) * rad, dLon = (b[0] - a[0]) * rad;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  // Rumbo inicial en grados (0 = norte geográfico, 90 = este). a y b son [lon, lat].
  function rumbo(a, b) {
    var f1 = a[1] * rad, f2 = b[1] * rad, dl = (b[0] - a[0]) * rad;
    var y = Math.sin(dl) * Math.cos(f2);
    var x = Math.cos(f1) * Math.sin(f2) - Math.sin(f1) * Math.cos(f2) * Math.cos(dl);
    return (Math.atan2(y, x) / rad + 360) % 360;
  }
  var PUNTOS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSO", "SO", "OSO", "O", "ONO", "NO", "NNO"];
  function cardinal(g) { return PUNTOS[Math.round(g / 22.5) % 16]; }

  // WGS84 -> UTM (Krüger, series de Snyder). Devuelve {zona, banda, e, n}.
  function utm(lon, lat) {
    var a = 6378137, f = 1 / 298.257223563, k0 = 0.9996;
    var zona = Math.floor((lon + 180) / 6) + 1;
    if (lat >= 56 && lat < 64 && lon >= 3 && lon < 12) zona = 32; // excepción de Noruega
    var l0 = ((zona - 1) * 6 - 180 + 3) * rad;
    var e2 = f * (2 - f), ep2 = e2 / (1 - e2);
    var p = lat * rad, l = lon * rad;
    var N = a / Math.sqrt(1 - e2 * Math.sin(p) * Math.sin(p));
    var T = Math.tan(p) * Math.tan(p), C = ep2 * Math.cos(p) * Math.cos(p), A = Math.cos(p) * (l - l0);
    var M = a * ((1 - e2 / 4 - 3 * e2 * e2 / 64 - 5 * e2 * e2 * e2 / 256) * p
      - (3 * e2 / 8 + 3 * e2 * e2 / 32 + 45 * e2 * e2 * e2 / 1024) * Math.sin(2 * p)
      + (15 * e2 * e2 / 256 + 45 * e2 * e2 * e2 / 1024) * Math.sin(4 * p)
      - (35 * e2 * e2 * e2 / 3072) * Math.sin(6 * p));
    var e = k0 * N * (A + (1 - T + C) * A * A * A / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep2) * Math.pow(A, 5) / 120) + 500000;
    var n = k0 * (M + N * Math.tan(p) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * Math.pow(A, 4) / 24
      + (61 - 58 * T + T * T + 600 * C - 330 * ep2) * Math.pow(A, 6) / 720));
    if (lat < 0) n += 10000000;
    var banda = "CDEFGHJKLMNPQRSTUVWXX".charAt(Math.max(0, Math.min(20, Math.floor((lat + 80) / 8))));
    return { zona: zona, banda: banda, e: e, n: n };
  }
  function textoUtm(lon, lat) {
    var u = utm(lon, lat);
    return u.zona + u.banda + " " + Math.round(u.e).toLocaleString("es-ES") + " E " + Math.round(u.n).toLocaleString("es-ES") + " N";
  }
  function gms(v, pos, neg) {
    var s = v < 0 ? neg : pos; v = Math.abs(v);
    var g = Math.floor(v), m = Math.floor((v - g) * 60), sec = ((v - g) * 60 - m) * 60;
    return g + "° " + m + "′ " + sec.toFixed(1) + "″ " + s;
  }
  function textoDistancia(m) { return m < 1000 ? Math.round(m) + " m" : (m / 1000).toFixed(m < 10000 ? 2 : 1).replace(".", ",") + " km"; }

  var limitesVisor = [[-22, 25], [8, 46]];
  function dentroDelVisor(lon, lat) {
    return lon >= limitesVisor[0][0] && lon <= limitesVisor[1][0] &&
      lat >= limitesVisor[0][1] && lat <= limitesVisor[1][1];
  }
  var geo = { limitesVisor: limitesVisor, dentroDelVisor: dentroDelVisor, distancia: distancia, rumbo: rumbo, cardinal: cardinal, utm: utm, textoUtm: textoUtm, gms: gms, textoDistancia: textoDistancia };
  global.kitGeo = geo;
  if (typeof module !== "undefined") module.exports = geo;
})(typeof window !== "undefined" ? window : globalThis);
