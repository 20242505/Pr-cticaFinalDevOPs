# DevTasks — Pipeline DevOps ITLA

Proyecto final de **Electiva 1: Introducción a DevOps (ITLA 2026-C-3)**. Es una aplicación web para administrar tareas, respaldada por Node.js, Express y SQLite, con pruebas automatizadas, contenedor de producción, CI/CD, métricas, logs centralizados y alertas.

> Repositorio público: <https://github.com/20242505/Pr-cticaFinalDevOPs>. Antes de presentar, sustituir `NOMBRE 1`, `NOMBRE 2` y `NOMBRE 3` por los integrantes y confirmar las URLs de Pages y GHCR después de la primera ejecución exitosa del workflow.

## Integrantes

PEDRO EUSEBIO - 20242505

## Resultado

| Requisito | Implementación |
|---|---|
| Aplicación web | Frontend HTML/CSS/JS accesible y API REST Express |
| Base de datos | SQLite persistente mediante `better-sqlite3` |
| Pruebas | 17 pruebas unitarias y de integración con Jest/Supertest |
| Análisis estático | ESLint; el pipeline falla ante errores |
| Cobertura | Umbral global mínimo de 80% en líneas, ramas, funciones y sentencias |
| Contenedor | Docker multi-stage, usuario sin privilegios y healthcheck |
| CI/CD | GitHub Actions: calidad → imagen GHCR + GitHub Pages |
| Métricas | Prometheus y dashboard Grafana aprovisionado |
| Logs | JSON → archivo compartido → Grafana Alloy → Loki → Grafana |
| Alertas | App caída, tasa de 5xx y latencia p95 alta |

## Arquitectura

```mermaid
flowchart LR
    U[Usuario] -->|HTTP :3000| A[Node.js / Express]
    A --> DB[(SQLite)]
    A -->|/metrics| P[Prometheus]
    A -->|logs JSON| AL[Grafana Alloy]
    AL --> L[Loki]
    P --> AM[Alertmanager]
    P --> G[Grafana :3001]
    L --> G
    GH[GitHub Actions] -->|imagen| CR[GHCR]
    GH -->|frontend estático| GP[GitHub Pages]
```

La versión de GitHub Pages funciona como demo con `localStorage`. La aplicación completa —API, SQLite y observabilidad— se ejecuta mediante Docker Compose o con Node.js.

## Inicio rápido

Requisitos: Git, Node.js 20+ y, para la solución completa, Docker Desktop.

```bash
git clone URL_DEL_REPOSITORIO
cd NOMBRE_DEL_REPOSITORIO
npm ci
npm test
npm start
```

Abrir <http://localhost:3000>. Por defecto, la ejecución directa usa SQLite en memoria. Para persistir los datos:

```powershell
New-Item -ItemType Directory -Force data
$env:DATABASE_PATH = "./data/tareas.db"
$env:LOG_FILE = "./data/app.log"
npm start
```

En Bash:

```bash
mkdir -p data
DATABASE_PATH=./data/tareas.db LOG_FILE=./data/app.log npm start
```

## Ejecutar toda la plataforma

```bash
docker compose up --build -d
docker compose ps
```

| Servicio | URL | Credenciales |
|---|---|---|
| Aplicación | <http://localhost:3000> | No requiere |
| Prometheus | <http://localhost:9090> | No requiere |
| Alertmanager | <http://localhost:9093> | No requiere |
| Grafana | <http://localhost:3001> | `admin` / `admin` |
| Loki | <http://localhost:3100/ready> | No requiere |
| Grafana Alloy | <http://localhost:12345> | No requiere |

Grafana carga automáticamente el dashboard **Proyecto DevOps / Tareas DevOps — Operaciones** y las fuentes Prometheus y Loki. La contraseña incluida es solo para la demostración local; en un entorno real se inyectaría como secreto.

Para detener sin borrar los datos:

```bash
docker compose down
```

Para reiniciar completamente los volúmenes locales (acción destructiva):

```bash
docker compose down --volumes
```

## API

| Método | Ruta | Propósito | Respuestas principales |
|---|---|---|---|
| `GET` | `/health` | Salud de API y SQLite | 200/503 |
| `GET` | `/api/tareas` | Listar tareas | 200 |
| `POST` | `/api/tareas` | Crear una tarea | 201/400 |
| `PATCH` | `/api/tareas/:id` | Alternar completada | 200/404 |
| `DELETE` | `/api/tareas/:id` | Eliminar tarea | 204/404 |
| `GET` | `/metrics` | Métricas Prometheus | 200 |
| `GET` | `/api/metrics` | Resumen legible en JSON | 200 |

Ejemplo:

```bash
curl -X POST http://localhost:3000/api/tareas \
  -H "Content-Type: application/json" \
  -d '{"titulo":"Preparar demo del pipeline"}'
curl http://localhost:3000/api/tareas
```

