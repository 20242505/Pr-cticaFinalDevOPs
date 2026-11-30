# Guion de presentación y demo

Duración sugerida: 8–10 minutos. Repartir las secciones entre los integrantes.

## Diapositiva 1 — Problema y objetivo (45 s)

- DevTasks organiza tareas de un equipo.
- Objetivo técnico: entregar cambios con calidad, trazabilidad y observabilidad.
- Tecnologías: Node.js, Express, SQLite, Docker, GitHub Actions, GHCR, Prometheus, Loki, Grafana y Alertmanager.

## Diapositiva 2 — Arquitectura (60 s)

- Mostrar el diagrama del README.
- Explicar persistencia SQLite y separación entre frontend, API y repositorio.
- Destacar que toda la solución usa herramientas gratuitas.

## Diapositiva 3 — Aplicación y pruebas (60 s)

- Crear, completar y eliminar una tarea.
- Mostrar que recargar conserva los datos.
- Ejecutar `npm test` y señalar las 17 pruebas y la cobertura mayor al 80%.

## Diapositiva 4 — Pipeline (90 s)

- Abrir `.github/workflows/ci.yml`.
- Recorrer calidad, artefacto, build/publicación de GHCR y Pages.
- Mostrar Actions en verde y el reporte de cobertura descargable.
- Explicar la demostración rojo → verde realizada en una rama.

## Diapositiva 5 — Contenedor y despliegue (60 s)

- Mostrar Dockerfile multi-stage, usuario `node` y healthcheck.
- Abrir el paquete en GHCR y enseñar las etiquetas `latest` y `sha-…`.
- Abrir la demo en GitHub Pages.

## Diapositiva 6 — Monitoreo (90 s)

- Abrir Grafana y generar tráfico desde la aplicación.
- Mostrar solicitudes, latencia, cantidad de tareas y logs.
- Abrir Prometheus Targets y Alertmanager.
- Explicar las tres reglas y detener brevemente `app` si se desea demostrar `AplicacionNoDisponible` (la regla espera 1 minuto).

## Diapositiva 7 — Desafíos y soluciones (60 s)

- Persistencia testeable: SQLite en memoria para pruebas, volumen para producción.
- Despliegue gratuito: Pages para demo y GHCR para la aplicación completa.
- Observabilidad local reproducible: toda la pila en Docker Compose.
- Seguridad: dependencias bloqueadas, usuario sin privilegios y permisos mínimos del workflow.

## Diapositiva 8 — Lecciones y cierre (45 s)

- La automatización reduce errores manuales.
- Una compuerta de calidad protege los artefactos publicados.
- Logs, métricas y alertas reducen el tiempo de diagnóstico.
- Una etiqueta por SHA mejora la recuperación.

## Lista previa a la demo

- Reemplazar nombres y matrículas en el README.
- Verificar que Docker Desktop esté iniciado.
- Ejecutar `docker compose up --build -d` al menos 5 minutos antes.
- Tener abiertas las pestañas App, Actions, GHCR, Pages, Grafana, Prometheus y Alertmanager.
- Generar varias tareas para que existan datos en el dashboard.
- Aumentar el zoom del navegador y cerrar notificaciones.
- Guardar capturas o un video corto como plan B.
