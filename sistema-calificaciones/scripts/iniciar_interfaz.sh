#!/usr/bin/env bash
# Abre la interfaz local; solo requiere Python 3 del sistema.
set -euo pipefail

PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"

if ! command -v python3 >/dev/null 2>&1; then
    printf '%s\n' 'ERROR: python3 no está disponible en PATH.' >&2
    exit 1
fi

cd -- "$PROJECT_DIR"
exec python3 "$PROJECT_DIR/scripts/iniciar_interfaz.py" "$@"
