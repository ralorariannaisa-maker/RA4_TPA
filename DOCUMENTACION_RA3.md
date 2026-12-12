![Logo USS](logo-uss.png)
<!-- Coloca el logotipo oficial y actual de la USS como logo-uss.png junto a este archivo -->

**FACULTAD DE INGENIERÍA, ARQUITECTURA Y URBANISMO**
**ESCUELA PROFESIONAL DE INGENIERÍA DE SISTEMAS E INFORMÁTICA**

**Curso:** TALLER DE PROGRAMACIÓN DE APLICACIONES

**Bodeguita – Versión Beta (RA3): persistencia de datos, API REST e inteligencia artificial**

**Integrantes (Grupo 7):**
- MUÑOZ CASTAÑEDA, VICTOR NICOLAS
- POMAR DIAZ, FERNANDO SAHID
- RODRIGUEZ PANTOJA, MARCO ANTONIO
- RUIZ ALOR, ARIANNA ISABEL

**Ciclo:** IV  **Sección:** A
**Docente:** JUAN CARLOS ARCILA DÍAZ
**Semestre:** [POR COMPLETAR]
Pimentel – Perú, 2026

---

## 0. Evolución desde el RA2

En el RA2 los datos vivían en `localStorage` del navegador. En el RA3 se agregó un **servidor Node.js con API REST** y una **base de datos SQLite**, de modo que la información persiste en el servidor. Se añadió la edición de productos (Update), un **asistente con IA** y el manejo de errores de conexión y de datos. Tecnologías: React + Vite (cliente), Node.js (`http` y `node:sqlite`, sin dependencias extra), SQLite (almacenamiento local) y OpenAI (servicio externo opcional).

**Selección de la tecnología de almacenamiento:** SQLite (local), porque es un archivo único (`bodeguita.db`), no requiere instalar un servidor de base de datos y es suficiente para una bodega con un solo punto de venta.

## 1. Modelo de datos

| Entidad | Atributos principales |
|---|---|
| Usuario | id, nombres, correo, usuario, contrasena (guardada como hash scrypt con sal) |
| Producto | id, nombre, categoria, precioCompra, precioVenta, stock, stockMin |
| Compra | id, fecha, productoId, producto, cantidad, precioCompra, precioVenta, vencimiento, total |
| Ajuste | id, fecha, producto, tipo (Entrada/Salida), cantidad, stockAnterior, stockNuevo, motivo |
| Venta | id, fecha, items (id, nombre, precio, precioCompra, cantidad), subtotal, descuentoPct, descuento, total, igv, metodo, pagoEfectivo, pagoDigital, vuelto, ganancia |

**Relaciones:**
- Un producto puede tener muchas compras (Compra.productoId → Producto.id).
- Un producto puede tener muchos ajustes de inventario.
- Una venta contiene uno o varios productos (items); cada item referencia a Producto.id.

**Datos de prueba:** el servidor los crea solo la primera vez que se genera `bodeguita.db` (`server/semilla.js`: usuario admin y 7 productos).

**Implementación física:** cada entidad es una tabla de SQLite con las columnas `id` (clave primaria) y `data` (el registro en formato JSON). Es una decisión de simplicidad para esta beta; ver recomendaciones para pasar a columnas relacionales.

## 2. Implementación CRUD

El CRUD completo está en **Productos**; las demás entidades usan las operaciones que su proceso necesita.

| Operación | Producto (pantalla Productos) | Otras entidades |
|---|---|---|
| Create | Botón "Nuevo producto" → POST /api/productos | Compras, ajustes y ventas se crean desde sus pantallas; usuarios desde Registro |
| Read | Tabla con buscador → GET /api/productos | Historiales de compras, ajustes y ventas; Inicio |
| Update | Botón "Editar" (nuevo en RA3) → PUT /api/productos/:id. Permite cambiar nombre, categoría, precio de venta y stock mínimo; el stock y el precio de compra aparecen bloqueados | El stock cambia con compras, ventas y ajustes (PUT) |
| Delete | Botón "Eliminar" con confirmación → DELETE /api/productos/:id | — |

**Regla de negocio:** el stock no se edita directamente. Solo cambia con una compra, una venta o un "Ajuste de stock", que exige un motivo (Entrada: devolución de cliente, conteo físico (las compras se registran solo en Compras); Salida: vencido, dañado, merma, conteo físico, consumo propio; "Otro" pide una explicación) y queda en el historial. El precio de compra solo cambia al registrar una nueva compra.

