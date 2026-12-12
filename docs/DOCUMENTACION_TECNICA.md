# Documentación técnica – Bodeguita v2.0 (RA4)

## 1. Arquitectura

```mermaid
flowchart LR
  N[Navegador<br/>React + Vite] -- "HTTP /api + token" --> S[Servidor Node.js<br/>sin dependencias]
  S --> R[Rutas] --> V[Servicios de negocio]
  V --> D[(SQLite<br/>bodeguita.db)]
  S -- "entrega dist/" --> N
  V -. opcional .-> O[OpenAI]
```

Un solo proceso Node.js entrega la aplicación compilada (`dist/`) y la API REST. En desarrollo, Vite sirve el cliente y redirige `/api` al servidor.

### Estructura de carpetas

```
server/
  server.js        Punto de entrada (npm start / npm run server)
  app.js           Servidor HTTP: sesión, enrutamiento, errores, gzip
  rutas.js         Tabla de rutas y su función
  config.js        Variables de entorno
  db.js            SQLite: sentencias reutilizadas, índices, transacciones
  auth.js          Hash de contraseñas (scrypt) y tokens firmados (HMAC)
  estaticos.js     Entrega de dist/ (gzip + caché)
  openapi.js       Especificación OpenAPI y página /api/docs
  semilla.js       Datos de prueba
  servicios/       Reglas de negocio: ventas, compras, ajustes, productos, ia
shared/            Código usado por el cliente y el servidor: cálculos, pagos, catálogos
src/
  pages/           Pantallas (cargadas bajo demanda con React.lazy)
  components/      Boleta, PanelPago, LineasCompra, modales, etc.
  utils/           storage (API y sesión), validadores, formato
tests/             Pruebas automáticas (node --test)
scripts/           benchmark.js
```

**Patrón:** el servidor separa *rutas* (reciben y responden), *servicios* (reglas de negocio) y *db* (datos), al estilo MVC visto en el Tema 13. Los cálculos y las reglas de pago viven en `shared/` para que cliente y servidor usen exactamente las mismas fórmulas.

## 2. Modelo de datos

Cada tabla de SQLite tiene `id` (clave primaria) y `data` (registro en JSON). Hay índices sobre `usuarios.usuario`, `movimientos.productoId`, `ventas.fecha` y `compras.fecha`.

| Colección | Campos principales |
|---|---|
| `usuarios` | id, nombres, correo, usuario, contrasena (hash `sal:hash`) |
| `productos` | id, nombre, categoria, precioCompra, precioVenta, stock, stockMin |
| `ventas` | id, **numero** (B001-000001), fecha, items[{id, nombre, precio, precioCompra, cantidad}], subtotal, descuentoPct, descuento, total, base, igv, **metodo**, pagoEfectivo, pagoDigital, **billetera** (Yape/Plin), pagoTarjeta, **tarjetaMarca**, **tarjetaTipo** (Crédito/Débito), vuelto, ganancia, usuario |
| `compras` | id, **numero** (C001-000001), fecha, **proveedor**{nombre, ruc}, **items**[{productoId, producto, cantidad, precioCompra, precioVenta, vencimiento, subtotal}], total, usuario |
| `ajustes` | id, fecha, productoId, producto, tipo, cantidad, stockAnterior, stockNuevo, motivo, usuario |
| `movimientos` | id, fecha, productoId, producto, tipo (Alta, Compra, Venta, Ajuste de entrada, Ajuste de salida, Edición), cantidad (con signo), stockAnterior, stockNuevo, detalle, referencia, usuario |
| `meta` | contadores de boletas (`boleta_venta`, `boleta_compra`) |

**Compatibilidad con el RA3:** las compras antiguas (un solo producto, sin número ni proveedor) se siguen mostrando; la pantalla las normaliza como una compra de un producto "Sin boleta".

## 3. Reglas de negocio (en el servidor)

- **Ventas** (`POST /api/ventas`): el cliente solo envía `{id, cantidad}` por producto; los **precios se leen de la base de datos** y los totales se calculan en el servidor. Valida stock y pago, descuenta el stock, anota el historial y numera la boleta **en una transacción** (si algo falla no se guarda nada).
- **Pago**: Yape/Plin exige elegir billetera; tarjeta exige marca y tipo; digital + tarjeta no superan el total; lo pagado cubre el total; el vuelto sale solo del efectivo.
- **Compras** (`POST /api/compras`): proveedor obligatorio (RUC opcional de 11 dígitos), una o más líneas sin productos repetidos, vencimiento no anterior a hoy. Suma stock y actualiza precios de cada producto.
- **Productos**: al editar (`PUT`) el servidor **conserva** el stock y el precio de compra guardados; solo cambian por compras, ventas o ajustes.
- **Ventas, compras y ajustes no se editan ni se borran** por la API (405): quedan como constancia.
- **Historial**: cada alta, compra, venta, ajuste y edición escribe un movimiento (`GET /api/productos/:id/historial`).

## 4. API REST

Documentación interactiva: **`/api/docs`** (Swagger UI) y especificación en **`/api/openapi.json`**. Colección de Postman: `postman/Bodeguita-RA4.postman_collection.json` (ejecuta primero el Login).

