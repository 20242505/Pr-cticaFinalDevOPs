const fs = require('fs');
const path = require('path');

function createLogger({ silent = false, logFile = process.env.LOG_FILE } = {}) {
  if (logFile) fs.mkdirSync(path.dirname(logFile), { recursive: true });

  function write(level, message, fields = {}) {
    if (silent) return;
    const entry = JSON.stringify({
      timestamp: new Date().toISOString(),
      nivel: level,
      mensaje: message,
      ...fields
    });
    console.log(entry);
    if (logFile) {
      fs.appendFile(logFile, `${entry}\n`, error => {
        if (error) console.error(JSON.stringify({ nivel: 'error', mensaje: 'No se pudo escribir el log', error: error.message }));
      });
    }
  }

  return {
    info: (message, fields) => write('info', message, fields),
    error: (message, fields) => write('error', message, fields)
  };
}

module.exports = { createLogger };
