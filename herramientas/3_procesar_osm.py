"""Convierte los JSON de Overpass en:
  - indice.js      (búsqueda local por nombre, municipio y categoría)
  - callejero.html (mapa de Gandia con cuadrícula + índices, para imprimir y PDF)
  - safor.svg / gandia.svg (mapas vectoriales sin conexión)

Uso: python -I 3_procesar_osm.py CARPETA_OSM CARPETA_PAQUETE [FECHA_DATOS]
Datos (c) colaboradores de OpenStreetMap, ODbL 1.0.
"""
import html
import json
import math
import sys
from collections import defaultdict
from datetime import datetime
from pathlib import Path

GANDIA = dict(s=38.935, w=-0.225, n=39.015, e=-0.135)
COLS = "ABCDEFGH"
FILAS = 8

ALIMENTACION = {
    "supermarket": "Supermercado", "convenience": "Tienda de alimentación",
    "greengrocer": "Frutería", "bakery": "Panadería", "butcher": "Carnicería",
    "general": "Tienda general", "deli": "Charcutería", "frozen_food": "Congelados",
    "seafood": "Pescadería", "dairy": "Lácteos", "pastry": "Pastelería",
    "health_food": "Dietética", "farm": "Venta directa de granja", "food": "Alimentación",
}
SANITARIO = {
    "hospital": "Hospital", "clinic": "Clínica o centro de salud",
    "doctors": "Consulta médica", "centre": "Centro sanitario", "doctor": "Consulta médica",
}
CAT_NOMBRE = {
    "alimentacion": "Comercio de alimentación",
    "farmacia": "Farmacia",
    "sanitario": "Centro sanitario",
    "agua": "Fuente de agua potable (según OSM)",
    "calle": "Calle",
}


def cargar(p):
    return json.loads(Path(p).read_text(encoding="utf-8"))["elements"]


def municipios(carpeta):
    """Devuelve [(nombre, segmentos, bbox)] solo de municipios con geometría completa."""
    res, recortados = [], []
    for r in cargar(carpeta / "municipios.json"):
        nombre = r["tags"].get("name", "?")
        segs, completo = [], True
        for m in r["members"]:
            if m["type"] != "way" or m.get("role") not in ("outer", "inner"):
                continue
            g = m.get("geometry") or []
            if any(p is None for p in g) or not g:
                completo = False
                break
            segs += [((a["lon"], a["lat"]), (b["lon"], b["lat"])) for a, b in zip(g, g[1:])]
        if completo and segs:
            b = r["bounds"]
            res.append((nombre, segs, (b["minlon"], b["minlat"], b["maxlon"], b["maxlat"])))
        else:
            recortados.append(nombre)
    return res, recortados


def dentro(lon, lat, segs):
    c = False
    for (x1, y1), (x2, y2) in segs:
        if (y1 > lat) != (y2 > lat):
            x = x1 + (lat - y1) * (x2 - x1) / (y2 - y1)
            if x > lon:
                c = not c
    return c


def municipio_de(lon, lat, munis):
    for nombre, segs, (x0, y0, x1, y1) in munis:
        if x0 <= lon <= x1 and y0 <= lat <= y1 and dentro(lon, lat, segs):
            return nombre
    return None


def celda(lat, lon):
    g = GANDIA
    if not (g["s"] <= lat <= g["n"] and g["w"] <= lon <= g["e"]):
        return ""
    c = int((lon - g["w"]) / (g["e"] - g["w"]) * len(COLS))
    f = int((g["n"] - lat) / (g["n"] - g["s"]) * FILAS)
    return f"{COLS[min(c, len(COLS) - 1)]}{min(f, FILAS - 1) + 1}"


def coord(e):
    if "lat" in e:
        return e["lat"], e["lon"]
    if "center" in e:
        return e["center"]["lat"], e["center"]["lon"]
    return None


def clasificar(t):
    if t.get("amenity") == "pharmacy":
        return "farmacia", "Farmacia"
    if t.get("amenity") in SANITARIO:
        return "sanitario", SANITARIO[t["amenity"]]
    if t.get("healthcare") in SANITARIO:
        return "sanitario", SANITARIO[t["healthcare"]]
    if t.get("shop") in ALIMENTACION:
        return "alimentacion", ALIMENTACION[t["shop"]]
    es_fuente = (t.get("amenity") in ("drinking_water", "fountain", "water_point")
                 or t.get("man_made") == "water_tap")
    if es_fuente and t.get("drinking_water", "yes") == "yes":
        if t.get("amenity") == "drinking_water" or t.get("drinking_water") == "yes":
            return "agua", "Fuente de agua potable (según OSM)"
    return None, None