| Método | Ruta | Descripción |
|---|---|---|
| GET | /api/salud | Estado de la API (pública) |
| POST | /api/auth/login | Devuelve `{ usuario, token }` |
| POST | /api/auth/registro | Crea un usuario |
| GET | /api/{productos, compras, ventas, ajustes, movimientos, usuarios} | Lista (usuarios sin contraseña) |
| GET | /api/{recurso}/:id | Un registro |
| POST / PUT / DELETE | /api/productos[/:id] | CRUD de productos |
| GET | /api/productos/:id/historial | Movimientos del producto |
| POST | /api/ventas | Registra una venta y su boleta |
| POST | /api/compras | Registra una compra de varios productos |
| POST | /api/ajustes | Ajuste de stock con motivo |
| GET | /api/ia/recomendaciones | Sugerencias de reposición |
| POST | /api/ia/chat | Asistente (OpenAI o reglas locales) |

Códigos: 200/201/204 correcto · 400 datos inválidos · 401 sin sesión · 403 registro desactivado · 404 no existe · 405 método no permitido · 409 repetido o sin stock · 413 cuerpo muy grande · 429 demasiados intentos · 500 error interno.

## 5. Seguridad

- Contraseñas con **scrypt + sal**; nunca salen por la API.
- **Token de sesión** firmado con HMAC-SHA256 (vence a las 8 h). Todas las rutas, salvo salud, docs y auth, lo exigen (`Authorization: Bearer <token>`).
- **Bloqueo** del login: 5 intentos fallidos por usuario → 15 minutos.
- **CORS** configurable (`CORS_ORIGIN`); límite de 1 MB por petición; protección contra rutas fuera de `dist/`.
- `PERMITIR_REGISTRO=false` desactiva el registro abierto.
- Limitación conocida: no hay roles (todos los usuarios tienen los mismos permisos) y el bloqueo de intentos está en memoria.

## 6. Instalación (desarrollo)

Requisitos: **Node.js 22.5 o superior** (usa `node:sqlite`).

```bash
npm install
npm run server   # API en http://localhost:3001
npm run dev      # cliente en http://localhost:5173
npm test         # 37 pruebas
npm run bench    # mediciones de rendimiento
npm run build    # genera dist/
```

## 7. Variables de entorno

| Variable | Por defecto | Uso |
|---|---|---|
| `PORT` | 3001 | Puerto del servidor |
| `DB_FILE` | bodeguita.db | Archivo SQLite (en producción, ruta de un disco persistente) |
| `TOKEN_SECRET` | aleatorio | Clave para firmar sesiones. **Defínela en producción**; si falta, las sesiones se cierran en cada reinicio |
| `TOKEN_HORAS` | 8 | Duración de la sesión |
| `PERMITIR_REGISTRO` | true | `false` desactiva el registro |
| `CORS_ORIGIN` | * | Origen permitido (por ejemplo, la URL del front si está separado) |
| `WEB_DIR` | ./dist | Carpeta de la web compilada |
| `OPENAI_API_KEY` / `OPENAI_MODEL` | — / gpt-4o-mini | Asistente con OpenAI (opcional) |
| `VITE_API_URL` | /api | (Solo al compilar) URL de la API si está en otro dominio |

## 8. Despliegue en la nube (Render)

1. Sube el proyecto a GitHub (el CI de `.github/workflows/ci.yml` ejecuta `npm test` y `npm run build`).
2. En Render: **New → Blueprint** y elige el repositorio. Usa `render.yaml`: `npm ci && npm run build` y `npm start`, con `NODE_VERSION=22` y `TOKEN_SECRET` generado.
3. Espera a que `/api/salud` responda (el *health check* del blueprint).
4. Abre la URL pública e inicia sesión con `admin / Admin123`; **cambia esa contraseña** o crea tu usuario y desactiva el registro.

**Persistencia de datos (importante):** en el plan gratuito de Render el sistema de archivos es temporal, por lo que `bodeguita.db` se reinicia en cada despliegue o reinicio y vuelven los datos de prueba. Para conservar los datos hay que usar un plan con **disco persistente** (descomentar `DB_FILE` y `disk` en `render.yaml`) o migrar la base a un servicio externo (Firestore o PostgreSQL). Verifica las condiciones vigentes de Render antes de decidir.

**Alternativas vistas en el Tema 14:** *Firebase* (hosting + Firestore + autenticación; exigiría reescribir la capa de datos), *Vercel* (ideal para front; la API de este proyecto necesitaría funciones serverless y otra base de datos). Se eligió Render porque ejecuta el servidor Node tal como está.

## 9. Solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| `No module named 'node:sqlite'` o error al iniciar | Node menor a 22.5 | Actualiza Node (`node -v`) |
| Pantalla "No se pudo conectar con el servidor" | API apagada o dormida | Inicia `npm run server`; en Render espera a que despierte el servicio |
| 401 en todas las peticiones tras reiniciar | Sin `TOKEN_SECRET` fijo | Define `TOKEN_SECRET` y vuelve a iniciar sesión |
| Se perdieron los datos tras desplegar | Disco temporal | Ver "Persistencia de datos" |
| El front en otro dominio no conecta | CORS o `VITE_API_URL` | Define `CORS_ORIGIN` y recompila con `VITE_API_URL` |
| `SQLITE_BUSY` o base bloqueada | Dos procesos usando el mismo `.db` | Deja un solo servidor por base |

## 10. Pruebas

`npm test` ejecuta 37 pruebas con `node --test`: API completa con SQLite en memoria (ventas, pagos, compras, ajustes, historial, seguridad, errores, IA, documentación), fórmulas y reglas de pago, validaciones del cliente, tokens y archivos estáticos. Las pantallas (React) se probaron en el navegador; no hay pruebas automáticas de componentes.
