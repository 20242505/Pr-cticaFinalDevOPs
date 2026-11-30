const fs = require('fs');
const { createLogger } = require('../src/logger');

describe('logger JSON', () => {
  afterEach(() => jest.restoreAllMocks());

  test('puede silenciar la salida durante las pruebas', () => {
    const output = jest.spyOn(console, 'log').mockImplementation(() => {});
    createLogger({ silent: true }).info('no_visible');
    expect(output).not.toHaveBeenCalled();
  });

  test('escribe logs estructurados en consola y archivo', () => {
    const output = jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(fs, 'mkdirSync').mockImplementation(() => {});
    const append = jest.spyOn(fs, 'appendFile').mockImplementation((file, data, callback) => callback(null));
    const logger = createLogger({ logFile: 'data/app.log' });
    logger.info('solicitud_http', { estado: 200 });
    expect(JSON.parse(output.mock.calls[0][0])).toMatchObject({ nivel: 'info', mensaje: 'solicitud_http', estado: 200 });
    expect(append).toHaveBeenCalledWith('data/app.log', expect.stringContaining('solicitud_http'), expect.any(Function));
  });

  test('reporta un fallo al escribir el archivo de log', () => {
    jest.spyOn(console, 'log').mockImplementation(() => {});
    const errorOutput = jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(fs, 'mkdirSync').mockImplementation(() => {});
    jest.spyOn(fs, 'appendFile').mockImplementation((file, data, callback) => callback(new Error('sin espacio')));
    createLogger({ logFile: 'data/app.log' }).error('fallo');
    expect(errorOutput).toHaveBeenCalledWith(expect.stringContaining('sin espacio'));
  });
});
