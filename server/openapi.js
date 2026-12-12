// Documentación OpenAPI 3 de la API (se sirve en /api/openapi.json y se muestra en /api/docs con Swagger UI).
const seguro = [{ bearerAuth: [] }];
const json = (esquema) => ({ 'application/json': { schema: esquema } });
const cuerpo = (esquema, ejemplo) => ({ required: true, content: { 'application/json': { schema: esquema, ...(ejemplo ? { example: ejemplo } : {}) } } });
const resp = (descripcion, esquema) => ({ description: descripcion, ...(esquema ? { content: json(esquema) } : {}) });
const error = (descripcion) => resp(descripcion, { $ref: '#/components/schemas/Error' });
const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'integer' } };

export const ESPECIFICACION = {
  openapi: '3.0.3',
  info: { title: 'API de Bodeguita', version: '2.0.0', description: 'Inventario, compras y ventas de una bodega. Todas las rutas (salvo salud, docs y auth) exigen el token que devuelve /auth/login en la cabecera Authorization: Bearer <token>.' },
  servers: [{ url: '/api' }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer' } },
    schemas: {
      Error: { type: 'object', properties: { error: { type: 'string' } } },
      Producto: { type: 'object', properties: { id: { type: 'integer' }, nombre: { type: 'string' }, categoria: { type: 'string' }, precioCompra: { type: 'number' }, precioVenta: { type: 'number' }, stock: { type: 'integer' }, stockMin: { type: 'integer' } } },
      Pago: { type: 'object', properties: { pagoEfectivo: { type: 'number' }, pagoDigital: { type: 'number' }, billetera: { type: 'string', enum: ['Yape', 'Plin'] }, pagoTarjeta: { type: 'number' }, tarjetaMarca: { type: 'string', enum: ['Visa', 'Mastercard', 'American Express', 'Otra'] }, tarjetaTipo: { type: 'string', enum: ['Crédito', 'Débito'] } } },
      NuevaVenta: { type: 'object', required: ['items'], properties: { items: { type: 'array', items: { type: 'object', properties: { id: { type: 'integer' }, cantidad: { type: 'integer', minimum: 1 } } } }, descuentoPct: { type: 'number' }, pagoEfectivo: { type: 'number' }, pagoDigital: { type: 'number' }, billetera: { type: 'string' }, pagoTarjeta: { type: 'number' }, tarjetaMarca: { type: 'string' }, tarjetaTipo: { type: 'string' } } },
      NuevaCompra: { type: 'object', required: ['proveedor', 'items'], properties: { proveedor: { type: 'object', properties: { nombre: { type: 'string' }, ruc: { type: 'string', description: '11 dígitos (opcional)' } } }, items: { type: 'array', items: { type: 'object', properties: { productoId: { type: 'integer' }, cantidad: { type: 'integer' }, precioCompra: { type: 'number' }, precioVenta: { type: 'number' }, vencimiento: { type: 'string', format: 'date' } } } } } },
      NuevoAjuste: { type: 'object', required: ['productoId', 'tipo', 'cantidad', 'motivo'], properties: { productoId: { type: 'integer' }, tipo: { type: 'string', enum: ['Entrada', 'Salida'] }, cantidad: { type: 'integer' }, motivo: { type: 'string' }, detalle: { type: 'string' } } },
    },
  },
  paths: {
    '/salud': { get: { tags: ['Sistema'], summary: 'Comprueba que la API esté encendida', responses: { 200: resp('{"estado":"ok"}') } } },
    '/auth/login': { post: { tags: ['Autenticación'], summary: 'Inicia sesión y devuelve el token', requestBody: cuerpo({ type: 'object', properties: { usuario: { type: 'string' }, contrasena: { type: 'string' } } }, { usuario: 'admin', contrasena: 'Admin123' }), responses: { 200: resp('{ usuario, token }'), 401: error('Datos incorrectos'), 429: error('Demasiados intentos fallidos') } } },
    '/auth/registro': { post: { tags: ['Autenticación'], summary: 'Crea un usuario (contraseña con hash)', requestBody: cuerpo({ type: 'object', properties: { nombres: { type: 'string' }, correo: { type: 'string' }, usuario: { type: 'string' }, contrasena: { type: 'string', minLength: 8 } } }), responses: { 201: resp('Usuario creado'), 400: error('Datos inválidos'), 403: error('Registro desactivado'), 409: error('Usuario repetido') } } },
    '/productos': {
      get: { tags: ['Productos'], security: seguro, summary: 'Lista los productos', responses: { 200: resp('Lista', { type: 'array', items: { $ref: '#/components/schemas/Producto' } }), 401: error('Sin sesión') } },
      post: { tags: ['Productos'], security: seguro, summary: 'Crea un producto (anota "Alta" en su historial)', requestBody: cuerpo({ $ref: '#/components/schemas/Producto' }), responses: { 201: resp('Creado'), 400: error('Datos inválidos') } },
    },
    '/productos/{id}': {
      put: { tags: ['Productos'], security: seguro, summary: 'Edita nombre, categoría, precio de venta y stock mínimo (el stock y el precio de compra no cambian aquí)', parameters: [idParam], requestBody: cuerpo({ $ref: '#/components/schemas/Producto' }), responses: { 200: resp('Actualizado'), 404: error('No existe') } },
      delete: { tags: ['Productos'], security: seguro, summary: 'Elimina un producto (su historial se conserva)', parameters: [idParam], responses: { 204: resp('Eliminado'), 404: error('No existe') } },
    },
    '/productos/{id}/historial': { get: { tags: ['Productos'], security: seguro, summary: 'Historial del producto: alta, compras, ventas, ajustes y ediciones', parameters: [idParam], responses: { 200: resp('Movimientos, el más reciente primero') } } },
    '/ventas': {
      get: { tags: ['Ventas'], security: seguro, summary: 'Lista las ventas (boletas)', responses: { 200: resp('Lista') } },
      post: { tags: ['Ventas'], security: seguro, summary: 'Registra una venta: valida stock y pago, descuenta el stock y numera la boleta (B001-000001) en una transacción', requestBody: cuerpo({ $ref: '#/components/schemas/NuevaVenta' }, { items: [{ id: 1, cantidad: 2 }], descuentoPct: 0, pagoDigital: 11, billetera: 'Yape' }), responses: { 201: resp('Venta guardada'), 400: error('Datos o pago inválidos'), 409: error('Stock insuficiente') } },
    },
    '/compras': {
      get: { tags: ['Compras'], security: seguro, summary: 'Lista las compras (boletas de compra)', responses: { 200: resp('Lista') } },
      post: { tags: ['Compras'], security: seguro, summary: 'Registra una compra con varios productos de un proveedor (C001-000001)', requestBody: cuerpo({ $ref: '#/components/schemas/NuevaCompra' }, { proveedor: { nombre: 'Distribuidora Norte SAC', ruc: '20123456789' }, items: [{ productoId: 1, cantidad: 10, precioCompra: 4.2, precioVenta: 5.5, vencimiento: '2027-12-31' }] }), responses: { 201: resp('Compra guardada'), 400: error('Datos inválidos') } },
    },
    '/ajustes': {
      get: { tags: ['Productos'], security: seguro, summary: 'Lista los ajustes de stock', responses: { 200: resp('Lista') } },
      post: { tags: ['Productos'], security: seguro, summary: 'Registra un ajuste de stock con motivo', requestBody: cuerpo({ $ref: '#/components/schemas/NuevoAjuste' }), responses: { 201: resp('Ajuste guardado'), 409: error('Stock insuficiente') } },
    },
    '/movimientos': { get: { tags: ['Productos'], security: seguro, summary: 'Todos los movimientos de stock', responses: { 200: resp('Lista') } } },
    '/ia/recomendaciones': { get: { tags: ['IA'], security: seguro, summary: 'Sugerencias de reposición', responses: { 200: resp('Lista de productos con la cantidad sugerida') } } },
    '/ia/chat': { post: { tags: ['IA'], security: seguro, summary: 'Pregunta al asistente (OpenAI si hay clave; si no, reglas locales)', requestBody: cuerpo({ type: 'object', properties: { pregunta: { type: 'string' } } }), responses: { 200: resp('{ respuesta, origen, aviso? }'), 400: error('Pregunta vacía') } } },
  },
};

/** Página HTML que muestra la especificación con Swagger UI (se carga desde un CDN). */
export function paginaDocs() {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>API de Bodeguita</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14/swagger-ui.css"></head>
<body><div id="ui"></div>
<script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5.17.14/swagger-ui-bundle.js"></script>
<script>SwaggerUIBundle({ url: '/api/openapi.json', dom_id: '#ui' });</script></body></html>`;
}