def procesar(carpeta, salida, fecha):
    munis, recortados = municipios(carpeta)
    items, vistos = [], set()
    for e in cargar(carpeta / "poi.json"):
        t = e.get("tags", {})
        cat, sub = clasificar(t)
        pc = coord(e)
        if not cat or not pc:
            continue
        lat, lon = pc
        mun = municipio_de(lon, lat, munis)
        if not mun:
            continue
        nombre = t.get("name") or sub
        clave = (nombre, cat, round(lat, 4), round(lon, 4))
        if clave in vistos:
            continue
        vistos.add(clave)
        direccion = " ".join(x for x in (t.get("addr:street"), t.get("addr:housenumber")) if x)
        items.append([nombre, cat, sub, mun, round(lat, 5), round(lon, 5), celda(lat, lon), direccion])

    calles = defaultdict(list)
    for e in cargar(carpeta / "calles.json"):
        pc = coord(e)
        if not pc:
            continue
        mun = municipio_de(pc[1], pc[0], munis)
        if mun:
            calles[(e["tags"]["name"], mun)].append(pc)
    for (nombre, mun), pts in calles.items():
        lat = sum(p[0] for p in pts) / len(pts)
        lon = sum(p[1] for p in pts) / len(pts)
        celdas = sorted({celda(*p) for p in pts} - {""})
        items.append([nombre, "calle", "Calle", mun, round(lat, 5), round(lon, 5), " ".join(celdas), ""])

    # Puntos sin dirección: añade la calle con nombre más cercana (máx. ~300 m), del mismo municipio.
    calles_lista = [i for i in items if i[1] == "calle"]
    for it in items:
        if it[1] == "calle" or it[7]:
            continue
        mejor, dmin = None, 0.003 ** 2
        for c in calles_lista:
            if c[3] != it[3]:
                continue
            d = (c[4] - it[4]) ** 2 + ((c[5] - it[5]) * 0.78) ** 2
            if d < dmin:
                mejor, dmin = c[0], d
        if mejor:
            it[7] = "cerca de " + mejor

    items.sort(key=lambda i: (i[1], i[3], i[0].lower()))
    datos = {
        "paquete": "Gandia, la Safor y alrededores",
        "fecha_datos": fecha,
        "fuente": "OpenStreetMap (Overpass API)",
        "licencia": "ODbL 1.0 - (c) colaboradores de OpenStreetMap",
        "categorias": CAT_NOMBRE,
        "cuadricula": {"bbox": GANDIA, "columnas": COLS, "filas": FILAS},
        "municipios": sorted({i[3] for i in items}),
        "campos": ["nombre", "categoria", "tipo", "municipio", "lat", "lon", "cuadricula_gandia", "direccion"],
        "items": items,
    }
    salida.mkdir(parents=True, exist_ok=True)
    (salida / "indice.js").write_text(
        "// Generado por herramientas/3_procesar_osm.py. Datos (c) colaboradores de OpenStreetMap, ODbL 1.0.\n"
        "window.KIT_INDICE = " + json.dumps(datos, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8")
    print("items", len(items), "municipios", len(datos["municipios"]), "excluidos (recortados):", len(recortados))
    return datos, munis


# ---------- Mapas SVG ----------

def proyector(b, ancho):
    k = math.cos(math.radians((b["s"] + b["n"]) / 2))
    alto = ancho * (b["n"] - b["s"]) / ((b["e"] - b["w"]) * k)

    def p(lat, lon):
        return ((lon - b["w"]) / (b["e"] - b["w"]) * ancho, (b["n"] - lat) / (b["n"] - b["s"]) * alto)
    return p, alto


ESTILO_VIA = {  # tipo: (grosor, color)
    "motorway": (5, "#b33"), "trunk": (4.5, "#b33"), "primary": (4, "#d66"),
    "secondary": (3.2, "#e90"), "tertiary": (2.6, "#555"), "residential": (1.4, "#555"),
    "unclassified": (1.4, "#555"), "living_street": (1.2, "#555"), "pedestrian": (1.2, "#777"),
    "service": (0.6, "#999"), "track": (0.6, "#a87"), "motorway_link": (2, "#b33"),
    "trunk_link": (2, "#b33"), "primary_link": (2, "#d66"), "secondary_link": (2, "#e90"),
}


def linea(geom, p):
    pts = [p(g["lat"], g["lon"]) for g in geom if g]
    return " ".join(f"{x:.1f},{y:.1f}" for x, y in pts)


def svg_gandia(carpeta, items):
    b = GANDIA
    W = 1000
    p, H = proyector(b, W)
    capas = defaultdict(list)
    for e in cargar(carpeta / "gandia_geom.json"):
        t = e.get("tags", {})
        g = e.get("geometry")
        if not g:
            continue
        if t.get("natural") == "coastline":
            capas["costa"].append(f'<polyline points="{linea(g, p)}" class="costa"/>')
        elif t.get("waterway"):
            capas["agua"].append(f'<polyline points="{linea(g, p)}" class="rio"/>')
        elif t.get("railway"):
            capas["tren"].append(f'<polyline points="{linea(g, p)}" class="tren"/>')
        elif t.get("highway") in ESTILO_VIA:
            w, c = ESTILO_VIA[t["highway"]]
            capas[f"via{w:04.1f}"].append(
                f'<polyline points="{linea(g, p)}" stroke="{c}" stroke-width="{w}"/>')
    partes = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H:.0f}" class="mapa-svg" role="img" '
              f'aria-label="Mapa de Gandia con cuadrícula">',
              '<style>polyline{fill:none;stroke-linecap:round;stroke-linejoin:round}'
              '.costa{stroke:#06c;stroke-width:3}.rio{stroke:#39f;stroke-width:2.5}'
              '.tren{stroke:#000;stroke-width:2;stroke-dasharray:6 4}'
              '.rej{stroke:#000;stroke-width:1;stroke-dasharray:2 4;fill:none}'
              '.rotulo{font:bold 22px sans-serif;fill:#000}</style>',
              f'<rect width="{W}" height="{H:.0f}" fill="#fff"/>']
    for k in ["costa", "agua"] + sorted(c for c in capas if c.startswith("via")) + ["tren"]:
        partes += capas.get(k, [])
    # puntos útiles
    simb = {"farmacia": ("#080", "+"), "sanitario": ("#c00", "H"), "agua": ("#06c", "A")}
    for it in items:
        if it[1] in simb and it[6]:
            x, y = p(it[4], it[5])
            c, s = simb[it[1]]
            partes.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="7" fill="{c}" stroke="#fff" stroke-width="1.5"/>'
                          f'<text x="{x:.1f}" y="{y + 4:.1f}" font-size="10" font-weight="bold" fill="#fff" '
                          f'text-anchor="middle" font-family="sans-serif">{s}</text>')
    # cuadrícula
    for i in range(1, len(COLS)):
        x = W * i / len(COLS)
        partes.append(f'<line x1="{x:.1f}" y1="0" x2="{x:.1f}" y2="{H:.0f}" class="rej"/>')
    for j in range(1, FILAS):
        y = H * j / FILAS
        partes.append(f'<line x1="0" y1="{y:.1f}" x2="{W}" y2="{y:.1f}" class="rej"/>')
    for i, c in enumerate(COLS):
        for j in range(FILAS):
            partes.append(f'<text x="{W * i / len(COLS) + 6:.1f}" y="{H * j / FILAS + 24:.1f}" class="rotulo" '
                          f'opacity="0.55">{c}{j + 1}</text>')
    partes.append(f'<rect width="{W}" height="{H:.0f}" fill="none" stroke="#000" stroke-width="3"/>')
    # norte y escala
    km = W / ((b["e"] - b["w"]) * 111.32 * math.cos(math.radians((b["s"] + b["n"]) / 2)))
    partes.append(f'<g transform="translate({W - 60},{H - 110})"><polygon points="20,0 32,36 20,28 8,36" fill="#000"/>'
                  f'<text x="20" y="60" text-anchor="middle" class="rotulo">N</text></g>')
    partes.append(f'<g transform="translate(30,{H - 40})"><rect width="{km:.1f}" height="10" fill="#000"/>'
                  f'<text x="0" y="-8" font-size="18" font-family="sans-serif">1 km</text></g>')
    partes.append("</svg>")
    return "\n".join(partes), H


