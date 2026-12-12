// Contraseñas con hash (scrypt + sal) y tokens de sesión firmados (HMAC-SHA256, sin dependencias).
import { scryptSync, randomBytes, timingSafeEqual, createHmac } from 'node:crypto';

/** Devuelve "sal:hash" para guardar la contraseña sin texto plano. */
export function hashear(clave) {
  const sal = randomBytes(16).toString('hex');
  return sal + ':' + scryptSync(clave, sal, 32).toString('hex');
}

/** Compara una contraseña con el "sal:hash" guardado (comparación de tiempo constante). */
export function coincide(clave, guardada = '') {
  const [sal, hash] = guardada.split(':');
  if (!hash) return false;
  const a = scryptSync(clave, sal, 32);
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Usuario sin su contraseña (lo único que sale por la API). */
export const publico = ({ contrasena, ...resto }) => resto;

const b64 = (x) => Buffer.from(x).toString('base64url');
const firmar = (cuerpo, secreto) => createHmac('sha256', secreto).update(cuerpo).digest('base64url');

/**
 * Crea un token "cuerpo.firma" con el usuario y la hora de vencimiento.
 * @param {string} usuario nombre de usuario
 * @param {string} secreto clave con la que se firma
 * @param {number} horas duración del token
 */
export function crearToken(usuario, secreto, horas = 8) {
  const cuerpo = b64(JSON.stringify({ u: usuario, exp: Date.now() + horas * 3600_000 }));
  return cuerpo + '.' + firmar(cuerpo, secreto);
}

/** Devuelve el nombre de usuario del token, o null si la firma es falsa o el token venció. */
export function verificarToken(token, secreto) {
  const [cuerpo, firma] = String(token || '').split('.');
  if (!cuerpo || !firma) return null;
  const esperada = firmar(cuerpo, secreto);
  const a = Buffer.from(firma);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const { u, exp } = JSON.parse(Buffer.from(cuerpo, 'base64url').toString());
    return exp > Date.now() ? u : null;
  } catch {
    return null;
  }
}

/** Valida los datos de registro. Devuelve el mensaje de error o ''. */
export function validarRegistro(d) {
  if (!String(d.nombres || '').trim()) return 'El nombre es obligatorio';
  if (!/^\S+@\S+\.\S+$/.test(String(d.correo || '').trim())) return 'El correo no es válido';
  if (!String(d.usuario || '').trim()) return 'El usuario es obligatorio';
  if (String(d.contrasena || '').length < 8) return 'La contraseña debe tener al menos 8 caracteres';
  return '';
}
