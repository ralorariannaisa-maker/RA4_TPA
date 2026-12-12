// Acceso a datos: API REST (SQLite en el servidor) + sesión (usuario y token) en localStorage.
// Los datos se descargan una vez al iniciar sesión y se guardan en memoria; después de cada operación
// la pantalla pide solo las colecciones que cambiaron (refrescar).
const API = import.meta.env.VITE_API_URL || '/api';
const RECURSOS = ['usuarios', 'productos', 'compras', 'ajustes', 'ventas', 'movimientos'];
const RECIENTES_PRIMERO = ['compras', 'ajustes', 'ventas', 'movimientos']; // el servidor las entrega de la más antigua a la más reciente
const CLAVE_SESION = 'bodeguita_sesion';
const cache = {};

// ---------- Sesión ----------
function leerSesion() {
  try { return JSON.parse(localStorage.getItem(CLAVE_SESION)); } catch { return null; }
}

/** Usuario con sesión iniciada o null. */
export function obtenerSesion() {
  return leerSesion()?.usuario || null;
}

/** Guarda el usuario y el token que devolvió el servidor. */
export function iniciarSesion({ usuario, token }) {
  localStorage.setItem(CLAVE_SESION, JSON.stringify({ usuario, token }));
}

export function cerrarSesion() {
  localStorage.removeItem(CLAVE_SESION);
  RECURSOS.forEach((r) => { delete cache[r]; });
}

// ---------- API ----------
/**
 * Llama a la API con el token de sesión y maneja los errores (sin conexión, datos rechazados, sesión vencida).
 * @param {string} ruta por ejemplo '/productos'
 * @param {string} [metodo]
 * @param {object} [cuerpo]
 */
export async function api(ruta, metodo = 'GET', cuerpo) {
  const token = leerSesion()?.token;
  let r;
  try {
    r = await fetch(API + ruta, {
      method: metodo,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. Revisa que la API esté encendida.');
  }
  if (r.status === 204) return null;
  const datos = await r.json().catch(() => ({}));
  if (r.status === 401 && !ruta.startsWith('/auth')) {
    cerrarSesion();
    window.location.hash = '#/login';
    const e = new Error('Tu sesión venció. Inicia sesión de nuevo.');
    e.codigo = 401;
    throw e;
  }
  if (!r.ok) throw new Error(datos.error || 'Error del servidor (' + r.status + ')');
  return datos;
}

const ordenar = (recurso, filas) => (RECIENTES_PRIMERO.includes(recurso) ? [...filas].reverse() : filas);

/** Vuelve a pedir al servidor las colecciones indicadas (en paralelo). */
export async function refrescar(...recursos) {
  const filas = await Promise.all(recursos.map((r) => api('/' + r)));
  recursos.forEach((r, i) => { cache[r] = ordenar(r, filas[i]); });
}

/** Descarga todas las colecciones desde la base de datos. */
export const cargarTodo = () => refrescar(...RECURSOS);

/** Colección en memoria (vacía si aún no se cargó). */
export const obtener = (recurso) => cache[recurso] || [];
export const obtenerProductos = () => obtener('productos');

// ---------- Usuarios ----------
/** Inicio de sesión: el servidor compara la contraseña con su hash y devuelve { usuario, token }. */
export const validarCredenciales = (usuario, contrasena) => api('/auth/login', 'POST', { usuario, contrasena });

/** Registro: el servidor valida, guarda la contraseña con hash y devuelve el usuario creado. */
export const registrarUsuario = (datos) => api('/auth/registro', 'POST', datos);
