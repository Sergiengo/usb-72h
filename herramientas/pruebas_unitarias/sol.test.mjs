// Prueba de kit/sol.js con valores conocidos para Madrid (hora oficial de España).
import { createRequire } from "node:module";
const sol = createRequire(import.meta.url)("../../USB_72H/kit/sol.js");
const hm = (d) => d.toLocaleTimeString("es-ES", { timeZone: "Europe/Madrid", hour: "2-digit", minute: "2-digit" });
const casos = [
  // [fecha, salida esperada, puesta esperada] (Madrid, valores habituales de tablas astronómicas)
  [new Date(2026, 5, 21), "06:44", "21:48"],
  [new Date(2026, 11, 11), "08:28", "17:49"],
];
let mal = 0;
for (const [f, s, p] of casos) {
  const r = sol(40.4168, -3.7038, f);
  const dif = (a, b) => Math.abs((+a.slice(0, 2) * 60 + +a.slice(3)) - (+b.slice(0, 2) * 60 + +b.slice(3)));
  const ok = dif(hm(r.salida), s) <= 3 && dif(hm(r.puesta), p) <= 3;
  if (!ok) mal++;
  console.log(f.toDateString(), hm(r.salida), hm(r.puesta), ok ? "OK" : `FALLO (esperado ${s} ${p})`);
}
process.exit(mal ? 1 : 0);
