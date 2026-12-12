"""Regenera el índice de palabras de las fichas para la búsqueda sin conexión."""
import argparse
import json
import re
import sys
import unicodedata
from html.parser import HTMLParser
from pathlib import Path


class Fichas(HTMLParser):
    def __init__(self, pagina):
        super().__init__()
        self.pagina = pagina
        self.fichas = []
        self.ancla = None
        self.en_titulo = False

    def handle_starttag(self, tag, attrs):
        atributos = dict(attrs)
        if tag == "section" and "ficha" in atributos.get("class", "").split():
            self.ancla = atributos["id"]
            self.titulo = []
            self.texto = []
        if self.ancla:
            if tag == "h2":
                self.en_titulo = True
            if tag == "div" and "meta" in atributos.get("class", "").split():
                self.guardar()

    def handle_data(self, data):
        if self.ancla:
            self.texto.append(data)
            if self.en_titulo:
                self.titulo.append(data)

    def handle_endtag(self, tag):
        if tag == "h2":
            self.en_titulo = False
        if tag == "section" and self.ancla:
            self.guardar()

    def guardar(self):
        texto = unicodedata.normalize("NFD", " ".join(self.texto).lower())
        texto = "".join(c for c in texto if not unicodedata.combining(c))
        palabras = sorted(set(re.findall(r"[a-z0-9]{3,}", texto)))
        self.fichas.append(["".join(self.titulo).strip(), f"kit/guias/{self.pagina}#{self.ancla}", " ".join(palabras)])
        self.ancla = None


def preparar_indice(kit: Path, comprobar: bool) -> int:
    indice = []
    for pagina in sorted((kit / "guias").glob("*.html")):
        parser = Fichas(pagina.name)
        parser.feed(pagina.read_text(encoding="utf-8-sig"))
        parser.close()
        indice.extend(parser.fichas)
    if not indice:
        print(f"No se encontraron fichas en {kit / 'guias'}.", file=sys.stderr)
        return 2
    datos = json.dumps(indice, ensure_ascii=False, separators=(",", ":"))
    contenido = f"window.KIT_INDICE_GUIAS={datos};\n"
    destino = kit / "datos/guias.js"
    if comprobar:
        if not destino.is_file() or destino.read_text(encoding="utf-8") != contenido:
            print(f"Regenera {destino} ejecutando el mismo comando sin --comprobar.", file=sys.stderr)
            return 1
        print(f"Índice actualizado: {len(indice)} fichas.")
    else:
        destino.write_text(contenido, encoding="utf-8", newline="\n")
    return 0


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("usb", nargs="?", type=Path, default=Path(__file__).resolve().parents[1] / "USB_72H",
                        help="Carpeta USB_72H del proyecto o de su copia")
    parser.add_argument("--comprobar", action="store_true", help="Comparar el índice con las guías sin escribir archivos")
    args = parser.parse_args()
    try:
        sys.exit(preparar_indice(args.usb / "kit", args.comprobar))
    except (OSError, UnicodeError) as error:
        sys.exit(f"No se pudo leer o generar el índice: {error}")
