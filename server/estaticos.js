// Sirve la aplicación compilada (carpeta dist) para que una sola URL entregue el sitio y la API.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { gzipSync } from 'node:zlib';

const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};
const COMPRIMIBLES = new Set(['.html', '.js', '.css', '.json', '.svg', '.txt']);
const memoria = new Map(); // archivo -> { crudo, gzip }: se lee y comprime una sola vez

/**
 * Responde con un archivo de la carpeta web. Devuelve false si no hay carpeta o el archivo no existe.
 * Protege contra rutas como "/../secreto" y usa caché larga para los archivos con hash (assets/).
 */
export function servirEstatico(req, res, carpeta, ruta) {
  if (!['GET', 'HEAD'].includes(req.method) || !existsSync(carpeta)) return false;
  let relativa = normalize(decodeURIComponent(ruta)).replace(/^([/\\])+/, '');
  if (relativa === '' || relativa.endsWith(sep)) relativa += 'index.html';
  const archivo = join(carpeta, relativa);
  if (!archivo.startsWith(carpeta) || !existsSync(archivo) || !statSync(archivo).isFile()) return false;

  const ext = extname(archivo);
  if (!memoria.has(archivo)) {
    const crudo = readFileSync(archivo);
    memoria.set(archivo, { crudo, gzip: COMPRIMIBLES.has(ext) ? gzipSync(crudo) : null });
  }
  const { crudo, gzip } = memoria.get(archivo);
  const usaGzip = gzip && String(req.headers['accept-encoding'] || '').includes('gzip');
  const cuerpo = usaGzip ? gzip : crudo;
  res.writeHead(200, {
    'Content-Type': TIPOS[ext] || 'application/octet-stream',
    'Content-Length': cuerpo.length,
    'Cache-Control': relativa.startsWith('assets') ? 'public, max-age=31536000, immutable' : 'no-cache',
    ...(usaGzip ? { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' } : {}),
  });
  res.end(req.method === 'HEAD' ? undefined : cuerpo);
  return true;
}
