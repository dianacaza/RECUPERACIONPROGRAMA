# Sistema Inteligente de Gestión y Cálculo de Calificaciones

Proyecto universitario con Haskell, Python, FastAPI, MySQL y frontend HTML/CSS/JavaScript.

**Estado: interfaz gráfica local con datos de ejemplo y preparación base verificada en Linux Mint 22.3.** El usuario solicitó una vista gráfica antes de completar los componentes del servidor. La API FastAPI, el motor académico Haskell y la base de datos siguen pendientes.

## Iniciar la interfaz gráfica

Abre una terminal y ejecuta:

```bash
cd "/home/isai/Documents/Codex/2026-12-07/files-pasted-by-the-user-prompt/outputs/sistema-calificaciones"
bash scripts/iniciar_interfaz.sh
```

El navegador se abrirá automáticamente en **http://127.0.0.1:8000**. Conserva la terminal abierta mientras lo usas. Para detenerlo, pulsa **Ctrl+C** en esa terminal. No se necesitan dependencias nuevas ni activar `.venv` para abrir esta interfaz.

Puedes explorar el panel y gestionar estudiantes, materias, actividades y calificaciones de ejemplo. Los cambios se guardan en el navegador, no en una base de datos. Consulta [las instrucciones de la interfaz](docs/02-interfaz.md) para conocer su alcance y resolver un puerto ocupado.

## Abrir el código y comprobar las herramientas

Ejecuta en la terminal de Linux o en la terminal Bash de VS Code:

```bash
cd "/home/isai/Documents/Codex/2026-12-07/files-pasted-by-the-user-prompt/outputs/sistema-calificaciones"
code .
```

En la terminal de esa carpeta:

```bash
source .venv/bin/activate
python scripts/verificar_entorno.py
```

Resultado final esperado: `Diagnóstico base: CORRECTO`. Las líneas `PENDIENTE` describen trabajo futuro y no significan que el sistema completo esté listo.

Si la carpeta `.venv` no existe —por ejemplo, después de copiar el proyecto a otro equipo Linux— ejecuta primero:

```bash
bash scripts/preparar_entorno.sh
```

El script crea el entorno si falta, reutiliza uno existente y comprueba las herramientas. No descarga dependencias ni instala programas del sistema.

## Estructura

```text
sistema-calificaciones/
├── backend/          # API y lógica de coordinación: etapa 5
├── frontend/         # Interfaz local HTML, CSS y JavaScript, ya utilizable
├── motor-haskell/    # Cálculos académicos: etapas 2 y 3
├── database/         # Esquema y scripts SQL: etapa 4
├── reportes/         # Exportación PDF y Excel: etapa 8
├── tests/            # Pruebas de módulos cuando estén implementados
├── scripts/          # Inicio de interfaz, preparación y diagnóstico
├── docs/             # Guía, avance y evidencia
├── .vscode/          # Intérprete Python local para VS Code
├── .env.example      # Parámetros previstos; todavía no se cargan
└── .gitignore        # Excluye entorno, secretos y archivos generados
```

Las carpetas de módulos pendientes siguen reservadas; sus componentes se implementarán y verificarán después.

La arquitectura final prevista será navegador → FastAPI → base de datos y ejecutable Haskell. Haskell realizará los cálculos académicos; Python coordinará su ejecución. El contrato JSON y las reglas definitivas de evaluación se definirán y probarán en las etapas correspondientes. La interfaz actual calcula cifras de vista previa en JavaScript para poder explorar las pantallas; no ejecuta el motor Haskell. La prueba de entorno comprueba por separado compilación y ejecución entre procesos.

## Documentación

- [Preparación del entorno y comandos](docs/01-entorno.md).
- [Inicio y uso de la interfaz gráfica](docs/02-interfaz.md).
- [Avances y pendientes](docs/PROGRESO.md).
- [Evidencia reproducible del diagnóstico](docs/evidencias-entorno.json).

## Decisión pendiente sobre la base de datos

El cliente `mysql` del equipo corresponde a MariaDB. Además, la [documentación oficial de XAMPP](https://www.apachefriends.org/faq_linux.html) indica que XAMPP distribuye MariaDB en lugar de MySQL.

Por eso, MySQL y XAMPP aún no se dan por configurados. Antes de la etapa 4 se debe aclarar si el requisito académico exige el servidor Oracle MySQL o acepta MariaDB incluido en XAMPP. No se ha cambiado ninguna tecnología ni se ha intervenido el servidor SQL existente.
