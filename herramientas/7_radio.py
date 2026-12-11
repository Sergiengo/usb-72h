"""Frecuencias oficiales de radio (Ministerio para la Transformación Digital) -> datos del kit.

Uso: python -I 7_radio.py CARPETA_DESCARGA SALIDA_JS
Descarga (si faltan) los listados oficiales XLSX/PDF de FM de RNE y de
las emisoras autonómicas, los lee y escribe SALIDA_JS (window.KIT_RADIO) y radio-fm.txt en la misma carpeta.
Lee XLSX con zipfile (sin dependencias). Aragón y Castilla-La Mancha solo tienen
.xls antiguo: se leen del PDF con pypdf (variable PYPDF_DIR = carpeta con pypdf).
"""
import json
import os
import re
import sys
import urllib.request
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

BASE = ("https://digital.gob.es/content/dam/portal-mtdfp/avance-digital/"
        "telecomunicacion-e-infraestructuras-digitales/areas_interes/espectro-radioelectrico/")
PAGINA_FM = ("https://digital.gob.es/telecomunicaciones-infraestructuras-digitales/areas-interes/"
             "espectro-radioelectrico/servicio-radiodifusion-sonora-tv/estaciones-radiodifusion-fm/")
RNE_FM = "radiodifusion-fm/documents/fm-rne/EmisorasFMdeRadioNacionaldeEspana.xlsx"
A = "radiodifusion-fm/fmautonomico/"
# comunidad -> (archivo oficial, emisora pública autonómica)
AUTONOMICAS = {
    "Andalucía": (A + "EmisorasFMautonomicasdeAndalucia.xlsx", "Canal Sur Radio"),
    "Aragón": (A + "emisorasfmautonomicasdearagon.pdf", "Aragón Radio"),
    "Asturias": (A + "emisorasfmautonomicasdeasturias.xlsx", "RTPA Radio"),
    "Illes Balears": (A + "emisorasfmautonomicasdebalears.xlsx", "IB3 Ràdio"),
    "Canarias": (A + "emisorasfmautonomicasdecanarias1.xlsx", "Canarias Radio"),
    "Castilla-La Mancha": (A + "emisorasfmautonomicasdecastillalamancha.pdf", "Radio Castilla-La Mancha"),
    "Cataluña": (A + "EmisorasFMautonomicasdeCataluna1.xlsx", "Catalunya Ràdio y otras cadenas de la CCMA"),
    "Extremadura": (A + "emisorasfmautonomicasdeextremadura.xlsx", "Canal Extremadura Radio"),
    "Galicia": (A + "EmisorasFMautonomicasdeGalicia.xlsx", "Radio Galega"),
    "Comunidad de Madrid": (A + "emisorasfmautonomicasdemadrid.xlsx", "Onda Madrid"),
    "Región de Murcia": (A + "emisorasfmautonomicasdemurcia.xlsx", "Onda Regional de Murcia"),
    "País Vasco": (A + "emisorasfmautonomicasdelpaisvasco.xlsx", "EITB (Radio Euskadi, Euskadi Irratia y otras)"),
    "Comunitat Valenciana": (A + "emisorasfmautonomicasvalencianas.xlsx", "À Punt Ràdio"),
}
# Nombres del Ministerio -> nombres cortos del kit
CA = {"Asturias (Principado de)": "Asturias", "Balears (Illes)": "Illes Balears",
      "Castilla - La Mancha": "Castilla-La Mancha", "Madrid (Comunidad de)": "Comunidad de Madrid",
      "Murcia (Región de)": "Región de Murcia", "Navarra (Comunidad Foral de)": "Navarra",
      "Rioja (La)": "La Rioja", "Ceuta (Ciudad Autónoma de)": "Ceuta",
      "Melilla (Ciudad Autónoma de)": "Melilla"}
NS = "{*}"  # sirve para OOXML normal y "strict" (Cataluña)
FREQ = re.compile(r"(\d+(?:[.,]\d+)?)\s*(MHz|kHz)", re.I)
POT = re.compile(r"(\d+(?:[.,]\d+)?)\s*kW", re.I)


def bajar(rel: str, carpeta: Path) -> Path:
    f = carpeta / Path(rel).name
    if not f.exists():
        req = urllib.request.Request(BASE + rel, headers={"User-Agent": "Mozilla/5.0"})
        f.write_bytes(urllib.request.urlopen(req, timeout=120).read())
    return f


def filas_xlsx(f: Path):
    z = zipfile.ZipFile(f)
    ss = []
    if "xl/sharedStrings.xml" in z.namelist():
        for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall(".//" + NS + "si"):
            ss.append("".join(t.text or "" for t in si.findall(".//" + NS + "t")))
    for hoja in sorted(n for n in z.namelist() if n.startswith("xl/worksheets/sheet")):
        for r in ET.fromstring(z.read(hoja)).findall(".//" + NS + "row"):
            fila = []
            for c in r.findall(".//" + NS + "c"):
                v = c.find(NS + "v")
                val = (ss[int(v.text)] if c.get("t") == "s" else v.text) if v is not None else ""
                fila.append((val or "").strip())
            yield fila


