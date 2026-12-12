import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Configuración de Vite. base './' permite abrir el sitio desde cualquier ruta o carpeta.
// En desarrollo, /api se redirige al servidor Node (npm run server); en producción el mismo servidor entrega dist y la API.
export default defineConfig({
  plugins: [react()],
  base: './',
  server: { proxy: { '/api': 'http://localhost:3001' } },
});