## Calidad y pruebas

```bash
npm run lint
npm test
```

Las pruebas de `tests/app.test.js` ejercitan la API completa contra SQLite en memoria. `tests/repository.test.js` valida la persistencia de forma unitaria y `tests/logger.test.js` valida los logs JSON. Jest genera el reporte navegable en `coverage/lcov-report/index.html`.

El umbral está en `package.json`; si cualquier métrica global baja de 80%, el comando y el pipeline fallan.

## Pipeline CI/CD

El workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) se ejecuta en cada `push` y `pull_request` hacia `main`:

1. **Calidad:** checkout, Node 20, `npm ci`, ESLint, Jest y cobertura.
2. **Artefacto:** conserva el reporte de cobertura durante 14 días.
3. **Contenedor:** Buildx construye la imagen en todo PR; en un push a `main` inicia sesión con `GITHUB_TOKEN` y publica `latest` y `sha-…` en `ghcr.io/USUARIO/REPOSITORIO`.
4. **Despliegue:** después de aprobar calidad, publica `public/` en GitHub Pages.

No se almacena ningún token manual. El workflow usa permisos mínimos explícitos y el token efímero que GitHub entrega a cada ejecución.

### Activación en GitHub

1. Crear un repositorio **público** y subir este proyecto en la rama `main`.
2. En **Settings → Pages → Build and deployment → Source**, elegir **GitHub Actions**.
3. En **Actions**, comprobar que los tres jobs terminan en verde.
4. En la página del paquete, cambiar la visibilidad a pública si GHCR lo creó privado.
5. En **Settings → Actions → General**, confirmar que Workflow permissions permite escritura; el archivo ya limita el token a los permisos necesarios.

Para descargar la imagen publicada:

```bash
docker pull ghcr.io/USUARIO/REPOSITORIO:latest
docker run --rm -p 3000:3000 -v tareas_data:/app/data ghcr.io/USUARIO/REPOSITORIO:latest
```

## Observabilidad y alertas

- La aplicación produce logs JSON con fecha, nivel, método, ruta, estado y duración.
- Grafana Alloy lee `app.log` desde el volumen compartido y lo envía a Loki.
- Prometheus consulta `/metrics` cada 15 segundos.
- Grafana une las métricas y los logs en un dashboard preconfigurado.
- Alertmanager recibe las reglas activadas. Para la práctica, las alertas aparecen en su UI; el receptor se puede extender con correo, Slack o Discord sin cambiar la aplicación.

Reglas configuradas en `monitoring/prometheus/alerts.yml`:

| Alerta | Condición |
|---|---|
| `AplicacionNoDisponible` | `up == 0` durante 1 minuto |
| `ErroresHTTPAltos` | tasa de respuestas 5xx > 0.1/s durante 2 minutos |
| `LatenciaHTTPAlta` | p95 > 1 segundo durante 3 minutos |

Consulta útil de logs en Grafana Explore: `{job="tareas-devops"}`.

## Documentación del proyecto

- [Guía de instalación](docs/GUIA_INSTALACION.md)
- [Explicación del pipeline](docs/PIPELINE.md)
- [Manual de operaciones](docs/MANUAL_OPERACIONES.md)
- [Guion de presentación y demo](docs/PRESENTACION.md)
- [Lista de evidencias para entregar](docs/EVIDENCIAS.md)

## Entregables descargables

- [Código fuente en ZIP](entregables/codigo-fuente.zip)
- [Documentación del proyecto en PDF](entregables/documentacion.pdf)
- [Presentación en PowerPoint](entregables/presentacion.pptx)

## Seguridad y buenas prácticas

- El contenedor se ejecuta como usuario `node`, no como `root`.
- Helmet agrega cabeceras HTTP seguras y se oculta `X-Powered-By`.
- El cuerpo JSON está limitado a 10 KB y los títulos a 120 caracteres.
- SQLite usa restricciones de integridad y consultas preparadas.
- `.env`, base de datos, logs, dependencias y cobertura quedan fuera de Git.
- `npm ci` y `package-lock.json` garantizan instalaciones reproducibles.
- El servidor cierra SQLite correctamente al recibir `SIGTERM` o `SIGINT`.

## Lecciones aprendidas

- Separar repositorio, aplicación y servidor permite pruebas rápidas sin abrir puertos.
- Un pipeline debe detener el despliegue si la calidad falla; `needs: quality` impone esa compuerta.
- Logs, métricas y healthchecks responden preguntas distintas y se complementan.
- Etiquetar imágenes por SHA permite reproducir y revertir una versión exacta.
- Una demo estática y un contenedor ejecutable cubren públicos distintos sin pagar infraestructura.

## Licencia

MIT. Proyecto académico desarrollado para ITLA.
