const request = require('supertest');
const { createApp } = require('../src/app');

describe('API de tareas', () => {
  let app;

  beforeEach(() => {
    app = createApp({ databasePath: ':memory:' });
  });

  afterEach(() => {
    app.locals.repository.close();
  });

  test('GET /health comprueba la aplicación y SQLite', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ estado: 'ok', baseDeDatos: 'ok' });
  });

  test('POST y GET crean y recuperan una tarea', async () => {
    const created = await request(app).post('/api/tareas').send({ titulo: 'Configurar pipeline' });
    const list = await request(app).get('/api/tareas');
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ id: 1, titulo: 'Configurar pipeline', completada: false });
    expect(list.body).toHaveLength(1);
    expect(list.body[0].titulo).toBe('Configurar pipeline');
  });

  test.each([
    [{}, 'El título es obligatorio'],
    [{ titulo: '   ' }, 'El título es obligatorio'],
    [{ titulo: 'x'.repeat(121) }, 'El título no puede superar 120 caracteres']
  ])('POST rechaza un título inválido', async (body, expectedError) => {
    const response = await request(app).post('/api/tareas').send(body);
    expect(response.status).toBe(400);
    expect(response.body.error).toBe(expectedError);
  });

  test('PATCH alterna el estado completado', async () => {
    await request(app).post('/api/tareas').send({ titulo: 'Escribir pruebas' });
    const completed = await request(app).patch('/api/tareas/1');
    const pending = await request(app).patch('/api/tareas/1');
    expect(completed.body.completada).toBe(true);
    expect(pending.body.completada).toBe(false);
  });

  test('PATCH de una tarea inexistente devuelve 404', async () => {
    const response = await request(app).patch('/api/tareas/99');
    expect(response.status).toBe(404);
  });

  test('DELETE elimina una tarea', async () => {
    await request(app).post('/api/tareas').send({ titulo: 'Eliminarme' });
    expect((await request(app).delete('/api/tareas/1')).status).toBe(204);
    expect((await request(app).get('/api/tareas')).body).toEqual([]);
    expect((await request(app).delete('/api/tareas/1')).status).toBe(404);
  });

  test('expone métricas Prometheus y un resumen JSON', async () => {
    await request(app).post('/api/tareas').send({ titulo: 'Medir' });
    const prometheus = await request(app).get('/metrics');
    const summary = await request(app).get('/api/metrics');
    expect(prometheus.status).toBe(200);
    expect(prometheus.text).toContain('http_requests_total');
    expect(prometheus.text).toMatch(/tareas_total\{[^}]+\} 1/);
    expect(summary.body.tareas).toBe(1);
    expect(summary.body.solicitudes).toBeGreaterThanOrEqual(3);
  });

  test('una ruta de API desconocida devuelve JSON con 404', async () => {
    const response = await request(app).get('/api/desconocida');
    expect(response.status).toBe(404);
    expect(response.body.error).toBe('Ruta no encontrada');
  });

  test('health devuelve 503 cuando SQLite no responde', async () => {
    app.locals.repository.close();
    const repository = {
      ping: () => { throw new Error('SQLite fuera de servicio'); },
      close: jest.fn()
    };
    app = createApp({ repository });
    const response = await request(app).get('/health');
    expect(response.status).toBe(503);
    expect(response.body.baseDeDatos).toBe('no disponible');
  });

  test('el manejador global oculta detalles de errores internos', async () => {
    app.locals.repository.close();
    const repository = {
      list: () => { throw new Error('detalle privado'); },
      close: jest.fn()
    };
    app = createApp({ repository });
    const response = await request(app).get('/api/tareas');
    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Error interno del servidor' });
  });
});
