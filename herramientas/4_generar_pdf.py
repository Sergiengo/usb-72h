"""Genera los PDF A4 del kit con Microsoft Edge (o Chrome) sin interfaz.

Uso: python -I 4_generar_pdf.py CARPETA_USB [RUTA_NAVEGADOR]
Usa un perfil temporal vacío y bloquea la red (proxy inexistente) para que el PDF
solo contenga recursos locales.
"""
import subprocess
import time
import sys
import tempfile
from pathlib import Path

PAGINAS = [
    "imprimir/ficha-1-primeras-24-horas.html",
    "imprimir/ficha-2-mapa-local.html",
    "imprimir/ficha-3-plan-familiar-radio.html",
    "mapas/gandia-safor/callejero.html",
]
NAV = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"


def escritura_completa(pdf: Path) -> bool:
    try:
        with pdf.open("rb") as archivo:
            if archivo.read(5) != b"%PDF-":
                return False
            archivo.seek(max(0, pdf.stat().st_size - 1024))
            return archivo.read().rstrip().endswith(b"%%EOF")
    except (FileNotFoundError, PermissionError):
        return False


def main():
    usb = Path(sys.argv[1]).resolve()
    nav = sys.argv[2] if len(sys.argv) > 2 else NAV
    originales = [usb / rel for rel in PAGINAS]
    for html in originales:
        if not html.is_file():
            raise FileNotFoundError(html)

    # La carpeta provisional está en el mismo volumen para poder usar replace().
    with tempfile.TemporaryDirectory(dir=usb, prefix=".pdf-") as carpeta:
        for html in originales:
            provisional = Path(carpeta) / html.with_suffix(".pdf").name
            with tempfile.TemporaryDirectory() as perfil:
                subprocess.run([
                    nav, "--headless=new", "--disable-gpu", "--no-first-run",
                    f"--user-data-dir={perfil}", "--proxy-server=http://127.0.0.1:9",
                    "--no-pdf-header-footer", "--virtual-time-budget=5000",
                    f"--print-to-pdf={provisional}", html.as_uri(),
                ], check=True, stdout=subprocess.DEVNULL, timeout=180)
                # Edge puede devolver el control antes de cerrar el PDF.
                for _ in range(120):
                    if escritura_completa(provisional):
                        break
                    time.sleep(0.5)
                else:
                    raise RuntimeError(f"No se terminó de escribir el PDF de {html.name}")

        for html in originales:
            pdf = html.with_suffix(".pdf")
            (Path(carpeta) / pdf.name).replace(pdf)
            print(html.relative_to(usb), "->", pdf.name, pdf.stat().st_size, "bytes")

if __name__ == "__main__":
    main()
