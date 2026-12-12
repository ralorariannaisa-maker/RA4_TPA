// Servidor HTTP: recibe la petición, comprueba la sesión, busca la ruta y responde en JSON (con gzip si conviene).
import http from 'node:http';
import { gzipSync } from 'node:zlib';
import { abrirBase } from './db.js';
import { leerConfig } from './config.js';
import { verificarToken } from './auth.js';
import { ErrorHttp } from './errores.js';
import { encontrarRuta, mensajeMetodoNoPermitido } from './rutas.js';
import { servirEstatico } from './estaticos.js';
import { sembrarDatos } from './semilla.js';

const LIMITE_CUERPO = 1_000_000; // 1 MB

/** Lee y convierte el cuerpo JSON de la petición (con límite de tamaño). */
async function leerCuerpo(req) {
  let texto = '';
  for await (const trozo of req) {
    texto += trozo;
    if (texto.length > LIMITE_CUERPO) throw new ErrorHttp(413, 'El cuerpo de la petición es demasiado grande');
  }
  try {
    return texto ? JSON.parse(texto) : {};
  } catch {
    throw new ErrorHttp(400, 'El cuerpo no es un JSON válido');
  }
}

/** Crea la función que envía la respuesta con las cabeceras CORS y compresión gzip para respuestas grandes. */
function crearEnviar(req, res, config) {
  const cabeceras = {
    'Access-Control-Allow-Origin': config.corsOrigen,
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
  return (codigo, cuerpo, tipo = 'application/json') => {
    if (cuerpo === undefined) { res.writeHead(codigo, cabeceras); return res.end(); }
    let datos = Buffer.from(tipo === 'application/json' ? JSON.stringify(cuerpo) : cuerpo);
    const extra = { 'Content-Type': tipo + '; charset=utf-8' };
    if (datos.length > 1024 && String(req.headers['accept-encoding'] || '').includes('gzip')) {
      datos = gzipSync(datos);
      extra['Content-Encoding'] = 'gzip';
    }
    res.writeHead(codigo, { ...cabeceras, ...extra, 'Content-Length': datos.length });
    return res.end(datos);
  };
}

async function atender(req, res, ctx) {
  const { config, db } = ctx;
  const enviar = crearEnviar(req, res, config);
  try {
    const camino = new URL(req.url, 'http://x').pathname;
    if (!camino.startsWith('/api')) {
      if (servirEstatico(req, res, config.carpetaWeb, camino)) return;
      return enviar(404, { error: 'Ruta no encontrada' });
    }
    if (req.method === 'OPTIONS') return enviar(204);

    const hallada = encontrarRuta(req.method, camino);
    if (!hallada) {
      const mensaje = mensajeMetodoNoPermitido(camino);
      return mensaje ? enviar(405, { error: mensaje }) : enviar(404, { error: 'Ruta no encontrada' });
    }
    const { ruta, params } = hallada;

    // Sesión: todas las rutas no públicas exigen un token válido
    const bearer = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    const usuario = verificarToken(bearer, config.secretoToken);
    if (!ruta.publica && config.autenticar && !usuario) {
      return enviar(401, { error: 'Debes iniciar sesión para usar la API' });
    }

    const cuerpo = req.method === 'POST' || req.method === 'PUT' ? await leerCuerpo(req) : {};
    const r = await ruta.ejecutar({ db, config, params, cuerpo, usuario: usuario || '', intentos: ctx.intentos });
    if (r.html) return enviar(r.codigo, r.html, 'text/html');
    return enviar(r.codigo, r.cuerpo);
  } catch (e) {
    if (e instanceof ErrorHttp) return enviar(e.codigo, { error: e.message });
    console.error(e);
    return enviar(500, { error: 'Error interno del servidor' });
  }
}

/**
 * Crea el servidor (sin ponerlo a escuchar).
 * @param {string} [archivoBd] archivo SQLite (por defecto DB_FILE o bodeguita.db; ':memory:' para pruebas)
 * @param {{sembrar?:boolean} & Partial<ReturnType<typeof leerConfig>>} [opciones]
 */
export function crearServidor(archivoBd = process.env.DB_FILE || 'bodeguita.db', { sembrar = false, ...sobrescribir } = {}) {
  const db = abrirBase(archivoBd);
  // Datos de prueba: solo cuando la base se crea por primera vez (así borrar todo no los "revive")
  if (sembrar && db.vacia('usuarios') && db.vacia('productos')) sembrarDatos(db);
  const ctx = { db, config: leerConfig(sobrescribir), intentos: new Map() };
  const servidor = http.createServer((req, res) => atender(req, res, ctx));
  servidor.on('close', () => db.cerrar());
  return servidor;
}
