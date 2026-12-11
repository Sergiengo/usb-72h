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


def main():
    usb = Path(sys.argv[1]).resolve()
    nav = sys.argv[2] if len(sys.argv) > 2 else NAV
    for rel in PAGINAS:
        html = usb / rel
        pdf = html.with_suffix(".pdf")
        pdf.unlink(missing_ok=True)
        with tempfile.TemporaryDirectory() as perfil:
            subprocess.run([
                nav, "--headless=new", "--disable-gpu", "--no-first-run",
                f"--user-data-dir={perfil}", "--proxy-server=http://127.0.0.1:9",
                "--no-pdf-header-footer", "--virtual-time-budget=5000",
                f"--print-to-pdf={pdf}", html.as_uri(),
            ], check=True, capture_output=True, timeout=180)
            # msedge.exe puede volver antes de terminar de escribir: espera al archivo.
            for _ in range(120):
                if pdf.exists() and pdf.stat().st_size > 0:
                    time.sleep(1)
                    break
                time.sleep(0.5)
        print(rel, "->", pdf.name, pdf.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
