# Guía de instalación

## Opción A: desarrollo local

1. Instalar Git y Node.js 20 o superior.
2. Clonar el repositorio y entrar a su carpeta.
3. Ejecutar `npm ci` para instalar exactamente las versiones registradas.
4. Copiar las variables de `.env.example` a la sesión o usar los valores del README.
5. Ejecutar `npm run lint` y `npm test`.
6. Iniciar con `npm start` y abrir <http://localhost:3000>.

La carpeta configurada en `DATABASE_PATH` debe existir y permitir escritura. Si no se define la variable, la aplicación usa una base temporal en memoria.

## Opción B: Docker

```bash
docker build -t tareas-devops-itla .
docker run --rm -p 3000:3000 -v tareas_data:/app/data tareas-devops-itla
```

Verificar:

```bash
curl http://localhost:3000/health
docker inspect --format='{{json .State.Health}}' ID_O_NOMBRE
```

## Opción C: plataforma completa

Con Docker Desktop iniciado:

```bash
docker compose config --quiet
docker compose up --build -d
docker compose ps
```

Esperar a que `tareas-app` aparezca como `healthy`. Abrir la aplicación en el puerto 3000 y Grafana en el 3001.

## Variables

| Variable | Predeterminado | Uso |
|---|---|---|
| `PORT` | `3000` | Puerto HTTP |
| `DATABASE_PATH` | `:memory:` | Archivo SQLite |
| `LOG_FILE` | sin archivo | Archivo JSON que Grafana Alloy envía a Loki |
| `NODE_ENV` | sin definir | En `test` silencia los logs |

## Instalación en GitHub

```bash
git init
git add .
git commit -m "Proyecto final DevOps"
git branch -M main
git remote add origin https://github.com/USUARIO/REPOSITORIO.git
git push -u origin main
```

Después, habilitar GitHub Actions como fuente de Pages. No hace falta crear secretos: `GITHUB_TOKEN` lo proporciona GitHub.