def svg_safor(carpeta, munis):
    b = dict(s=38.82, w=-0.42, n=39.18, e=-0.02)
    W = 1000
    p, H = proyector(b, W)
    partes = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H:.0f}" class="mapa-svg" role="img" '
              f'aria-label="Mapa general de la Safor">',
              '<style>polyline{fill:none;stroke-linecap:round}.lim{stroke:#888;stroke-width:1.2}'
              '.t{font:13px sans-serif;fill:#000;paint-order:stroke;stroke:#fff;stroke-width:3px}'
              '.g{font:bold 15px sans-serif}</style>',
              f'<rect width="{W}" height="{H:.0f}" fill="#fff"/>']
    for nombre, segs, _ in munis:
        for (x1, y1), (x2, y2) in segs:
            a, c = p(y1, x1), p(y2, x2)
            partes.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{c[0]:.1f}" y2="{c[1]:.1f}" class="lim" stroke="#999"/>')
    for e in cargar(carpeta / "safor_general.json"):
        t = e.get("tags", {})
        if e["type"] == "way" and e.get("geometry"):
            w, c = ESTILO_VIA.get(t.get("highway"), (1, "#555"))
            partes.append(f'<polyline points="{linea(e["geometry"], p)}" stroke="{c}" stroke-width="{w * 0.7:.1f}"/>')
    for e in cargar(carpeta / "safor_general.json"):
        t = e.get("tags", {})
        if e["type"] == "node" and t.get("name"):
            x, y = p(e["lat"], e["lon"])
            g = " g" if t.get("place") in ("city", "town") else ""
            partes.append(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="3" fill="#000"/>'
                          f'<text x="{x + 5:.1f}" y="{y - 4:.1f}" class="t{g}">{html.escape(t["name"])}</text>')
    gp1, gp2 = p(GANDIA["n"], GANDIA["w"]), p(GANDIA["s"], GANDIA["e"])
    partes.append(f'<rect x="{gp1[0]:.1f}" y="{gp1[1]:.1f}" width="{gp2[0] - gp1[0]:.1f}" height="{gp2[1] - gp1[1]:.1f}" '
                  f'fill="none" stroke="#c00" stroke-width="3" stroke-dasharray="8 4"/>')
    partes.append(f'<rect width="{W}" height="{H:.0f}" fill="none" stroke="#000" stroke-width="3"/>')
    partes.append("</svg>")
    return "\n".join(partes)