El cliente (`src/utils/storage.js`) guarda los datos en memoria y, al detectar un cambio, envía a la API solo lo que cambió (POST si es nuevo, PUT si se editó, DELETE si se eliminó).

## 3. Integración API REST

Base: `http://localhost:3001/api` (en desarrollo Vite redirige `/api` a ese puerto).

| Método | Ruta | Uso | Respuestas |
|---|---|---|---|
| GET | /api/{recurso} | Lista todos los registros (los usuarios salen sin contraseña) | 200 |
| GET | /api/{recurso}/:id | Obtiene uno | 200 / 404 |
| POST | /api/{recurso} | Crea un registro | 201 / 400 / 409 |
| PUT | /api/{recurso}/:id | Actualiza un registro | 200 / 400 / 404 |
| DELETE | /api/{recurso}/:id | Elimina un registro | 204 / 404 |
| POST | /api/auth/registro | Crea un usuario (valida datos y guarda la contraseña con hash) | 201 / 400 / 409 |
| POST | /api/auth/login | Inicia sesión `{ usuario, contrasena }` | 200 / 401 |
| GET | /api/ia/recomendaciones | Sugerencias de reposición | 200 |
| POST | /api/ia/chat | Pregunta al asistente `{ "pregunta": "..." }` | 200 / 400 |
| GET | /api/salud | Comprueba que la API esté encendida | 200 |

`{recurso}` puede ser: `usuarios` (solo lectura; se crean con `/api/auth/registro`), `productos`, `compras`, `ajustes`, `ventas`.

Cómo probar con **Postman**: crear una petición `POST http://localhost:3001/api/productos`, cuerpo *raw / JSON* `{"nombre":"Azúcar","categoria":"Abarrotes","precioCompra":3.5,"precioVenta":4.5,"stock":10,"stockMin":4}` y comprobar el código 201; luego `GET /api/productos`. Se incluye la colección lista para importar en `postman/Bodeguita-RA3.postman_collection.json` (13 peticiones con verificación del código de respuesta). [Insertar capturas de Postman en el Anexo 1.]

## 4. Uso de IA

**Recomendaciones de reposición** (`GET /api/ia/recomendaciones`): para cada producto se calcula la rotación (unidades vendidas) y, si el stock es menor o igual al mínimo, se sugiere comprar `(stock mínimo × 2 − stock) + rotación ÷ 2` unidades. Los productos por reponer aparecen primero.

**Asistente conversacional** (`POST /api/ia/chat`, pantalla "Asistente IA"): responde preguntas como "¿Qué debo reponer?", "¿Qué se vende más?" o "¿Cuánto stock hay de arroz?".
- Si el servidor se inicia con la variable `OPENAI_API_KEY`, la pregunta se envía a la API de OpenAI junto con el resumen del inventario.
- Si no hay clave, o OpenAI falla o tarda más de 10 segundos, el asistente responde con reglas locales y avisa en pantalla qué ocurrió. Así la aplicación sigue estable.

```bash
# Windows (PowerShell)
$env:OPENAI_API_KEY="tu-clave"; npm run server
# Linux / macOS
OPENAI_API_KEY=tu-clave npm run server
```

## 5. Manejo de errores

| Error posible | Dónde se controla | Mensaje al usuario |
|---|---|---|
| API apagada o sin conexión | `api()` en el cliente; pantalla de arranque | "No se pudo conectar con el servidor. Revisa que la API esté encendida." + botón Reintentar |
| Datos incorrectos | Validaciones del formulario y del servidor (400) | Mensaje junto al campo o aviso, p. ej. "Los precios deben ser números mayores o iguales a 0" |
| Registro inexistente | Servidor (404) | "No existe el registro" |
| Registro duplicado | Servidor (409) | "El registro ya existe" |
| JSON inválido | Servidor (400) | "El cuerpo no es un JSON válido" |
| Falla de OpenAI | `responderIA` | Aviso y respuesta local |
| Error inesperado | Servidor (500) | "Error interno del servidor" (el detalle queda en la consola del servidor) |

## 6. Pruebas realizadas

Las pruebas automáticas están en `server/server.test.js` y se ejecutan con `npm test`. Resultado de la última ejecución: **16 pruebas, 16 correctas, 0 fallidas**.

