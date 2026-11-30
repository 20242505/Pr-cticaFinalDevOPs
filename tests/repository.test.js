const { createTaskRepository } = require('../src/repository');

describe('Repositorio SQLite', () => {
  let repository;

  beforeEach(() => {
    repository = createTaskRepository(':memory:');
  });

  afterEach(() => repository.close());

  test('crea, busca y cuenta tareas', () => {
    const task = repository.create('Persistir con SQLite');
    expect(repository.find(task.id)).toEqual(task);
    expect(repository.count()).toBe(1);
    expect(repository.ping()).toBe(true);
  });

  test('alterna y elimina; reporta elementos inexistentes', () => {
    const task = repository.create('Probar repositorio');
    expect(repository.toggle(task.id).completada).toBe(true);
    expect(repository.toggle(999)).toBeNull();
    expect(repository.find(999)).toBeNull();
    expect(repository.remove(task.id)).toBe(true);
    expect(repository.remove(task.id)).toBe(false);
  });
});
