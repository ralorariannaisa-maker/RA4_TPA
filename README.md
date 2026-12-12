# Bodeguita

Versión final (RA4 – Taller de Programación de Aplicaciones) de una app web para una bodega: inventario, compras y ventas.
React + Vite (cliente) y API REST en Node.js con SQLite (`bodeguita.db`), asistente de IA (OpenAI opcional). Requiere **Node.js 22.5 o superior**. Moneda: sol (S/).

## Qué incluye
- **Ventas** con pago en efectivo, **Yape o Plin**, **tarjeta (Visa, Mastercard..., crédito o débito)** o combinados, y **boleta de venta**.
- **Compras** de **varios productos** con **proveedor**, **boleta de compra** y **búsqueda** por texto y fechas.
- **Productos** con resumen, filtros, estado de stock e **historial de cambios de stock** de cada producto.
- Sesión con token, API documentada (`/api/docs`), pruebas automáticas y configuración para Render.

## Comandos

```bash
npm install
npm run server   # API en http://localhost:3001
npm run dev      # abre http://localhost:5173 (otra terminal)
npm test         # 37 pruebas
npm run bench    # mediciones antes/después
npm run build    # genera dist/
npm start        # producción: entrega dist/ y la API en un solo puerto
```

## Usuario de prueba
`admin` / `Admin123` (o crea el tuyo en Registro; en producción usa `PERMITIR_REGISTRO=false`).

## Documentación
- [Manual de usuario](docs/MANUAL_USUARIO.md)
- [Documentación técnica](docs/DOCUMENTACION_TECNICA.md) (arquitectura, API, variables, despliegue en Render, solución de problemas)
- [Informe RA4](DOCUMENTACION_RA4.md)
- API interactiva: `/api/docs` · Postman: `postman/Bodeguita-RA4.postman_collection.json`

## Cambiar los datos de las boletas
Edita `src/config/negocio.js` (nombre, RUC, dirección).

## Paleta y tipografía
Verde `#1F6F4A`, verde oscuro `#14513A`, verde claro `#E3F1E9`, ámbar `#F2A900`, ámbar claro `#FFF3D1`, rojo `#B3261E`, fondo `#F6F5F0`. Tipografía **Inter** (con `system-ui` de respaldo).
