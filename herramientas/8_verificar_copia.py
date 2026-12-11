"""Compara el kit preparado y su copia, incluidos los datos locales del mapa."""
import argparse
import hashlib
import sys
from pathlib import Path


def verificar(origen: Path, copia: Path) -> int:
    origen, copia = origen.resolve(), copia.resolve()
    if not origen.is_dir() or not copia.is_dir():
        print("Indica las dos carpetas USB_72H existentes.", file=sys.stderr)
        return 2
    if origen == copia or origen in copia.parents or copia in origen.parents:
        print("Elige dos carpetas independientes para comparar.", file=sys.stderr)
        return 2
    for necesario in ("EMPIEZA_AQUI.html", "mapas/espana/espana.pmtiles"):
        archivo = origen / necesario
        if not archivo.is_file() or archivo.stat().st_size == 0:
            print(f"Prepara primero el kit de origen. Falta o está vacío: {necesario}", file=sys.stderr)
            return 2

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
    parser.add_argument("copia", type=Path, help="Carpeta USB_72H copiada al pendrive")
    args = parser.parse_args()
    try:
        sys.exit(verificar(args.origen, args.copia))
    except OSError as error:
        sys.exit(f"No se pudo completar la comprobación: {error}")
