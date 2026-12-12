// Punto de entrada: npm run server (desarrollo) y npm start (producción, sirve también la carpeta dist)
import { fileURLToPath } from 'node:url';
import { crearServidor } from './app.js';

export { crearServidor } from './app.js';
export { recomendar } from './servicios/ia.js';
export { hashear } from './auth.js';

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const puerto = process.env.PORT || 3001;
  if (!process.env.TOKEN_SECRET) {
    console.warn('Aviso: define TOKEN_SECRET para que las sesiones sobrevivan a un reinicio del servidor.');
  }
  crearServidor(undefined, { sembrar: true }).listen(puerto, () => console.log(`Bodeguita en http://localhost:${puerto} (API en /api, documentación en /api/docs)`));
}
