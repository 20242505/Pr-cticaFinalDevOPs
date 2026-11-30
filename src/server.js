const { createApp } = require('./app');

const port = Number(process.env.PORT) || 3000;
const app = createApp();
const server = app.listen(port, () => console.log(JSON.stringify({ nivel: 'info', mensaje: 'servidor_iniciado', puerto: port })));

function shutdown(signal) {
  console.log(JSON.stringify({ nivel: 'info', mensaje: 'apagado_iniciado', signal }));
  server.close(() => {
    app.locals.repository.close();
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
