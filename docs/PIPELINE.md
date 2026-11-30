# Documentación del pipeline

## Disparadores

El workflow corre ante `push` o `pull_request` hacia `main`. La concurrencia cancela una ejecución anterior de la misma rama para no gastar minutos ni publicar resultados obsoletos.

## Flujo

```mermaid
flowchart TD
    E[Push o pull request] --> Q[npm ci]
    Q --> L[ESLint]
    L --> T[Jest + cobertura >= 80%]
    T --> A[Artefacto de cobertura]
    T --> D[Docker Buildx]
    T --> P[GitHub Pages]
    D --> C{Push a main?}
    C -->|Sí| G[Publicar latest + sha en GHCR]
    C -->|No| V[Solo validar build]
```

## Jobs

### `quality`

Es la compuerta de calidad. Usa Node 20 y la caché de npm, instala con `npm ci`, ejecuta ESLint y las 17 pruebas. Si una prueba falla o la cobertura baja del umbral, los trabajos dependientes no se ejecutan. El reporte `coverage/` se sube como artefacto por 14 días.

### `container`

Depende de `quality`. Docker Buildx valida que el Dockerfile pueda construirse tanto en PR como en `main`. Solamente un push a `main` inicia sesión en GHCR y publica:

- `ghcr.io/usuario/repositorio:latest`
- `ghcr.io/usuario/repositorio:sha-abcdef…`

La etiqueta SHA hace posible volver a una versión inmutable. La caché `type=gha` reduce el tiempo de construcciones posteriores.

### `deploy-pages`

También depende de `quality`, pero solo corre en push a `main`. Empaqueta `public/` y lo despliega en el entorno protegido `github-pages`. La demo usa `localStorage`; el backend real se distribuye como contenedor.

## Permisos

| Permiso | Motivo |
|---|---|
| `contents: read` | Descargar el repositorio |
| `packages: write` | Publicar en GHCR |
| `pages: write` | Publicar GitHub Pages |
| `id-token: write` | Autenticación OIDC de Pages |

## Estrategia de ramas

El equipo trabaja en ramas `feature/...`, abre un pull request hacia `main` y espera el pipeline verde. Se recomienda proteger `main` exigiendo el check **Calidad y pruebas** y al menos una revisión. La integración en `main` crea los entregables desplegables automáticamente.

## Demostración rojo → verde

1. Crear una rama `demo/fallo-controlado`.
2. Cambiar temporalmente una expectativa, por ejemplo `toBe(201)` por `toBe(200)` en la prueba de creación.
3. Subir el commit y mostrar el check rojo en Actions.
4. Corregir la expectativa, hacer otro commit y mostrar el pipeline verde.
5. No mezclar el fallo intencional en `main`.

## Recuperación

- Si falla calidad, abrir el log del paso rojo, reproducir con `npm ci && npm test` y corregir.
- Si falla el build, ejecutar `docker build -t prueba .` localmente.
- Si una versión publicada está defectuosa, ejecutar la etiqueta SHA anterior o volver a desplegar el commit correcto.
- Si Pages falla, comprobar que **Settings → Pages** use GitHub Actions.
