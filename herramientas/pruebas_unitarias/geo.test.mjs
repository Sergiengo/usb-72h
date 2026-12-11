// Prueba de kit/geo.js con valores de referencia conocidos.
import { createRequire } from "node:module";
const g = createRequire(import.meta.url)("../../USB_72H/kit/geo.js");
let mal = 0;
const cerca = (a, b, tol, txt) => { const ok = Math.abs(a - b) <= tol; if (!ok) mal++; console.log(ok ? "OK " : "FALLO", txt, a.toFixed(3), "esperado", b); };
// Ecuador en meridiano central de la zona 31: E = 500000, N = 0
let u = g.utm(3, 0); cerca(u.e, 500000, 0.01, "UTM 0,3 E"); cerca(u.n, 0, 0.01, "UTM 0,3 N");
// Ecuador, lon 0 (zona 31): E = 166021,443 (valor de tablas UTM)
u = g.utm(0, 0); cerca(u.e, 166021.443, 0.01, "UTM 0,0 E");
// 40°N en meridiano central zona 30 (3°O): N = 0,9996 · arco de meridiano (4429529,03 m) = 4427757,22
u = g.utm(-3, 40); cerca(u.e, 500000, 0.01, "UTM 40,-3 E"); cerca(u.n, 4427757.22, 0.5, "UTM 40,-3 N");
if (u.zona !== 30 || u.banda !== "T") { mal++; console.log("FALLO zona", u.zona, u.banda); }
// 1 grado de latitud ~ 111,2 km; rumbo norte 0°, este 90°
cerca(g.distancia([0, 0], [0, 1]), 111195, 50, "distancia 1° lat");
cerca(g.rumbo([0, 0], [0, 1]), 0, 0.001, "rumbo norte");
cerca(g.rumbo([0, 0], [1, 0]), 90, 0.001, "rumbo este");
if (g.cardinal(225) !== "SO") { mal++; console.log("FALLO cardinal"); }
console.log(g.textoUtm(-0.1817, 38.9686), g.gms(38.9686, "N", "S"), g.textoDistancia(1234));
process.exit(mal ? 1 : 0);