def callejero_html(datos, svg_g, svg_s):
    it = datos["items"]
    e = html.escape
    calles_g = sorted((i for i in it if i[1] == "calle" and i[3] == "Gandia" and i[6]), key=lambda i: i[0].lower())
    utiles = [i for i in it if i[1] != "calle"]
    por_mun = defaultdict(list)
    for i in utiles:
        por_mun[i[3]].append(i)
    filas_calles = "".join(f"<p><span>{e(i[0])}</span> <b>{e(i[6])}</b></p>" for i in calles_g)
    bloques = []
    for mun in sorted(por_mun):
        filas = "".join(
            f"<tr><td>{e(CAT_NOMBRE[i[1]])}</td><td>{e(i[0])}</td><td>{e(i[7])}</td><td>{e(i[6])}</td></tr>"
            for i in sorted(por_mun[mun], key=lambda i: (i[1], i[0].lower())))
        bloques.append(f'<h3>{e(mun)}</h3><table class="indice"><thead><tr><th>Categoría</th><th>Nombre</th>'
                       f'<th>Dirección o referencia</th><th>Cuadro</th></tr></thead><tbody>{filas}</tbody></table>')
    return f"""<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Callejero de Gandia y puntos útiles de la Safor</title>
<link rel="stylesheet" href="../../kit/estilo.css">
<style>.lista-calles{{columns:2;column-gap:1.5rem;font-size:0.8rem}}.lista-calles p{{margin:0;break-inside:avoid;border-bottom:1px dotted #888}}
.lista-calles b{{float:right;padding-left:0.5rem}}@media print{{.lista-calles{{font-size:8pt}}}}</style>
</head><body class="impresion">
<a class="saltar" href="#contenido">Saltar al contenido</a>
<nav class="migas no-imprimir"><a href="../../EMPIEZA_AQUI.html">Inicio</a> › <a href="../../kit/mapas.html">Mapas</a> › Callejero</nav>
<main id="contenido">
<nav class="no-imprimir" aria-label="Secciones del callejero"><a href="#cuadricula">Mapa con cuadrícula</a> · <a href="#calles">Índice de calles</a> · <a href="#municipios">Puntos por municipio</a></nav>
<section class="hoja">
<h1>Gandia y la Safor: mapa general</h1>
<p class="aviso"><strong>Aviso.</strong> Este mapa no muestra refugios ni puntos oficiales. Las tiendas no son puntos de ayuda. No supongas que un lugar está abierto o es seguro durante una emergencia. Sigue las instrucciones de las autoridades.</p>
{svg_s}
<p class="pie-mapa">El rectángulo rojo es la zona del mapa de Gandia. Datos: © colaboradores de OpenStreetMap, licencia ODbL 1.0. Fecha de los datos: {e(datos['fecha_datos'])}.</p>
</section>
<section class="hoja">
<h1 id="cuadricula">Gandia: mapa con cuadrícula</h1>
<p class="leyenda"><span class="ley" style="background:#080">+</span> Farmacia &nbsp; <span class="ley" style="background:#c00">H</span> Centro sanitario &nbsp; <span class="ley" style="background:#06c">A</span> Fuente que consta como potable en OSM &nbsp; Línea discontinua negra: tren.</p>
{svg_g}
<p class="pie-mapa">Busca el cuadro (por ejemplo, C4) en los índices. Datos: © colaboradores de OpenStreetMap, ODbL 1.0. Fecha: {e(datos['fecha_datos'])}.</p>
</section>
<section class="hoja">
<h2 id="calles">Índice de calles de Gandia</h2>
<p class="no-imprimir">Busca el nombre con Ctrl+F, anota su cuadro y abre el <a href="#cuadricula">mapa con cuadrícula</a>.</p>
<p>Una calle puede ocupar varios cuadros.</p>
<div class="lista-calles">{filas_calles}</div>
</section>
<section class="hoja">
<h2 id="municipios">Puntos útiles por municipio</h2>
<p class="aviso">Las farmacias, los centros sanitarios y las tiendas pueden estar cerrados. Una fuente marcada como potable en OpenStreetMap puede no funcionar o no ser segura después de una inundación. Comprueba los avisos de tu ayuntamiento.</p>
{''.join(bloques)}
</section>
<footer class="pie"><p>Fecha de los datos de OpenStreetMap: {e(datos['fecha_datos'])}. © colaboradores de OpenStreetMap, ODbL 1.0 (openstreetmap.org/copyright).</p></footer>
</main></body></html>
"""