| Tipo | Caso de prueba | Entrada | Resultado esperado | Resultado obtenido |
|---|---|---|---|---|
| Unitaria | Recomendación con stock bajo | Producto con stock 2 y mínimo 5 | Reponer = sí, sugiere 8 | Correcto |
| Funcional | Registro válido | Producto con datos completos | 201, producto creado | Correcto |
| Funcional | Registro inválido | Precio de venta −1 | 400 con mensaje de precios | Correcto |
| Integración | Lectura API + base de datos | GET /productos | Devuelve el producto guardado en SQLite | Correcto |
| Integración | Actualización | PUT stock = 20 | Stock 20 al volver a consultar | Correcto |
| Error | Id inexistente | PUT /productos/999 | 404 | Correcto |
| Error | JSON malformado | Cuerpo `{mal` | 400 | Correcto |
| IA | Recomendaciones y chat sin clave | GET /ia/recomendaciones y POST /ia/chat | Lista de 1 producto; origen "local" | Correcto |
| Error | Chat sin pregunta | Pregunta vacía | 400 | Correcto |
| Seguridad | Contraseña protegida | Registro y GET /usuarios | 201 y la respuesta no incluye contraseña | Correcto |
| Funcional | Login | Contraseña correcta / incorrecta | 200 / 401 con mensaje | Correcto |
| Error | Registro repetido o inválido | Usuario existente; contraseña de 3 caracteres | 409 / 400 | Correcto |
| Error | Crear usuario por ruta genérica | POST /usuarios | 405 | Correcto |
| Integración | Venta | POST con productos / sin productos | 201 / 400 | Correcto |
| Integración | Datos de prueba | Base nueva; borrar todos los productos | 7 productos iniciales; no reaparecen al borrarlos | Correcto |
| Integración | Eliminación | DELETE y luego GET | 204 y luego 404 | Correcto |

**Pruebas manuales en el navegador (completar al ejecutarlas):**

| Prueba | Resultado esperado | Resultado obtenido |
|---|---|---|
| Crear, editar y eliminar un producto y recargar la página | Los cambios se mantienen tras recargar | [completar] |
| Registrar una venta y recargar | El stock descontado y la venta se mantienen | [completar] |
| Apagar la API y recargar | Aparece el mensaje de conexión con botón Reintentar | [completar] |
| Preguntar "¿Qué debo reponer?" en Asistente IA | Responde con Leche Gloria como producto por reponer | [completar] |
| Preguntar con `OPENAI_API_KEY` configurada | Respuesta marcada como "OpenAI" | [completar] |

## 7. Conclusiones, recomendaciones y anexos

**Conclusiones**
- La beta cumple lo pedido en el RA3: CRUD de productos, API REST (GET, POST, PUT, DELETE), persistencia en SQLite, uso de IA y manejo de errores.
- Los datos ya no dependen del navegador: se conservan en el servidor aunque se borre el caché.
- El asistente funciona con o sin servicio externo, lo que mantiene estable la aplicación ante fallas de conexión.

**Recomendaciones para la bodega**
- Agregar inicio de sesión con token (JWT) para proteger la API: en esta beta las contraseñas ya se guardan con hash, pero las rutas de datos no exigen autenticación.
- Pasar de registros JSON a tablas relacionales con claves foráneas y descontar el stock dentro de una transacción en el servidor.
- Hacer copias de seguridad periódicas del archivo `bodeguita.db`.
- Alojar la API en un servidor (o migrar a Firebase) para usar la bodega desde varios equipos.
- Ampliar el asistente: predicción de demanda por día y lectura de códigos de barras.

**Limitaciones conocidas de esta beta**
- La llamada a OpenAI está implementada, pero no se probó con una clave real; sí se probó el asistente local y el manejo de fallas.
- Las pruebas automáticas cubren la API; la interfaz se prueba de forma manual.

**Anexos**
- Anexo 1. Capturas: Postman (POST, GET, PUT, DELETE), pantalla Productos con el modal Editar, Asistente IA y mensaje de error de conexión. [POR COMPLETAR]
- Anexo 2. Repositorio GitHub del RA3: [POR COMPLETAR]
- Anexo 3. Repositorio del RA1: https://github.com/3marquito/RA1-Bodeguita
- Anexo 4. Cómo ejecutar (requiere Node.js 22.5 o superior):
  1. `npm install`
  2. En una terminal: `npm run server` (API en el puerto 3001)
  3. En otra terminal: `npm run dev` (abre http://localhost:5173)
  4. Pruebas: `npm test`. Usuario de prueba: admin / Admin123.