def fecha_xlsx(f: Path) -> str:
    m = re.search(rb"<dcterms:modified[^>]*>(\d{4}-\d\d-\d\d)", zipfile.ZipFile(f).read("docProps/core.xml"))
    return m.group(1).decode() if m else ""


def parsear_fila(celdas: list[str], con_ca: bool) -> dict | None:
    linea = " | ".join(celdas)
    m = FREQ.search(linea)
    if not m:
        return None
    # Celdas anteriores a la frecuencia: [CA,] provincia, nombre
    idx = next(i for i, c in enumerate(celdas) if FREQ.search(c))
    previas = celdas[:idx]
    if len(previas) < (3 if con_ca else 2):
        return None
    p = POT.search(" ".join(celdas[idx + 1:]))
    d = {"prov": previas[-2], "nombre": previas[-1].title(),
         "f": float(m.group(1).replace(",", ".")), "u": m.group(2).replace("khz", "kHz").replace("mhz", "MHz"),
         "kw": float(p.group(1).replace(",", ".")) if p else None}
    if con_ca:
        d["ca"] = CA.get(previas[0], previas[0])
    return d


def filas_pdf(f: Path):
    sys.path.insert(0, os.environ.get("PYPDF_DIR", ""))
    from pypdf import PdfReader  # noqa: PLC0415
    r = PdfReader(str(f))
    fecha = str(r.metadata.get("/ModDate", ""))[2:10]
    fecha = f"{fecha[:4]}-{fecha[4:6]}-{fecha[6:8]}" if fecha else ""
    out = []
    for pag in r.pages:
        for ln in pag.extract_text().splitlines():
            m = FREQ.search(ln)
            if not m:
                continue
            antes = ln[:m.start()].strip().split()
            # La provincia es la primera palabra, salvo "Ciudad Real"
            n = 2 if antes[:2] == ["Ciudad", "Real"] else 1
            out.append([" ".join(antes[:n]), " ".join(antes[n:]), ln[m.start():]])
    return out, fecha


def escribir_radio_txt(datos: dict, salida: Path) -> None:
    provincias = {}

    def agregar(emisora, registros):
        for estacion in registros:
            provincia = estacion["prov"]
            provincias.setdefault(provincia, []).append((emisora, estacion["nombre"], estacion["f"]))

    agregar("RNE", datos["rne_fm"])
    for red in datos["autonomicas"].values():
        agregar(red["emisora"], red["lista"])

    lineas = [
        "RADIO FM · ESPAÑA",
        "Busca tu provincia o el nombre del repetidor con Ctrl+F.",
        "Prueba la frecuencia en tu radio y anota en papel la que recibas mejor.",
        "Los listados de RNE agrupan varias cadenas. La cobertura depende del lugar.",
        "",
        "Fuente: listados de FM del Ministerio para la Transformación Digital.",
        "Fecha de consulta: " + datos["consultado"],
        "Detalles y fechas de los listados: kit/radio.html.",
    ]
    for provincia, estaciones in sorted(provincias.items()):
        lineas.extend(["", "Provincia: " + provincia])
        for emisora, repetidor, frecuencia in sorted(estaciones):
            dial = str(frecuencia).replace(".", ",").removesuffix(",0")
            lineas.append(f"  {dial} MHz · {emisora} · {repetidor}")
    salida.write_text("\n".join(lineas) + "\n", encoding="utf-8-sig")

def main(carpeta: Path, salida: Path) -> None:
    carpeta.mkdir(parents=True, exist_ok=True)
    datos = {"consultado": "2026-12-11", "pagina_fm": PAGINA_FM,
             "rne_fm": [], "autonomicas": {}}
    f = bajar(RNE_FM, carpeta)
    datos["fecha_rne_fm"] = fecha_xlsx(f)
    datos["rne_fm"] = [d for fila in filas_xlsx(f) if (d := parsear_fila(fila, True))]
    for ca, (rel, nombre) in AUTONOMICAS.items():
        f = bajar(rel, carpeta)
        if f.suffix == ".pdf":
            filas, fecha = filas_pdf(f)
        else:
            filas, fecha = list(filas_xlsx(f)), fecha_xlsx(f)
        lista = [d for fila in filas if (d := parsear_fila(fila, False))]
        datos["autonomicas"][ca] = {"emisora": nombre, "fecha": fecha, "url": BASE + rel, "lista": lista}
    assert len(datos["rne_fm"]) > 100, "rne_fm"
    for ca, v in datos["autonomicas"].items():
        assert len(v["lista"]) >= 1, (ca, len(v["lista"]))  # Madrid solo tiene 1
        print(ca, len(v["lista"]), v["fecha"])
    print("RNE FM", len(datos["rne_fm"]))
    salida.parent.mkdir(parents=True, exist_ok=True)
    escribir_radio_txt(datos, salida.with_name("radio-fm.txt"))
    salida.write_text("window.KIT_RADIO=" + json.dumps(datos, ensure_ascii=False, separators=(",", ":")) + ";\n",
                      encoding="utf-8")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
