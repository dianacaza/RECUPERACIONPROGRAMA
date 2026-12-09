# Avances y pendientes

Actualizado: 7 de diciembre de 2026, zona America/Mexico_City.

## Punto desde el que retomar

Preparación base verificada en Linux Mint. Después, el usuario solicitó explícitamente una interfaz gráfica. Se adelantó la vista local del frontend para poder abrir y explorar el sistema en el navegador. La persistencia SQL, la API, la autenticación y el motor académico siguen pendientes; las pantallas no demuestran su integración.

| Etapa | Estado | Evidencia o siguiente actividad |
|---|---|---|
| 1. Preparación del entorno | Base comprobada; requisitos SQL pendientes | Estructura, `.venv`, VS Code y diagnóstico reproducible creados. |
| 2. Instalación y configuración de Haskell | Instalación detectada; configuración del proyecto pendiente | GHC 9.4.7 y Cabal 3.8.1.0 funcionan. No reinstalar. Falta crear y verificar el proyecto Cabal. |
| 3. Motor de cálculos | Pendiente | Definir tipos, reglas académicas, contrato JSON y pruebas de funciones puras. |
| 4. Base de datos | Pendiente | Resolver MySQL/XAMPP, verificar servidor y acceso; después diseñar esquema y restricciones. |
| 5. Backend FastAPI | Pendiente | Instalar dependencias en `.venv`, fijar versiones e implementar API y seguridad. |
| 6. Frontend | Interfaz local implementada; integración pendiente | Panel, formularios, tablas y estadísticas de ejemplo con almacenamiento en el navegador. |
| 7. Integración | Pendiente | Conectar API, ejecutable Haskell y persistencia. |
| 8. Estadísticas y reportes | Pendiente | Implementar gráficas y exportaciones PDF/Excel con datos de prueba. |
| 9. Pruebas generales | Pendiente | Verificar permisos, flujos completos y errores. |
| 10. Documentación y presentación | Pendiente | Completar documentación técnica y demostración universitaria. |

## Comprobaciones terminadas

- Python 3.12.3 y pip 24.0 disponibles.
- Entorno virtual creado y aislado; no se heredaron paquetes globales.
- GHC 9.4.7 y Cabal 3.8.1.0 disponibles.
- Programa Haskell temporal compilado con `-Wall -Werror`.
- Python ejecutó ese binario y comprobó la salida `55`.
- VS Code 1.123.0 y Git 2.43.0 detectados.
- No se importaron datos personales ni se conectó a ninguna base existente.

El ensayo entre procesos valida la capacidad básica del entorno. El motor académico y el intercambio JSON todavía no están implementados ni comprobados. Las cifras del frontend son una vista previa calculada en JavaScript; no se presentan como resultados Haskell.

## Interfaz gráfica solicitada

- `frontend/index.html`, `styles.css` y `app.js`: aplicación web local sin dependencias externas.
- `scripts/iniciar_interfaz.py` y `.sh`: servidor estático limitado a `frontend/` con apertura automática del navegador.
- `docs/02-interfaz.md`: inicio, cierre, almacenamiento local y alcance.
- Datos iniciales ficticios y reglas de vista previa ajustables; no se cargó información personal real.
- Las exportaciones actuales son CSV e impresión del navegador. PDF y Excel desde backend siguen pendientes.

## Pendientes y decisiones

1. Revisar la interfaz gráfica con el usuario y retomar después la configuración del proyecto Haskell sin reinstalar herramientas ya comprobadas.
2. Resolver antes de la etapa 4 si la evaluación exige Oracle MySQL o acepta MariaDB de XAMPP. No asumir sustitución: el requisito original prohíbe cambios de tecnología sin consulta.
3. Verificar disponibilidad y configuración del servidor SQL. La presencia del comando `mysql` no valida una conexión.
4. Definir antes de la etapa 3 la escala de notas, el umbral de aprobación, el redondeo y el tratamiento de calificaciones ausentes. Esas reglas no se inventaron durante la preparación.

No hay un error del código del proyecto conocido al guardar este avance. No se ha validado el funcionamiento de la aplicación completa.

## Verificación de la interfaz en navegador

Crear, editar, buscar y eliminar registros de prueba funcionó. Las notas 88, 90 y 92 con pesos 30%, 30% y 40% devolvieron 90.2 y se conservaron al recargar. Se rechazó superar 100% de ponderación. El CSV filtrado descargó un resultado con promedio 78.5. Menú móvil, Escape y foco comprobados; no hubo errores de consola al terminar.

Evidencia: `evidencias-interfaz.json`, `evidencias-servidor.json`, `evidencias-logica.json` y `interfaz.jpg`. La restauración de ejemplos no se ejecutó por rechazo de la revisión automática; se conservó el almacenamiento local. El servidor de pruebas se detuvo. Para abrir la GUI: `bash scripts/iniciar_interfaz.sh` desde la raíz del proyecto.
