// Acceso a SQLite (node:sqlite, Node >= 22.5). Cada tabla guarda (id, data JSON).
// Optimizaciones: sentencias preparadas reutilizadas, modo WAL e índices sobre campos del JSON.
import { DatabaseSync } from 'node:sqlite';

export const TABLAS = ['usuarios', 'productos', 'compras', 'ajustes', 'ventas', 'movimientos'];

// Índices de expresión: aceleran las búsquedas por campos que están dentro del JSON
const INDICES = [
  ['usuarios', 'usuario'],
  ['movimientos', 'productoId'],
  ['ventas', 'fecha'],
  ['compras', 'fecha'],
];

let ultimoId = 0;
/** Genera un id único y creciente (Date.now() se repite si se llama varias veces en el mismo milisegundo). */
export function nuevoId() {
  const t = Date.now();
  ultimoId = t > ultimoId ? t : ultimoId + 1;
  return ultimoId;
}

/**
 * Abre (o crea) la base de datos y devuelve sus operaciones.
 * @param {string} archivo ruta del archivo .db o ':memory:'
 */
export function abrirBase(archivo) {
  const bd = new DatabaseSync(archivo);
  bd.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;');
  TABLAS.forEach((t) => bd.exec(`CREATE TABLE IF NOT EXISTS ${t} (id INTEGER PRIMARY KEY, data TEXT NOT NULL)`));
  bd.exec('CREATE TABLE IF NOT EXISTS meta (clave TEXT PRIMARY KEY, valor INTEGER NOT NULL)');
  INDICES.forEach(([t, campo]) =>
    bd.exec(`CREATE INDEX IF NOT EXISTS idx_${t}_${campo} ON ${t}(json_extract(data, '$.${campo}'))`));

  const cache = new Map();
  /** Sentencia preparada reutilizable (evita volver a compilar el SQL en cada petición). */
  const sentencia = (sql) => {
    if (!cache.has(sql)) cache.set(sql, bd.prepare(sql));
    return cache.get(sql);
  };
  const tabla = (t) => {
    if (!TABLAS.includes(t)) throw new Error('Tabla desconocida: ' + t);
    return t;
  };

  return {
    bd,
    nuevoId,
    listar: (t) => sentencia(`SELECT data FROM ${tabla(t)} ORDER BY id`).all().map((f) => JSON.parse(f.data)),
    buscar(t, id) {
      const f = sentencia(`SELECT data FROM ${tabla(t)} WHERE id=?`).get(id);
      return f ? JSON.parse(f.data) : null;
    },
    guardar: (t, d) => sentencia(`INSERT OR REPLACE INTO ${tabla(t)} (id, data) VALUES (?, ?)`).run(d.id, JSON.stringify(d)),
    borrar: (t, id) => sentencia(`DELETE FROM ${tabla(t)} WHERE id=?`).run(id),
    vacia: (t) => sentencia(`SELECT COUNT(*) AS n FROM ${tabla(t)}`).get().n === 0,

    /** Busca un usuario por su nombre de usuario usando el índice (sin leer toda la tabla). */
    buscarUsuario(usuario) {
      const f = sentencia("SELECT data FROM usuarios WHERE json_extract(data, '$.usuario') = ?").get(usuario);
      return f ? JSON.parse(f.data) : null;
    },

    /** Historial de un producto (lo más reciente primero), usando el índice de productoId. */
    movimientosDe(productoId) {
      return sentencia("SELECT data FROM movimientos WHERE json_extract(data, '$.productoId') = ? ORDER BY id DESC")
        .all(productoId).map((f) => JSON.parse(f.data));
    },

    /** Unidades vendidas por producto, calculadas dentro de SQLite (sin traer todas las ventas a JavaScript). */
    unidadesVendidas() {
      const filas = sentencia(`SELECT json_extract(i.value, '$.id') AS producto, SUM(json_extract(i.value, '$.cantidad')) AS n
        FROM ventas, json_each(ventas.data, '$.items') AS i GROUP BY producto`).all();
      return Object.fromEntries(filas.map((f) => [f.producto, f.n]));
    },

    /** Siguiente número correlativo (para las boletas). Debe llamarse dentro de una transacción. */
    siguienteNumero(clave) {
      const fila = sentencia('SELECT valor FROM meta WHERE clave=?').get(clave);
      const n = (fila ? fila.valor : 0) + 1;
      sentencia('INSERT OR REPLACE INTO meta (clave, valor) VALUES (?, ?)').run(clave, n);
      return n;
    },

    /** Ejecuta fn de forma atómica: o se guardan todos los cambios o ninguno. */
    transaccion(fn) {
      bd.exec('BEGIN IMMEDIATE');
      try {
        const r = fn();
        bd.exec('COMMIT');
        return r;
      } catch (e) {
        bd.exec('ROLLBACK');
        throw e;
      }
    },
    cerrar: () => bd.close(),
  };
}
