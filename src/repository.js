const Database = require('better-sqlite3');

function mapTask(row) {
  if (!row) return null;
  return {
    id: row.id,
    titulo: row.titulo,
    completada: Boolean(row.completada),
    creadaEn: row.creada_en
  };
}

function createTaskRepository(databasePath = ':memory:') {
  const database = new Database(databasePath);
  database.pragma('journal_mode = WAL');
  database.exec(`
    CREATE TABLE IF NOT EXISTS tareas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo TEXT NOT NULL CHECK(length(titulo) BETWEEN 1 AND 120),
      completada INTEGER NOT NULL DEFAULT 0 CHECK(completada IN (0, 1)),
      creada_en TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const queries = {
    list: database.prepare('SELECT * FROM tareas ORDER BY id DESC'),
    find: database.prepare('SELECT * FROM tareas WHERE id = ?'),
    create: database.prepare('INSERT INTO tareas (titulo) VALUES (?)'),
    toggle: database.prepare(`
      UPDATE tareas
      SET completada = CASE completada WHEN 0 THEN 1 ELSE 0 END
      WHERE id = ?
    `),
    remove: database.prepare('DELETE FROM tareas WHERE id = ?'),
    count: database.prepare('SELECT COUNT(*) AS total FROM tareas'),
    ping: database.prepare('SELECT 1 AS ok')
  };

  return {
    list() {
      return queries.list.all().map(mapTask);
    },
    find(id) {
      return mapTask(queries.find.get(id));
    },
    create(title) {
      const result = queries.create.run(title);
      return this.find(result.lastInsertRowid);
    },
    toggle(id) {
      const result = queries.toggle.run(id);
      return result.changes ? this.find(id) : null;
    },
    remove(id) {
      return queries.remove.run(id).changes > 0;
    },
    count() {
      return queries.count.get().total;
    },
    ping() {
      return queries.ping.get().ok === 1;
    },
    close() {
      database.close();
    }
  };
}

module.exports = { createTaskRepository };
