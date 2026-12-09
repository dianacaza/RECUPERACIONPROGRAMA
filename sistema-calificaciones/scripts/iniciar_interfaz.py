#!/usr/bin/env python3
"""Sirve la interfaz local con la biblioteca estándar de Python."""

from __future__ import annotations

import argparse
import errno
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import sys
import threading
import webbrowser


FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"


class FrontendHandler(SimpleHTTPRequestHandler):
    """Restringe los archivos servidos al directorio de la interfaz."""

    def send_head(self):
        requested_path = Path(self.translate_path(self.path)).resolve()
        frontend_root = Path(self.directory).resolve()
        if not requested_path.is_relative_to(frontend_root):
            self.send_error(404, "Archivo no disponible")
            return None
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404, "Archivo no disponible")
        return None


def port_number(value: str) -> int:
    try:
        port = int(value)
    except ValueError as error:
        raise argparse.ArgumentTypeError("El puerto debe ser un número entero.") from error
    if not 0 <= port <= 65535:
        raise argparse.ArgumentTypeError("El puerto debe estar entre 0 y 65535.")
    return port


def open_browser(url: str) -> None:
    try:
        if not webbrowser.open(url, new=2):
            print(f"Abre esta dirección en tu navegador: {url}", flush=True)
    except Exception:
        # La interfaz sigue disponible cuando no existe un navegador predeterminado.
        print(f"Abre esta dirección en tu navegador: {url}", flush=True)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Abre la interfaz gráfica local del sistema de calificaciones."
    )
    parser.add_argument(
        "--port", type=port_number, default=8000,
        help="Puerto local (predeterminado: 8000; 0 elige un puerto libre).",
    )
    parser.add_argument(
        "--no-browser", action="store_true",
        help="Inicia el servidor sin abrir automáticamente el navegador.",
    )
    args = parser.parse_args()

    if not (FRONTEND_DIR / "index.html").is_file():
        print(
            f"ERROR: no se encontró la interfaz en {FRONTEND_DIR / 'index.html'}.",
            file=sys.stderr,
        )
        return 1

    handler = partial(FrontendHandler, directory=str(FRONTEND_DIR.resolve()))
    try:
        server = ThreadingHTTPServer(("127.0.0.1", args.port), handler)
    except OSError as error:
        if error.errno == errno.EADDRINUSE:
            print(
                f"ERROR: el puerto {args.port} está ocupado. "
                "Prueba: python3 scripts/iniciar_interfaz.py --port 8001",
                file=sys.stderr,
            )
        else:
            print(f"ERROR: no se pudo iniciar el servidor local: {error}", file=sys.stderr)
        return 1

    server.daemon_threads = True
    url = f"http://127.0.0.1:{server.server_port}"
    print(f"Interfaz gráfica disponible: {url}", flush=True)
    print("Vista previa local: los datos se guardan en este navegador.", flush=True)
    print("Mantén esta terminal abierta. Para detener el servidor, pulsa Ctrl+C.", flush=True)
    browser_timer = None
    if not args.no_browser:
        browser_timer = threading.Timer(0.3, open_browser, args=(url,))
        browser_timer.daemon = True
        browser_timer.start()
    try:
        with server:
            server.serve_forever(poll_interval=0.25)
    except KeyboardInterrupt:
        print("\nServidor local detenido.", flush=True)
    finally:
        if browser_timer is not None:
            browser_timer.cancel()
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
