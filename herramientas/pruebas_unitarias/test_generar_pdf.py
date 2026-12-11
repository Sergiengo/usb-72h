"""Comprueba que una impresión interrumpida conserva las fichas anteriores."""
import runpy
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch


class GenerarPDFTest(unittest.TestCase):
    def test_segundo_pdf_incompleto(self):
        script = Path(__file__).resolve().parents[1] / "4_generar_pdf.py"
        modulo = runpy.run_path(str(script))
        with tempfile.TemporaryDirectory() as carpeta:
            usb = Path(carpeta)
            anteriores = {}
            for rel in modulo["PAGINAS"]:
                html = usb / rel
                html.parent.mkdir(parents=True, exist_ok=True)
                html.write_text("<p>Ficha</p>", encoding="utf-8")
                pdf = html.with_suffix(".pdf")
                anteriores[pdf] = rel.encode()
                pdf.write_bytes(anteriores[pdf])

            def interrumpir(cmd, **kwargs):
                argumento = next(a for a in cmd if a.startswith("--print-to-pdf="))
                destino = Path(argumento.split("=", 1)[1])
                contenido = b"%PDF-1.6\n"
                if destino.name.startswith("ficha-1"):
                    contenido += b"%%EOF\n"
                destino.write_bytes(contenido)

            with patch.object(sys, "argv", [str(script), str(usb)]), \
                 patch.object(subprocess, "run", interrumpir), patch("time.sleep"):
                with self.assertRaisesRegex(RuntimeError, "ficha-2"):
                    modulo["main"]()
            self.assertEqual({p: p.read_bytes() for p in anteriores}, anteriores)
            self.assertFalse(list(usb.glob(".pdf-*")))


if __name__ == "__main__":
    unittest.main()