def fecha_de_extractos(carpeta):
    fechas = []
    for nombre in ("municipios", "poi", "calles", "gandia_geom", "safor_general"):
        archivo = carpeta / (nombre + ".json")
        datos = json.loads(archivo.read_bytes())
        marca = (datos.get("osm3s") or {}).get("timestamp_osm_base")
        try:
            fechas.append(datetime.fromisoformat(marca).date())
        except (TypeError, ValueError):
            raise ValueError(f"{archivo.name} carece de fecha OSM válida. Indica FECHA_DATOS si la conoces.") from None
    primera, ultima = min(fechas).isoformat(), max(fechas).isoformat()
    return primera if primera == ultima else f"{primera} a {ultima}"


def main():
    carpeta, salida = Path(sys.argv[1]), Path(sys.argv[2])
    fecha = sys.argv[3] if len(sys.argv) > 3 else fecha_de_extractos(carpeta)
    datos, munis = procesar(carpeta, salida, fecha)
    svg_g, _ = svg_gandia(carpeta, datos["items"])
    svg_s = svg_safor(carpeta, munis)
    (salida / "gandia.svg").write_text(svg_g, encoding="utf-8")
    (salida / "safor.svg").write_text(svg_s, encoding="utf-8")
    (salida / "callejero.html").write_text(callejero_html(datos, svg_g, svg_s), encoding="utf-8")
    cnt = defaultdict(int)
    for i in datos["items"]:
        cnt[i[1]] += 1
    print(dict(cnt))


if __name__ == "__main__":
    main()
