import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('echolocate_local.db');

// ── INICIALIZAR TABLAS ───────────────────────────────────────
export const inicializarDB = () => {
    db.execSync(`
    CREATE TABLE IF NOT EXISTS config_local (
      id_config   INTEGER PRIMARY KEY AUTOINCREMENT,
      frase_rescate TEXT NOT NULL DEFAULT 'Echo te perdí',
      sensibilidad  REAL DEFAULT 0.5,
      tono_ia       TEXT NOT NULL DEFAULT 'logico',
      estado_servicio INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS tareas_locales (
      id_tarea    INTEGER PRIMARY KEY AUTOINCREMENT,
      descripcion TEXT NOT NULL,
      prioridad   TEXT DEFAULT 'Media',
      fecha_limite TEXT,
      sincronizado INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS log_alertas (
      id_log      INTEGER PRIMARY KEY AUTOINCREMENT,
      fecha_hora  TEXT DEFAULT (datetime('now', 'localtime')),
      tipo_alerta TEXT
    );

    CREATE TABLE IF NOT EXISTS comandos_voz (
      id_comando  INTEGER PRIMARY KEY AUTOINCREMENT,
      frase       TEXT NOT NULL,
      accion      TEXT NOT NULL
    );
  `);

  // Insertar comandos por defecto si está vacía
  const cmds = db.getAllSync('SELECT * FROM comandos_voz');
  if (cmds.length === 0) {
      const defaults = [
          ['activar alerta', 'ACTIVAR_ALERTA'],
          ['sincronizar tareas', 'SYNC_TAREAS'],
          ['modo motivador', 'MODO_MOTIVADOR'],
          ['estado dispositivo', 'ABRIR_ESTADO']
      ];
      defaults.forEach(([f, a]) => {
          db.runSync('INSERT INTO comandos_voz (frase, accion) VALUES (?, ?)', [f, a]);
      });
  }
};

// ── CONFIG LOCAL ─────────────────────────────────────────────
export const getConfig = () => {
    const result = db.getAllSync('SELECT * FROM config_local LIMIT 1');
    if (result.length === 0) {
        db.runSync(
            `INSERT INTO config_local (frase_rescate, tono_ia) VALUES (?, ?)`,
            ['Echo te perdí', 'logico']
        );
        return db.getAllSync('SELECT * FROM config_local LIMIT 1')[0];
    }
    return result[0];
};

export const actualizarConfig = (frase, tono, sensibilidad, estado_servicio = 1) => {
    const config = getConfig();
    db.runSync(
        `UPDATE config_local SET frase_rescate=?, tono_ia=?, sensibilidad=?, estado_servicio=? WHERE id_config=?`,
        [frase, tono, sensibilidad, estado_servicio, config.id_config]
    );
};

// ── TAREAS LOCALES ───────────────────────────────────────────
export const getTareasLocales = () =>
    db.getAllSync('SELECT * FROM tareas_locales ORDER BY id_tarea DESC');

export const crearTareaLocal = (descripcion, prioridad, fecha_limite = null) => {
    db.runSync(
        `INSERT INTO tareas_locales (descripcion, prioridad, fecha_limite) VALUES (?, ?, ?)`,
        [descripcion, prioridad, fecha_limite]
    );
};

export const eliminarTareaLocal = (id) => {
    db.runSync('DELETE FROM tareas_locales WHERE id_tarea=?', [id]);
};

export const marcarSincronizada = (id) => {
    db.runSync('UPDATE tareas_locales SET sincronizado=1 WHERE id_tarea=?', [id]);
};

// ── LOG DE ALERTAS ───────────────────────────────────────────
export const registrarAlerta = (tipo) => {
    db.runSync(
        `INSERT INTO log_alertas (tipo_alerta) VALUES (?)`,
        [tipo]
    );
};

export const getLogs = () =>
    db.getAllSync('SELECT * FROM log_alertas ORDER BY id_log DESC LIMIT 50');

// ── COMANDOS DE VOZ ──────────────────────────────────────────
export const getComandos = () =>
    db.getAllSync('SELECT * FROM comandos_voz ORDER BY frase ASC');

export const crearComando = (frase, accion) => {
    db.runSync(
        `INSERT INTO comandos_voz (frase, accion) VALUES (?, ?)`,
        [frase.toLowerCase(), accion]
    );
};

export const eliminarComando = (id) => {
    db.runSync('DELETE FROM comandos_voz WHERE id_comando=?', [id]);
};