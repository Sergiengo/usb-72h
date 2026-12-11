"""Descarga datos OSM de la Safor con Overpass (consultas pequeñas, una sola vez).

Uso: python -I 1_descargar_osm.py CARPETA_SALIDA [URL_OVERPASS]
Guarda JSON brutos en CARPETA_SALIDA. Los datos brutos NO van al USB.
Datos (c) colaboradores de OpenStreetMap, licencia ODbL 1.0.
"""
import json
import sys
import tempfile
import time
import urllib.parse
import urllib.request
from pathlib import Path

BBOX = "38.82,-0.42,39.18,-0.02"          # sur, oeste, norte, este (la Safor)
BBOX_GANDIA = "38.935,-0.225,39.015,-0.135"  # ciudad de Gandia, Grau y playa
URL = sys.argv[2] if len(sys.argv) > 2 else "https://overpass-api.de/api/interpreter"
UA = "USB72H-kit-offline/0.1 (descarga unica, uso personal)"

CONSULTAS = {
    # Límites municipales recortados a la zona (geometría para asignar municipio).
    "municipios": f"""
[out:json][timeout:300];
relation["boundary"="administrative"]["admin_level"="8"]({BBOX});
out geom({BBOX});""",
    "poi": f"""
[out:json][timeout:300];
(
  nwr["shop"~"^(supermarket|convenience|greengrocer|bakery|butcher|general|deli|frozen_food|seafood|dairy|pastry|health_food|farm|food)$"]({BBOX});
  nwr["amenity"="pharmacy"]({BBOX});
  nwr["amenity"~"^(hospital|clinic|doctors)$"]({BBOX});
  nwr["healthcare"~"^(hospital|clinic|centre|doctor)$"]({BBOX});
  nwr["amenity"="drinking_water"]({BBOX});
  nwr["drinking_water"="yes"]({BBOX});
);
out center tags;""",
    "calles": f"""
[out:json][timeout:300];
way["highway"]["name"]({BBOX});
out center tags;""",
    "gandia_geom": f"""
[out:json][timeout:300];
(
  way["highway"]({BBOX_GANDIA});
  way["railway"="rail"]({BBOX_GANDIA});
  way["waterway"~"^(river|canal|stream)$"]({BBOX_GANDIA});
  way["natural"="coastline"]({BBOX_GANDIA});
);
out geom tags;""",
    "safor_general": f"""
[out:json][timeout:300];
(
  way["highway"~"^(motorway|trunk|primary|secondary)$"]({BBOX});
  node["place"~"^(city|town|village)$"]({BBOX});
);
out geom tags;""",
}


def validar_respuesta(contenido: bytes) -> None:
    datos = json.loads(contenido)
    if not isinstance(datos, dict) or not isinstance(datos.get("elements"), list):
        raise ValueError("La respuesta de Overpass no contiene una lista de elementos")
    if datos.get("remark"):
        raise ValueError(f"Overpass devolvió un aviso: {datos['remark']}")


def main(salida: Path) -> None:
    salida.mkdir(parents=True, exist_ok=True)
    for nombre, q in CONSULTAS.items():
        destino = salida / f"{nombre}.json"
        if destino.exists():
            try:
                validar_respuesta(destino.read_bytes())
            except ValueError as error:
                print("Se repetirá la descarga de", destino, error, flush=True)
            else:
                print("ya existe", destino)
                continue
        datos = urllib.parse.urlencode({"data": q}).encode()
        for intento in range(3):
            try:
                req = urllib.request.Request(URL, data=datos, headers={"User-Agent": UA})
                with urllib.request.urlopen(req, timeout=700) as r:
                    contenido = r.read()
                validar_respuesta(contenido)
                break
            except Exception as e:  # noqa: BLE001
                print(nombre, "intento", intento + 1, "fallo:", e, flush=True)
                time.sleep(30)
        else:
            raise SystemExit(f"No se pudo descargar {nombre}")
        with tempfile.TemporaryDirectory(dir=salida) as carpeta:
            provisional = Path(carpeta) / destino.name
            provisional.write_bytes(contenido)
            provisional.replace(destino)
        print(nombre, len(contenido), "bytes", flush=True)
        time.sleep(5)  # respeta el servidor


if __name__ == "__main__":
    main(Path(sys.argv[1]))
