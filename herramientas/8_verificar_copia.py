"""Compara el kit preparado y su copia, incluidos los datos locales del mapa."""
import argparse
import hashlib
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit


class RecursosHTML(HTMLParser):
    def __init__(self):
        super().__init__()
        self.rutas = set()

    def handle_starttag(self, tag, attrs):
        atributos = dict(attrs)
        if tag == "script":
            url = atributos.get("src")
        elif tag == "link" and "stylesheet" in (atributos.get("rel") or "").lower().split():
            url = atributos.get("href")
        else:
            return
        if url:
            partes = urlsplit(url)
            if not partes.scheme and not partes.netloc and partes.path:
                self.rutas.add(unquote(partes.path))


def recursos_ausentes(origen: Path):
    for pagina in sorted(origen.rglob("*.html")):
        recursos = RecursosHTML()
        try:
            contenido = pagina.read_text(encoding="utf-8-sig")
        except UnicodeDecodeError:
            yield f"{pagina.relative_to(origen)} (HTML ilegible como UTF-8)"
            continue
        recursos.feed(contenido)
        recursos.close()
        for ruta in sorted(recursos.rutas):
            recurso = (pagina.parent / ruta).resolve()
            if not recurso.is_relative_to(origen) or not recurso.is_file() or recurso.stat().st_size == 0:
                yield f"{pagina.relative_to(origen)} -> {ruta}"


def revisar_callejero(origen: Path) -> int:
    indice = origen / "kit/datos/lugares.js"
    try:
        texto = indice.read_text(encoding="utf-8-sig")
        _, separador, datos = texto.partition("window.KIT_LUGARES=")
        if not separador:
            raise ValueError("falta la tabla de localidades")
        tabla = json.loads(datos.strip().removesuffix(";"))
        celdas = tabla.get("celdas") if isinstance(tabla, dict) else None
        if not isinstance(celdas, list) or not celdas or not all(
            isinstance(celda, str) and re.fullmatch(r"c-?\d+_-?\d+", celda) for celda in celdas
        ):
            raise ValueError("lista de celdas inválida")
    except (ValueError, OSError) as error:
        print(f"Revisa kit/datos/lugares.js: {error}", file=sys.stderr)
        return 2
    fallos = 0
    for celda in celdas:
        ruta = Path("mapas/espana/indice") / f"{celda}.js"
        try:
            texto = (origen / ruta).read_text(encoding="utf-8-sig").strip()
            inicio = f'window.KIT_CELDA&&KIT_CELDA("{celda}",'
            if not texto.startswith(inicio) or not texto.endswith(");"):
                raise ValueError("archivo incompleto o identificador incorrecto")
            contenido = json.loads(texto[len(inicio):-2])
            if not isinstance(contenido, dict) or not all(isinstance(contenido.get(k), list) for k in ("calles", "puntos")):
                raise ValueError("faltan las listas de calles o puntos")
        except (ValueError, OSError) as error:
            print(f"Revisa {ruta}: {error}", file=sys.stderr)
            fallos += 1
    if fallos:
        return 2
    print(f"Celdas del callejero comprobadas: {len(celdas)}.")
    return 0


def verificar_origen(origen: Path) -> int:
    origen = origen.resolve()
    for necesario in ("EMPIEZA_AQUI.html", "kit/mapas.html", "mapas/espana/espana.pmtiles"):
        archivo = origen / necesario
        if not archivo.is_file() or archivo.stat().st_size == 0:
            print(f"Prepara primero el kit de origen. Falta o está vacío: {necesario}", file=sys.stderr)
            return 2
    ausentes = list(recursos_ausentes(origen))
    if ausentes:
        for referencia in ausentes:
            print(f"Revisa el origen: {referencia}", file=sys.stderr)
        return 2
    if revisar_callejero(origen):
        return 2
    print("Origen revisado: portada, visor y archivo del mapa presentes; scripts y hojas de estilo locales presentes y con contenido.")
    return 0


def verificar(origen: Path, copia: Path) -> int:
    origen, copia = origen.resolve(), copia.resolve()
    if not origen.is_dir() or not copia.is_dir():
        print("Indica las dos carpetas USB_72H existentes.", file=sys.stderr)
        return 2
    if origen == copia or origen in copia.parents or copia in origen.parents:
        print("Elige dos carpetas independientes para comparar.", file=sys.stderr)
        return 2
    estado = verificar_origen(origen)
    if estado:
        return estado

    revisados = 0
    fallos = 0
    for original in sorted(origen.rglob("*")):
        if not original.is_file():
            continue
        relativo = original.relative_to(origen)
        destino = copia / relativo
        revisados += 1
        try:
            if not destino.is_file():
                motivo = "falta el archivo"
            elif original.stat().st_size != destino.stat().st_size:
                motivo = "tamaño distinto"
            else:
                with original.open("rb") as a, destino.open("rb") as b:
                    if hashlib.file_digest(a, "sha256").digest() == hashlib.file_digest(b, "sha256").digest():
                        continue
                motivo = "contenido distinto"
        except OSError as error:
            motivo = f"error de lectura ({error})"
        fallos += 1
        print(f"{relativo}: {motivo}", file=sys.stderr)
    print(f"Archivos comprobados: {revisados}. Fallos: {fallos}.")
    return int(fallos > 0)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("origen", type=Path, help="Carpeta USB_72H preparada en el ordenador")
    destino = parser.add_mutually_exclusive_group(required=True)
    destino.add_argument("copia", nargs="?", type=Path, help="Carpeta USB_72H copiada al pendrive")
    destino.add_argument("--solo-origen", action="store_true", help="Revisar los recursos locales antes de copiar el kit")
    args = parser.parse_args()
    try:
        sys.exit(verificar_origen(args.origen) if args.solo_origen else verificar(args.origen, args.copia))
    except OSError as error:
        sys.exit(f"No se pudo completar la comprobación: {error}")
