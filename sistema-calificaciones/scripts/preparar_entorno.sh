#!/usr/bin/env bash
# Prepara solo el entorno local del proyecto; no instala paquetes del sistema.
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
VENV_DIR="$PROJECT_DIR/.venv"

if ! command -v python3 >/dev/null 2>&1; then
    printf '%s\n' 'ERROR: python3 no está disponible en PATH.' >&2
    exit 1
fi

if [[ -e "$VENV_DIR" && ! -f "$VENV_DIR/pyvenv.cfg" ]]; then
    printf '%s\n' 'ERROR: .venv ya existe y no parece un entorno virtual. No se modificó.' >&2
    exit 1
fi

if [[ ! -f "$VENV_DIR/pyvenv.cfg" ]]; then
    printf '%s\n' 'Creando .venv con Python y pip incluidos en el equipo...'
    python3 -m venv "$VENV_DIR"
else
    printf '%s\n' 'Reutilizando el entorno virtual existente.'
fi

if [[ ! -x "$VENV_DIR/bin/python" ]]; then
    printf '%s\n' 'ERROR: el entorno no tiene un Python ejecutable. No se eliminó ningún archivo.' >&2
    exit 1
fi

"$VENV_DIR/bin/python" "$PROJECT_DIR/scripts/verificar_entorno.py"
