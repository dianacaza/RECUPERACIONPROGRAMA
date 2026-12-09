#!/usr/bin/env python3
"""Comprueba la preparación local sin instalar paquetes ni acceder a la BD.

El único código Haskell se genera en un directorio temporal para comprobar
compilación y ejecución desde Python. No representa el futuro motor académico.
"""

from __future__ import annotations

import argparse
import importlib.metadata
import json
import platform
import shutil
import subprocess
import sys
import tempfile
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo


def ejecutar(argumentos: list[str], timeout: int = 15) -> tuple[bool, str]:
    """Ejecuta argumentos separados, con tiempo límite y sin intérprete shell."""
    try:
        resultado = subprocess.run(
            argumentos, capture_output=True, text=True, timeout=timeout, check=False
        )
    except (OSError, subprocess.TimeoutExpired) as error:
        return False, str(error)
    # En los fallos, el error debe aparecer antes que el progreso del compilador.
    salidas = [resultado.stdout.strip(), resultado.stderr.strip()]
    if resultado.returncode != 0:
        salidas.reverse()
    detalle = "\n".join(salida for salida in salidas if salida)[:1200]
    return resultado.returncode == 0, detalle or f"Código {resultado.returncode}"


def prueba_haskell(ghc: str) -> tuple[bool, str]:
    """Compila un programa con base y comprueba su salida al llamarlo con Python."""
    try:
        with tempfile.TemporaryDirectory(prefix="calificaciones-ghc-") as temporal:
            carpeta = Path(temporal)
            fuente = carpeta / "Main.hs"
            binario = carpeta / "prueba-haskell"
            fuente.write_text(
                "module Main where\n\n"
                "main :: IO ()\n"
                "main = print (sum [1 .. 10] :: Integer)\n",
                encoding="utf-8",
            )
            correcto, detalle = ejecutar(
                [ghc, "-Wall", "-Werror", "-outputdir", str(carpeta),
                 str(fuente), "-o", str(binario)],
                timeout=60,
            )
            if not correcto:
                return False, f"No se pudo compilar: {detalle}"
            correcto, salida = ejecutar([str(binario)])
            if not correcto or salida != "55":
                return False, f"Salida esperada: 55. Salida recibida: {salida}"
            return True, "GHC compiló; Python ejecutó el binario y recibió 55."
    except OSError as error:
        return False, str(error)


def diagnosticar() -> dict:
    comprobaciones = []

    def registrar(nombre: str, estado: str, detalle: str, obligatorio: bool = False):
        comprobaciones.append({
            "nombre": nombre, "estado": estado,
            "detalle": detalle, "obligatorio": obligatorio,
        })

    try:
        sistema = platform.freedesktop_os_release().get("PRETTY_NAME", platform.system())
    except OSError:
        sistema = platform.system()
    registrar("Sistema operativo", "INFO", sistema)
    registrar("Python", "OK" if sys.version_info >= (3, 12) else "ERROR",
              platform.python_version(), True)
    registrar("Entorno virtual", "OK" if sys.prefix != sys.base_prefix else "ERROR",
              sys.prefix, True)
    correcto, detalle = ejecutar([sys.executable, "-m", "pip", "--version"])
    registrar("pip", "OK" if correcto else "ERROR", detalle, True)

    rutas = {}
    for nombre, comando, opciones in [
        ("GHC", "ghc", ["--numeric-version"]),
        ("Cabal", "cabal", ["--numeric-version"]),
        ("VS Code", "code", ["--version"]),
        ("Git", "git", ["--version"]),
    ]:
        ruta = shutil.which(comando)
        rutas[comando] = ruta
        obligatorio = comando in {"ghc", "cabal"}
        correcto, detalle = ejecutar([ruta, *opciones]) if ruta else (False, "No localizado en PATH")
        registrar(nombre, "OK" if correcto else ("ERROR" if obligatorio else "PENDIENTE"),
                  detalle.splitlines()[0], obligatorio)

    if rutas["ghc"]:
        correcto, detalle = prueba_haskell(rutas["ghc"])
    else:
        correcto, detalle = False, "Se necesita GHC para ejecutar esta prueba."
    registrar("Python → Haskell", "OK" if correcto else "ERROR", detalle, True)

    cliente = shutil.which("mysql")
    correcto, detalle = ejecutar([cliente, "--version"]) if cliente else (False, "No localizado en PATH")
    registrar("Cliente SQL", "INFO" if correcto else "PENDIENTE", detalle)
    if correcto and "mariadb" in detalle.lower():
        registrar("Requisito MySQL", "PENDIENTE",
                  "El cliente detectado es MariaDB. El requisito MySQL sigue sin validar.")
    else:
        registrar("Requisito MySQL", "PENDIENTE",
                  "No se ha validado el producto ni la conexión del servidor de base de datos.")

    ubicaciones = [Path(ruta) for ruta in (
        "/opt/lampp/lampp", "/opt/xampp/lampp",
        "/usr/local/lampp/lampp", "/usr/local/xampp/lampp",
    )]
    encontrado = next((ruta for ruta in ubicaciones if ruta.is_file()), None)
    registrar("XAMPP", "INFO" if encontrado else "PENDIENTE",
              str(encontrado) if encontrado else "No localizado en las rutas habituales.")
    registrar("Conexión de base de datos", "PENDIENTE",
              "No se intentó conectar ni se leyeron credenciales. Se verificará en la etapa 4.")

    for paquete in ("fastapi", "uvicorn"):
        try:
            version = importlib.metadata.version(paquete)
        except importlib.metadata.PackageNotFoundError:
            registrar(paquete, "PENDIENTE", "Se instalará y fijará su versión en la etapa 5.")
        else:
            registrar(paquete, "INFO", f"{version}; su integración se verificará en la etapa 5.")

    base_correcta = all(
        item["estado"] == "OK" for item in comprobaciones if item["obligatorio"]
    )
    return {
        "fecha": datetime.now(ZoneInfo("America/Mexico_City")).isoformat(timespec="seconds"),
        "diagnostico_base": "CORRECTO" if base_correcta else "CON_ERRORES",
        "alcance": "Preparación base; no valida el sistema completo ni la base de datos.",
        "comprobaciones": comprobaciones,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--json", action="store_true", help="Devuelve evidencia en JSON.")
    argumentos = parser.parse_args()
    informe = diagnosticar()
    if argumentos.json:
        print(json.dumps(informe, ensure_ascii=False, indent=2))
    else:
        for item in informe["comprobaciones"]:
            print(f"[{item['estado']}] {item['nombre']}: {item['detalle']}")
        print(f"\nDiagnóstico base: {informe['diagnostico_base']}")
        print(informe["alcance"])
    return 0 if informe["diagnostico_base"] == "CORRECTO" else 1


if __name__ == "__main__":
    raise SystemExit(main())
