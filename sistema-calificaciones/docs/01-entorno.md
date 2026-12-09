# Etapa 1: preparación base del entorno

Fecha de preparación: 7 de diciembre de 2026. Plataforma comprobada: Linux Mint 22.3, x86_64. Los comandos de esta guía se ejecutan en Bash, incluida la terminal integrada de Visual Studio Code.

## Lo que ya se hizo

1. Revisar el archivo de requisitos y buscar avances accesibles del proyecto.
2. Crear una carpeta independiente y separar frontend, backend, Haskell, SQL, reportes, pruebas y documentación.
3. Crear `.venv` con Python 3.12.3 y pip 24.0, aislado de los paquetes globales.
4. Añadir una configuración de VS Code que apunta a `.venv/bin/python`.
5. Comprobar GHC 9.4.7 y Cabal 3.8.1.0.
6. Compilar un programa Haskell temporal y ejecutarlo desde Python. La suma de `[1 .. 10]` devolvió `55`.
7. Guardar el resultado del diagnóstico en `docs/evidencias-entorno.json`.

No hubo descargas ni instalaciones globales. No se modificaron servicios, configuración SQL ni credenciales.

## Paso a paso para trabajar aquí

### 1. Abrir la carpeta en VS Code

```bash
cd "/home/isai/Documents/Codex/2026-12-07/files-pasted-by-the-user-prompt/outputs/sistema-calificaciones"
code .
```

Debe abrirse VS Code mostrando `README.md` y las carpetas del proyecto. Si VS Code solicita confirmar la confianza, revisa que sea esta carpeta creada para el proyecto.

### 2. Activar el entorno en la terminal Bash

```bash
source .venv/bin/activate
python --version
python -m pip --version
```

Se espera `Python 3.12.3` en este equipo. La ruta que muestra pip debe estar dentro de `sistema-calificaciones/.venv/`. Activar el entorno afecta únicamente a esa terminal.

### 3. Ejecutar la comprobación

```bash
python scripts/verificar_entorno.py
```

Entre las líneas esperadas:

```text
[OK] Python: 3.12.3
[OK] GHC: 9.4.7
[OK] Cabal: 3.8.1.0
[OK] Python → Haskell: GHC compiló; Python ejecutó el binario y recibió 55.
Diagnóstico base: CORRECTO
```

También se muestran pendientes sobre MySQL, XAMPP, conexión SQL, FastAPI y Uvicorn. No se instalan todavía: la base de datos corresponde a la etapa 4 y el backend a la etapa 5.

La prueba Haskell usa únicamente la biblioteca `base` incluida con GHC. Crea el código fuente y el binario en un directorio temporal, y lo elimina al terminar. No es el motor de calificaciones ni valida reglas académicas.

Para generar evidencia JSON nueva después de un cambio de entorno:

```bash
python scripts/verificar_entorno.py --json > docs/evidencias-entorno.json
```

Si falla una comprobación obligatoria, el comando termina con código `1`. Si pasan todas las comprobaciones de la preparación base, termina con `0`. Este código no certifica la aplicación completa ni la base de datos.

### 4. Salir del entorno

```bash
deactivate
```

No hay servidores de este proyecto ejecutándose todavía. El diagnóstico termina por sí solo. En esta etapa no es necesario iniciar ni detener MySQL, Apache o FastAPI.

## Función de cada archivo de preparación

| Archivo | Función |
|---|---|
| `scripts/preparar_entorno.sh` | Crea o reutiliza `.venv` y ejecuta el diagnóstico. |
| `scripts/verificar_entorno.py` | Detecta herramientas y comprueba la ejecución de un programa Haskell desde Python. Acepta `--json`. |
| `.vscode/settings.json` | Indica el intérprete del proyecto a la extensión Python de VS Code, si está instalada. No instala extensiones. |
| `.gitignore` | Evita incluir el entorno virtual, credenciales y compilados en un futuro repositorio. |
| `.env.example` | Documenta nombres de variables previstos para la base de datos. Ningún componente los utiliza todavía. |
| `docs/PROGRESO.md` | Conserva los puntos comprobados y las actividades pendientes. |
| `docs/evidencias-entorno.json` | Registra versiones, estados y fecha de una ejecución real del diagnóstico. |

## Cómo recuperar errores de esta etapa

- `Entorno virtual: ERROR`: ejecuta `bash scripts/preparar_entorno.sh` y después activa `.venv`. No uses pip global para resolverlo.
- `python3` o `ghc` no encontrados: conserva la salida completa. No reinstales otras versiones sin comprobar primero las rutas del equipo.
- `.venv` existe pero no es un entorno válido: el script se detiene para conservar su contenido. Revisa el mensaje antes de modificar esa carpeta.
- Una instalación no está en `PATH`: el diagnóstico puede no detectarla. Ausencia en `PATH` no demuestra que no esté instalada.
- Un error de conexión al bus de `systemctl` en el entorno de Codex no demuestra un fallo de MySQL. El diagnóstico no usa `systemctl` ni intenta iniciar servicios.

No copies `.venv` entre equipos: ejecuta el script de preparación en el nuevo destino. Las instrucciones actuales están verificadas para Linux; en Windows habrá que ajustar rutas y activación antes de usarlas.

## Requisitos todavía abiertos

El servidor SQL y la conexión de la aplicación no se han verificado. El cliente disponible es MariaDB 10.11.14; XAMPP no se encontró en las rutas habituales.

La [FAQ oficial de XAMPP para Linux](https://www.apachefriends.org/faq_linux.html) confirma que el paquete distribuye MariaDB en lugar de MySQL. Antes de instalar o crear bases se deberá resolver qué producto acepta el proyecto universitario. Hasta entonces no se configura ninguna conexión ni se reutilizan bases existentes.

Referencia para creación y activación de entornos: [documentación oficial de `venv` de Python 3.12](https://docs.python.org/3.12/library/venv.html).
