# Abrir la interfaz gráfica

La vista previa se abre en tu navegador. Requiere Python 3; no necesitas activar el entorno virtual ni instalar paquetes para iniciarla.

## Iniciar

Abre una terminal y pega:

```bash
cd "/home/isai/Documents/Codex/2026-12-07/files-pasted-by-the-user-prompt/outputs/sistema-calificaciones"
bash scripts/iniciar_interfaz.sh
```

También puedes iniciar el mismo servidor desde la carpeta del proyecto:

```bash
python3 scripts/iniciar_interfaz.py
```

El navegador se abrirá automáticamente. Si no se abre, visita [http://127.0.0.1:8000](http://127.0.0.1:8000).

Mantén la terminal abierta mientras utilizas la interfaz. Para detenerla, vuelve a la terminal y pulsa **Ctrl+C**. Para volver a usarla, ejecuta otra vez el comando.

## Qué puedes usar

- Consultar, agregar, editar y eliminar estudiantes, materias, actividades y notas.
- Revisar estadísticas y calificaciones de ejemplo.
- Exportar los resultados filtrados a CSV y utilizar la impresión del navegador.

Los datos iniciales son ficticios. La escala de esta vista previa es de 0 a 100 y el umbral inicial de aprobación es 70; puedes cambiarlo en la interfaz. Estas opciones sirven para explorar el funcionamiento y todavía no constituyen las reglas académicas definitivas.

En **Calificaciones**, modifica las celdas y pulsa **Guardar calificaciones** para conservar los cambios. Para eliminar una nota, deja su celda vacía y guarda. El resultado permanece pendiente cuando faltan notas o las ponderaciones de la materia no suman 100%.

Eliminar un estudiante, materia o actividad y restaurar los ejemplos requiere confirmar la operación. Revisa la información indicada: también pueden eliminarse sus calificaciones asociadas.

## Dónde se guardan los datos

Los cambios se guardan en el almacenamiento local del navegador. Para recuperarlos, utiliza el mismo navegador, perfil, dirección y puerto. Cambiar de `127.0.0.1` a `localhost`, cambiar el puerto o usar otro perfil crea un almacenamiento separado. En modo privado los datos pueden desaparecer al cerrar la sesión; borrar los datos del sitio también los elimina.

El servidor escucha únicamente en `127.0.0.1`: la vista previa se utiliza en este equipo y los datos no se comparten entre usuarios ni se envían a una base de datos del proyecto. La exportación CSV conserva un reporte de los resultados filtrados; no es una copia de seguridad completa ni permite restaurar todos los registros de la aplicación.

## Si el puerto está ocupado

El comando mostrará un error sin cerrar otros programas. Inicia en otro puerto:

```bash
python3 scripts/iniciar_interfaz.py --port 8001
```

Después utiliza la dirección que aparece en la terminal, por ejemplo [http://127.0.0.1:8001](http://127.0.0.1:8001). Recuerda que cada puerto tiene su propio almacenamiento en el navegador.

Para iniciar sin abrir automáticamente el navegador:

```bash
python3 scripts/iniciar_interfaz.py --no-browser
```

La opción `--port 0` permite elegir un puerto libre automáticamente y muestra la dirección real en la terminal. Es útil para pruebas; para mantener los datos de uso diario conviene conservar un puerto fijo.

## Alcance de esta versión

El servidor de inicio utiliza únicamente la biblioteca estándar de Python para servir los archivos de `frontend/`. Esta vista previa todavía no incorpora autenticación, API FastAPI, conexión MySQL/MariaDB ni el motor de cálculos académicos en Haskell.

Los reportes académicos con generación PDF y exportación Excel `.xlsx` desde el backend también siguen pendientes. La exportación CSV y la impresión del navegador son las opciones disponibles en la interfaz actual.
