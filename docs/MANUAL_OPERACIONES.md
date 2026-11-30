# Manual de operaciones

## Arranque y verificación

```bash
docker compose up --build -d
docker compose ps
curl http://localhost:3000/health
curl http://localhost:3000/api/metrics
```

Estado esperado de salud:

```json
{"estado":"ok","baseDeDatos":"ok"}
```

## Observación diaria

1. Abrir Grafana en <http://localhost:3001>.
2. Revisar tráfico, latencia p95, tareas y errores 5xx.
3. En **Explore → Loki**, consultar `{job="tareas-devops"}`.
4. Abrir Alertmanager en <http://localhost:9093> y comprobar alertas activas.
5. Verificar destinos de Prometheus en **Status → Target health**.

## Comandos útiles

```bash
docker compose ps
docker compose logs --tail=100 app
docker compose logs --follow prometheus
docker compose restart app
docker compose pull
docker compose up -d
```

## Incidentes

### Aplicación no disponible

1. Confirmar `docker compose ps`.
2. Consultar `docker compose logs --tail=200 app`.
3. Validar espacio de disco y permisos del volumen.
4. Reiniciar solo la app con `docker compose restart app`.
5. Si persiste, recrear sin borrar el volumen: `docker compose up -d --force-recreate app`.

### Errores HTTP altos

1. Filtrar en Loki: `{job="tareas-devops"} | json | estado >= 500`.
2. Correlacionar la hora con despliegues recientes.
3. Probar `/health` y una operación de lectura.
4. Ejecutar una versión SHA anterior de GHCR si el error comenzó tras el despliegue.

### Prometheus no recibe métricas

1. Abrir <http://localhost:3000/metrics>.
2. Comprobar que `app:3000` esté `UP` en Targets.
3. Revisar `monitoring/prometheus/prometheus.yml`.
4. Ejecutar `docker compose restart prometheus` después de corregir.

### Logs ausentes en Grafana

1. Crear una tarea para generar tráfico.
2. Confirmar que `LOG_FILE=/app/data/app.log` esté configurado.
3. Revisar logs de Grafana Alloy y Loki.
4. Confirmar la consulta `{job="tareas-devops"}` y el rango de tiempo.

## Respaldo de SQLite

Detener escrituras antes del respaldo:

```bash
docker compose stop app
docker run --rm -v plantilla-devops-itla_app_data:/source -v "${PWD}:/backup" alpine \
  cp /source/tareas.db /backup/tareas-backup.db
docker compose start app
```

El nombre real del volumen se obtiene con `docker volume ls`. Nunca copiar una ruta sin confirmar primero el volumen objetivo.

## Mantenimiento

- Revisar semanalmente dependencias con `npm outdated` y vulnerabilidades con `npm audit`.
- Conservar una etiqueta SHA conocida como estable.
- Cambiar la contraseña de Grafana fuera de una demo local.
- Configurar un receptor real de Alertmanager en producción.
- Respaldar el volumen antes de actualizar SQLite o realizar cambios de esquema.
