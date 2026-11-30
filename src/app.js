const express = require('express');
const helmet = require('helmet');
const path = require('path');
const client = require('prom-client');
const { createTaskRepository } = require('./repository');
const { createLogger } = require('./logger');

function createMetrics() {
  const registry = new client.Registry();
  registry.setDefaultLabels({ aplicacion: 'tareas-devops-itla' });
  client.collectDefaultMetrics({ register: registry, prefix: 'nodejs_' });

  const requests = new client.Counter({
    name: 'http_requests_total',
    help: 'Total de solicitudes HTTP procesadas',
    labelNames: ['metodo', 'ruta', 'estado'],
    registers: [registry]
  });
  const duration = new client.Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duración de las solicitudes HTTP en segundos',
    labelNames: ['metodo', 'ruta', 'estado'],
    buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2],
    registers: [registry]
  });
  const taskCount = new client.Gauge({
    name: 'tareas_total',
    help: 'Cantidad actual de tareas almacenadas',
    registers: [registry]
  });
  return { registry, requests, duration, taskCount };
}

function createApp(options = {}) {
  const app = express();
  const repository = options.repository || createTaskRepository(options.databasePath || process.env.DATABASE_PATH || ':memory:');
  const logger = options.logger || createLogger({ silent: process.env.NODE_ENV === 'test' });
  const metrics = createMetrics();
  const summary = { solicitudes: 0, errores: 0, inicio: Date.now() };

  app.locals.repository = repository;
  app.disable('x-powered-by');
  app.use(helmet({ contentSecurityPolicy: { directives: { 'script-src': ["'self'"] } } }));
  app.use(express.json({ limit: '10kb' }));

  app.use((req, res, next) => {
    summary.solicitudes += 1;
    const startedAt = process.hrtime.bigint();
    res.on('finish', () => {
      const seconds = Number(process.hrtime.bigint() - startedAt) / 1e9;
      const route = req.route ? `${req.baseUrl}${req.route.path}` : 'recurso-estatico';
      const labels = { metodo: req.method, ruta: route, estado: String(res.statusCode) };
      metrics.requests.inc(labels);
      metrics.duration.observe(labels, seconds);
      if (res.statusCode >= 500) summary.errores += 1;
      logger.info('solicitud_http', { metodo: req.method, ruta: req.path, estado: res.statusCode, duracion_ms: Math.round(seconds * 1000) });
    });
    next();
  });

  app.get('/health', (req, res) => {
    try {
      repository.ping();
      res.json({ estado: 'ok', baseDeDatos: 'ok' });
    } catch (error) {
      logger.error('fallo_healthcheck', { error: error.message });
      res.status(503).json({ estado: 'error', baseDeDatos: 'no disponible' });
    }
  });

  app.get('/metrics', async (req, res) => {
    metrics.taskCount.set(repository.count());
    res.set('Content-Type', metrics.registry.contentType);
    res.send(await metrics.registry.metrics());
  });

  app.get('/api/metrics', (req, res) => res.json({
    solicitudes: summary.solicitudes,
    errores: summary.errores,
    tareas: repository.count(),
    segundosActivo: Math.round((Date.now() - summary.inicio) / 1000)
  }));

  app.get('/api/tareas', (req, res) => res.json(repository.list()));

  app.post('/api/tareas', (req, res) => {
    const title = req.body && typeof req.body.titulo === 'string' ? req.body.titulo.trim() : '';
    if (!title) return res.status(400).json({ error: 'El título es obligatorio' });
    if (title.length > 120) return res.status(400).json({ error: 'El título no puede superar 120 caracteres' });
    return res.status(201).json(repository.create(title));
  });

  app.patch('/api/tareas/:id', (req, res) => {
    const task = repository.toggle(Number(req.params.id));
    if (!task) return res.status(404).json({ error: 'Tarea no encontrada' });
    return res.json(task);
  });

  app.delete('/api/tareas/:id', (req, res) => {
    if (!repository.remove(Number(req.params.id))) return res.status(404).json({ error: 'Tarea no encontrada' });
    return res.status(204).send();
  });

  app.use(express.static(path.join(__dirname, '..', 'public')));

  app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    logger.error('error_no_controlado', { metodo: req.method, ruta: req.path, error: error.message });
    return res.status(500).json({ error: 'Error interno del servidor' });
  });

  return app;
}

module.exports = { createApp };
