// Configuración del servidor: se lee de variables de entorno (con valores por defecto para desarrollo).
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';

/**
 * @param {object} [sobrescribir] valores que reemplazan a los del entorno (lo usan las pruebas)
 * @returns {{corsOrigen:string, secretoToken:string, horasToken:number, permitirRegistro:boolean,
 *            autenticar:boolean, carpetaWeb:string, maxIntentos:number}}
 */
export function leerConfig(sobrescribir = {}) {
  const env = process.env;
  return {
    corsOrigen: env.CORS_ORIGIN || '*',
    // Si no se define TOKEN_SECRET se genera uno al azar: las sesiones se cierran cada vez que se reinicia el servidor
    secretoToken: env.TOKEN_SECRET || randomBytes(32).toString('hex'),
    horasToken: Number(env.TOKEN_HORAS) || 8,
    permitirRegistro: env.PERMITIR_REGISTRO !== 'false',
    autenticar: true,
    carpetaWeb: env.WEB_DIR || fileURLToPath(new URL('../dist', import.meta.url)),
    maxIntentos: 5, // intentos fallidos de login por usuario antes de bloquear 15 minutos
    ...sobrescribir,
  };
}
