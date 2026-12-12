// Tabla de rutas de la API. Cada ruta dice su método, su patrón, si es pública y qué función la atiende.
// Una función recibe el contexto { db, config, params, cuerpo, usuario, intentos } y devuelve { codigo, cuerpo }.
import { ErrorHttp } from './errores.js';
import { TABLAS } from './db.js';
import { coincide, crearToken, hashear, publico, validarRegistro } from './auth.js';
import { crearProducto, editarProducto, eliminarProducto } from './servicios/productos.js';
import { registrarVenta } from './servicios/ventas.js';
import { registrarCompra } from './servicios/compras.js';
import { registrarAjuste } from './servicios/ajustes.js';
import { recomendar, responderIA } from './servicios/ia.js';
import { ESPECIFICACION, paginaDocs } from './openapi.js';

const ok = (cuerpo, codigo = 200) => ({ codigo, cuerpo });
const idDe = (params) => Number(params.id);

// ---------- Autenticación ----------
function login({ db, config, cuerpo, intentos }) {
  const nombre = String(cuerpo.usuario || '').trim();
  const registro = intentos.get(nombre);
  if (registro && registro.n >= config.maxIntentos && registro.hasta > Date.now()) {
    throw new ErrorHttp(429, 'Demasiados intentos fallidos. Espera 15 minutos e inténtalo de nuevo');
  }
  const u = db.buscarUsuario(nombre);
  if (!u || !coincide(String(cuerpo.contrasena || ''), u.contrasena)) {
    intentos.set(nombre, { n: (registro && registro.hasta > Date.now() ? registro.n : 0) + 1, hasta: Date.now() + 15 * 60_000 });
    throw new ErrorHttp(401, 'Usuario o contraseña incorrectos');
  }
  intentos.delete(nombre);
  return ok({ usuario: publico(u), token: crearToken(u.usuario, config.secretoToken, config.horasToken) });
}

function registro({ db, config, cuerpo }) {
  if (!config.permitirRegistro) throw new ErrorHttp(403, 'El registro de usuarios está desactivado');
  const mensaje = validarRegistro(cuerpo);
  if (mensaje) throw new ErrorHttp(400, mensaje);
  const usuario = cuerpo.usuario.trim();
  if (db.buscarUsuario(usuario)) throw new ErrorHttp(409, 'Ese usuario ya existe');
  const nuevo = { id: db.nuevoId(), nombres: cuerpo.nombres.trim(), correo: cuerpo.correo.trim(), usuario, contrasena: hashear(cuerpo.contrasena) };
  db.guardar('usuarios', nuevo);
  return ok(publico(nuevo), 201);
}

// ---------- Lectura genérica ----------
function listar({ db, params }) {
  if (!TABLAS.includes(params.recurso)) throw new ErrorHttp(404, 'Recurso no encontrado');
  const filas = db.listar(params.recurso);
  return ok(params.recurso === 'usuarios' ? filas.map(publico) : filas);
}

function obtener({ db, params }) {
  if (!TABLAS.includes(params.recurso)) throw new ErrorHttp(404, 'Recurso no encontrado');
  const d = db.buscar(params.recurso, idDe(params));
  if (!d) throw new ErrorHttp(404, 'No existe el registro');
  return ok(params.recurso === 'usuarios' ? publico(d) : d);
}

// ---------- Rutas ----------
export const RUTAS = [
  { metodo: 'GET', patron: '/api/salud', publica: true, ejecutar: () => ok({ estado: 'ok' }) },
  { metodo: 'GET', patron: '/api/openapi.json', publica: true, ejecutar: () => ok(ESPECIFICACION) },
  { metodo: 'GET', patron: '/api/docs', publica: true, ejecutar: () => ({ codigo: 200, html: paginaDocs() }) },
  { metodo: 'POST', patron: '/api/auth/login', publica: true, ejecutar: login },
  { metodo: 'POST', patron: '/api/auth/registro', publica: true, ejecutar: registro },

  { metodo: 'GET', patron: '/api/ia/recomendaciones', ejecutar: ({ db }) => ok(recomendar(db.listar('productos'), db.unidadesVendidas())) },
  {
    metodo: 'POST', patron: '/api/ia/chat',
    async ejecutar({ db, cuerpo }) {
      if (!String(cuerpo.pregunta || '').trim()) throw new ErrorHttp(400, 'Escribe una pregunta');
      return ok(await responderIA(cuerpo.pregunta, db.listar('productos'), db.unidadesVendidas()));
    },
  },

  // Operaciones de negocio (transaccionales)
  { metodo: 'POST', patron: '/api/ventas', ejecutar: ({ db, cuerpo, usuario }) => ok(registrarVenta(db, cuerpo, usuario), 201) },
  { metodo: 'POST', patron: '/api/compras', ejecutar: ({ db, cuerpo, usuario }) => ok(registrarCompra(db, cuerpo, usuario), 201) },
  { metodo: 'POST', patron: '/api/ajustes', ejecutar: ({ db, cuerpo, usuario }) => ok(registrarAjuste(db, cuerpo, usuario), 201) },

  // Productos: CRUD completo + historial
  { metodo: 'GET', patron: '/api/productos/:id/historial', ejecutar: ({ db, params }) => ok(db.movimientosDe(idDe(params))) },
  { metodo: 'POST', patron: '/api/productos', ejecutar: ({ db, cuerpo, usuario }) => ok(crearProducto(db, cuerpo, usuario), 201) },
  { metodo: 'PUT', patron: '/api/productos/:id', ejecutar: ({ db, params, cuerpo, usuario }) => ok(editarProducto(db, idDe(params), cuerpo, usuario)) },
  { metodo: 'DELETE', patron: '/api/productos/:id', ejecutar: ({ db, params }) => { eliminarProducto(db, idDe(params)); return { codigo: 204 }; } },

  // Lectura de cualquier colección (usuarios sin contraseña)
  { metodo: 'GET', patron: '/api/:recurso', ejecutar: listar },
  { metodo: 'GET', patron: '/api/:recurso/:id', ejecutar: obtener },
];

/**
 * Busca la ruta que coincide con el método y el camino.
 * @returns {{ruta: object, params: object}|null}
 */
export function encontrarRuta(metodo, camino) {
  const partes = camino.split('/').filter(Boolean);
  for (const ruta of RUTAS) {
    if (ruta.metodo !== metodo) continue;
    const patron = ruta.patron.split('/').filter(Boolean);
    if (patron.length !== partes.length) continue;
    const params = {};
    const coincideTodo = patron.every((p, i) => (p.startsWith(':') ? ((params[p.slice(1)] = decodeURIComponent(partes[i])), true) : p === partes[i]));
    if (coincideTodo) return { ruta, params };
  }
  return null;
}

/** Mensaje cuando la ruta existe pero el método no está permitido (405), o null si la ruta no existe (404). */
export function mensajeMetodoNoPermitido(camino) {
  const recurso = camino.split('/').filter(Boolean)[1];
  if (recurso === 'usuarios') return 'Usa /api/auth/registro para crear usuarios';
  if (['ventas', 'compras', 'ajustes'].includes(recurso)) return 'Este registro no se puede modificar ni borrar: se crea con POST y queda como constancia';
  if (TABLAS.includes(recurso)) return 'Método no permitido';
  return null;
}
